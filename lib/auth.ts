import crypto from "node:crypto";
import { cookies } from "next/headers";

if (typeof window !== "undefined") {
  throw new Error("lib/auth is server-only");
}

export const ADMIN_SESSION_COOKIE = "portfolio_admin_session";
export const ADMIN_SESSION_TTL_SECONDS = 604800; // 7 days

const MIN_SESSION_SECRET_LENGTH = 16;
const LOGIN_RATE_LIMIT_MAX_ATTEMPTS = 10;
const LOGIN_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_PRUNE_THRESHOLD = 500;

export interface AdminSessionPayload {
  sub: "admin";
  iat: number;
  exp: number;
  jti: string;
}

export type AuthConfigMissingKey = "ADMIN_PASSWORD" | "ADMIN_SESSION_SECRET";

export interface AuthConfigStatus {
  configured: boolean;
  missing: AuthConfigMissingKey[];
}

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterSeconds: number };

const loginAttemptsByIp = new Map<string, number[]>();

function readConfiguredCredentials(): {
  password: string | null;
  secret: string | null;
  missing: AuthConfigMissingKey[];
} {
  const rawPassword = process.env.ADMIN_PASSWORD;
  const rawSecret = process.env.ADMIN_SESSION_SECRET;
  const missing: AuthConfigMissingKey[] = [];

  const password =
    typeof rawPassword === "string" && rawPassword.length > 0 ? rawPassword : null;
  if (!password) {
    missing.push("ADMIN_PASSWORD");
  }

  const secret =
    typeof rawSecret === "string" && rawSecret.length >= MIN_SESSION_SECRET_LENGTH
      ? rawSecret
      : null;
  if (!secret) {
    missing.push("ADMIN_SESSION_SECRET");
  }

  return { password, secret, missing };
}

export function getAuthConfigStatus(): AuthConfigStatus {
  const { missing } = readConfiguredCredentials();
  return {
    configured: missing.length === 0,
    missing,
  };
}

export function isAuthConfigured(): boolean {
  return getAuthConfigStatus().configured;
}

export function verifyAdminPassword(password: string): boolean {
  if (typeof password !== "string" || password.length === 0) {
    return false;
  }

  const { password: configuredPassword, secret } = readConfiguredCredentials();
  if (!configuredPassword || !secret) {
    return false;
  }

  // HMAC both values so timingSafeEqual always operates on equal 32-byte digests.
  const providedDigest = crypto
    .createHmac("sha256", secret)
    .update(password, "utf8")
    .digest();
  const configuredDigest = crypto
    .createHmac("sha256", secret)
    .update(configuredPassword, "utf8")
    .digest();

  return crypto.timingSafeEqual(providedDigest, configuredDigest);
}

export function createSessionToken(nowMs = Date.now()): {
  token: string;
  expiresAt: string;
  maxAge: number;
} {
  const { password, secret, missing } = readConfiguredCredentials();
  if (!password || !secret) {
    throw new Error(
      `Admin auth is not configured (missing: ${missing.join(", ")}).`
    );
  }

  const iat = Math.floor(nowMs / 1000);
  const exp = iat + ADMIN_SESSION_TTL_SECONDS;
  const payload: AdminSessionPayload = {
    sub: "admin",
    iat,
    exp,
    jti: crypto.randomUUID(),
  };

  const payloadEncoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const signatureEncoded = crypto
    .createHmac("sha256", secret)
    .update(payloadEncoded, "utf8")
    .digest("base64url");

  return {
    token: `${payloadEncoded}.${signatureEncoded}`,
    expiresAt: new Date(exp * 1000).toISOString(),
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  };
}

function isValidSessionPayload(value: unknown): value is AdminSessionPayload {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    record.sub === "admin" &&
    typeof record.iat === "number" &&
    Number.isFinite(record.iat) &&
    typeof record.exp === "number" &&
    Number.isFinite(record.exp) &&
    typeof record.jti === "string" &&
    record.jti.length > 0
  );
}

export function verifySessionToken(
  token: string | undefined
): AdminSessionPayload | null {
  if (typeof token !== "string" || token.length === 0) {
    return null;
  }

  const { password, secret } = readConfiguredCredentials();
  if (!password || !secret) {
    return null;
  }

  const dotIndex = token.indexOf(".");
  if (dotIndex <= 0 || dotIndex === token.length - 1) {
    return null;
  }
  if (token.indexOf(".", dotIndex + 1) !== -1) {
    return null;
  }

  const payloadEncoded = token.slice(0, dotIndex);
  const signatureEncoded = token.slice(dotIndex + 1);

  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(signatureEncoded, "base64url");
  } catch {
    return null;
  }

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(payloadEncoded, "utf8")
    .digest();

  if (providedSig.length !== expectedSig.length) {
    return null;
  }
  if (!crypto.timingSafeEqual(providedSig, expectedSig)) {
    return null;
  }

  let parsed: unknown;
  try {
    const json = Buffer.from(payloadEncoded, "base64url").toString("utf8");
    parsed = JSON.parse(json) as unknown;
  } catch {
    return null;
  }

  if (!isValidSessionPayload(parsed)) {
    return null;
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (parsed.exp <= nowSeconds) {
    return null;
  }

  return parsed;
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifySessionToken(token);
}

export function shouldUseSecureCookie(request?: Request): boolean {
  const envOverride = process.env.ADMIN_COOKIE_SECURE?.trim().toLowerCase();
  if (envOverride === "true") {
    return true;
  }
  if (envOverride === "false") {
    return false;
  }

  if (request) {
    const forwardedProto = request.headers
      .get("x-forwarded-proto")
      ?.split(",")[0]
      ?.trim()
      .toLowerCase();
    if (forwardedProto === "https") {
      return true;
    }
    return request.url.startsWith("https:");
  }

  return process.env.NODE_ENV === "production";
}

function getExpectedRequestHost(request: Request): string {
  const rawHeaderHost =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const firstHeaderHost = rawHeaderHost?.split(",")[0]?.trim().toLowerCase();
  if (firstHeaderHost) {
    return firstHeaderHost;
  }

  try {
    return new URL(request.url).host.toLowerCase();
  } catch {
    return "";
  }
}

export function verifySameOrigin(request: Request): boolean {
  const secFetchSite = request.headers
    .get("sec-fetch-site")
    ?.trim()
    .toLowerCase();
  if (secFetchSite === "cross-site") {
    return false;
  }

  const expectedHost = getExpectedRequestHost(request);
  const originHeader = request.headers.get("origin");

  if (originHeader !== null) {
    if (!expectedHost) {
      return false;
    }
    try {
      const originUrl = new URL(originHeader);
      if (originUrl.protocol !== "http:" && originUrl.protocol !== "https:") {
        return false;
      }
      return originUrl.host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader !== null) {
    if (!expectedHost) {
      return false;
    }
    try {
      const refererUrl = new URL(refererHeader);
      if (refererUrl.protocol !== "http:" && refererUrl.protocol !== "https:") {
        return false;
      }
      return refererUrl.host.toLowerCase() === expectedHost;
    } catch {
      return false;
    }
  }

  return true;
}

function extractClientIp(request: Request): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "local";
}

function pruneStaleRateLimitEntries(nowMs: number): void {
  const cutoff = nowMs - LOGIN_RATE_LIMIT_WINDOW_MS;
  for (const [ip, timestamps] of loginAttemptsByIp.entries()) {
    const recent = timestamps.filter((ts) => ts > cutoff);
    if (recent.length === 0) {
      loginAttemptsByIp.delete(ip);
    } else if (recent.length !== timestamps.length) {
      loginAttemptsByIp.set(ip, recent);
    }
  }
}

export function checkLoginRateLimit(request: Request): RateLimitResult {
  const nowMs = Date.now();
  const cutoff = nowMs - LOGIN_RATE_LIMIT_WINDOW_MS;

  if (loginAttemptsByIp.size >= RATE_LIMIT_PRUNE_THRESHOLD) {
    pruneStaleRateLimitEntries(nowMs);
  }

  const clientIp = extractClientIp(request);
  const existing = loginAttemptsByIp.get(clientIp) ?? [];
  const recent = existing.filter((ts) => ts > cutoff);

  if (recent.length >= LOGIN_RATE_LIMIT_MAX_ATTEMPTS) {
    loginAttemptsByIp.set(clientIp, recent);
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((oldest + LOGIN_RATE_LIMIT_WINDOW_MS - nowMs) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }

  recent.push(nowMs);
  loginAttemptsByIp.set(clientIp, recent);
  return { allowed: true };
}
