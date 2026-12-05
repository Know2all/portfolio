import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  checkLoginRateLimit,
  createSessionToken,
  isAuthConfigured,
  shouldUseSecureCookie,
  verifyAdminPassword,
  verifySameOrigin,
} from "@/lib/auth";
import {
  type ApiErrorPayload,
  type ApiResponse,
  type LoginSuccess,
  validateLoginInput,
} from "@/lib/portfolio-schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_LOGIN_BODY_BYTES = 4096;
const NO_STORE_HEADERS = { "Cache-Control": "no-store" } as const;

function errorResponse(
  status: number,
  error: ApiErrorPayload,
  extraHeaders?: Record<string, string>
): NextResponse<ApiResponse<never>> {
  return NextResponse.json(
    { ok: false, error },
    {
      status,
      headers: { ...NO_STORE_HEADERS, ...extraHeaders },
    }
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  if (!verifySameOrigin(request)) {
    return errorResponse(403, {
      code: "ORIGIN_MISMATCH",
      message: "Cross-origin requests are not allowed.",
    });
  }

  const rateLimit = checkLoginRateLimit(request);
  if (!rateLimit.allowed) {
    return errorResponse(
      429,
      {
        code: "RATE_LIMITED",
        message: "Too many login attempts. Please try again later.",
      },
      { "Retry-After": String(rateLimit.retryAfterSeconds) }
    );
  }

  if (!isAuthConfigured()) {
    return errorResponse(503, {
      code: "AUTH_NOT_CONFIGURED",
      message: "Admin authentication is not configured on this server.",
    });
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader !== null) {
    const declaredLength = Number(contentLengthHeader);
    if (Number.isFinite(declaredLength) && declaredLength > MAX_LOGIN_BODY_BYTES) {
      return errorResponse(413, {
        code: "PAYLOAD_TOO_LARGE",
        message: "Login request payload exceeds maximum allowed size.",
      });
    }
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return errorResponse(400, {
      code: "BAD_REQUEST",
      message: "Unable to read request body.",
    });
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_LOGIN_BODY_BYTES) {
    return errorResponse(413, {
      code: "PAYLOAD_TOO_LARGE",
      message: "Login request payload exceeds maximum allowed size.",
    });
  }

  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(rawBody) as unknown;
  } catch {
    return errorResponse(400, {
      code: "BAD_REQUEST",
      message: "Request body must be valid JSON.",
    });
  }

  const validation = validateLoginInput(parsedBody);
  if (!validation.ok) {
    return errorResponse(400, {
      code: "VALIDATION_ERROR",
      message: validation.message,
      fieldErrors: validation.fieldErrors,
    });
  }

  if (!verifyAdminPassword(validation.data.password)) {
    return errorResponse(401, {
      code: "INVALID_CREDENTIALS",
      message: "Invalid admin password.",
    });
  }

  const { token, expiresAt, maxAge } = createSessionToken();
  const body: ApiResponse<LoginSuccess> = {
    ok: true,
    data: {
      authenticated: true,
      expiresAt,
    },
  };

  const response = NextResponse.json(body, {
    status: 200,
    headers: NO_STORE_HEADERS,
  });

  response.cookies.set(ADMIN_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge,
    secure: shouldUseSecureCookie(request),
  });

  return response;
}
