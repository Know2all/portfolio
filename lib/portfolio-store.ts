import fs from "node:fs/promises";
import path from "node:path";
import { unstable_cache } from "next/cache";
import { CONTACT, PROJECTS } from "./data";
import {
  readPortfolioFromPrisma,
  resetPortfolioInPrisma,
  writePortfolioToPrisma,
} from "./portfolio-db";
import {
  type PortfolioContent,
  type PortfolioContentResponse,
  validatePortfolioContent,
} from "./portfolio-schema";
import { getPrismaClient } from "./prisma";

if (typeof window !== "undefined") {
  throw new Error("lib/portfolio-store is server-only");
}

export const PORTFOLIO_CACHE_TAG = "portfolio-content";

const LEGACY_PORTFOLIO_FILE_PATH = path.join(
  process.cwd(),
  "data",
  "portfolio-content.json"
);

const READ_ONLY_ERROR_CODES = new Set([
  "EROFS",
  "EACCES",
  "EPERM",
  "SQLITE_READONLY",
  "SQLITE_PERM",
  "P1010",
]);

const READ_ONLY_SQLITE_ERRCODES = new Set([3, 8]);

const READ_ONLY_MESSAGE_REGEX =
  /readonly|read-only|attempt to write a readonly database|permission denied/i;

export class PortfolioStorageError extends Error {
  readonly code: "STORAGE_READ_ONLY" | "STORAGE_WRITE_FAILED";

  constructor(
    code: "STORAGE_READ_ONLY" | "STORAGE_WRITE_FAILED",
    message: string,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "PortfolioStorageError";
    this.code = code;
  }
}

let writeQueue: Promise<void> = Promise.resolve();

function withWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(operation, operation);
  writeQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

function isRecordObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getErrorCode(error: unknown): string | undefined {
  if (!isRecordObject(error) || !("code" in error)) {
    return undefined;
  }
  return typeof error.code === "string" ? error.code : undefined;
}

function getSqliteErrcode(error: unknown): number | undefined {
  if (!isRecordObject(error) || !("errcode" in error)) {
    return undefined;
  }
  return typeof error.errcode === "number" ? error.errcode : undefined;
}

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (isRecordObject(error) && "message" in error) {
    return typeof error.message === "string" ? error.message : "";
  }
  return "";
}

function isReadOnlyStorageError(error: unknown): boolean {
  let current: unknown = error;
  const seen = new Set<unknown>();

  while (isRecordObject(current) && !seen.has(current)) {
    seen.add(current);

    const code = getErrorCode(current);
    if (code && READ_ONLY_ERROR_CODES.has(code)) {
      return true;
    }

    const errcode = getSqliteErrcode(current);
    if (errcode !== undefined && READ_ONLY_SQLITE_ERRCODES.has(errcode)) {
      return true;
    }

    const message = getErrorMessage(current);
    if (READ_ONLY_MESSAGE_REGEX.test(message)) {
      return true;
    }

    current = "cause" in current ? current.cause : undefined;
  }

  return false;
}

function mapStorageError(
  error: unknown,
  fallbackMessage: string
): PortfolioStorageError {
  if (error instanceof PortfolioStorageError) {
    return error;
  }

  if (isReadOnlyStorageError(error)) {
    return new PortfolioStorageError(
      "STORAGE_READ_ONLY",
      "Portfolio database storage is read-only or not writable in this environment.",
      { cause: error }
    );
  }

  return new PortfolioStorageError("STORAGE_WRITE_FAILED", fallbackMessage, {
    cause: error,
  });
}

export function getDefaultPortfolioContent(): PortfolioContent {
  return {
    projects: PROJECTS.map((project) => ({
      ...project,
      features: [...project.features],
      stack: [...project.stack],
    })),
    contact: {
      ...CONTACT,
    },
  };
}

async function readLegacyJsonForMigration(): Promise<PortfolioContent | null> {
  if (process.env.PORTFOLIO_DB_PATH?.trim()) {
    return null;
  }

  let rawText: string;
  try {
    rawText = await fs.readFile(LEGACY_PORTFOLIO_FILE_PATH, "utf8");
  } catch (error) {
    const errno = getErrorCode(error);
    if (errno !== "ENOENT") {
      console.warn(
        `[portfolio-store] Failed to read legacy portfolio-content.json (${errno ?? "unknown error"}); skipping JSON migration.`
      );
    }
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText) as unknown;
  } catch {
    console.warn(
      "[portfolio-store] Legacy portfolio-content.json contains invalid JSON; skipping JSON migration."
    );
    return null;
  }

  const validated = validatePortfolioContent(parsed);
  if (!validated.ok) {
    console.warn(
      `[portfolio-store] Legacy portfolio-content.json failed validation (${validated.message}); skipping JSON migration.`
    );
    return null;
  }

  return validated.data;
}

export async function readPortfolioContentWithMeta(): Promise<PortfolioContentResponse> {
  const defaultContent = getDefaultPortfolioContent();
  const migrateJsonContent = await readLegacyJsonForMigration();

  let dbResponse: PortfolioContentResponse;
  try {
    const prisma = getPrismaClient();
    dbResponse = await readPortfolioFromPrisma(
      prisma,
      defaultContent,
      migrateJsonContent
    );
  } catch (error) {
    const code = getErrorCode(error);
    console.warn(
      `[portfolio-store] Failed to read portfolio database (${code ?? "unknown error"}); falling back to seed defaults.`
    );
    return {
      content: defaultContent,
      source: "seed",
    };
  }

  const validated = validatePortfolioContent(dbResponse.content);
  if (!validated.ok) {
    console.warn(
      `[portfolio-store] Portfolio database content failed validation (${validated.message}); falling back to seed defaults.`
    );
    return {
      content: defaultContent,
      source: "seed",
    };
  }

  return {
    content: validated.data,
    source: dbResponse.source,
  };
}

const getCachedPortfolioContent = unstable_cache(
  async (): Promise<PortfolioContent> => {
    const { content } = await readPortfolioContentWithMeta();
    return content;
  },
  ["portfolio-content"],
  { tags: [PORTFOLIO_CACHE_TAG] }
);

export async function getPortfolioContent(): Promise<PortfolioContent> {
  return getCachedPortfolioContent();
}

export async function writePortfolioContent(
  content: PortfolioContent
): Promise<PortfolioContentResponse> {
  return withWriteLock(async () => {
    const nextContent: PortfolioContent = {
      projects: content.projects.map((project) => ({
        ...project,
        features: [...project.features],
        stack: [...project.stack],
      })),
      contact: {
        ...content.contact,
        ...(content.contact.socials
          ? {
              socials: content.contact.socials.map((social) => ({ ...social })),
            }
          : {}),
      },
    };

    try {
      const prisma = getPrismaClient();
      return await writePortfolioToPrisma(prisma, nextContent);
    } catch (error) {
      throw mapStorageError(error, "Failed to persist portfolio content.");
    }
  });
}

export async function resetPortfolioContent(): Promise<PortfolioContentResponse> {
  return withWriteLock(async () => {
    try {
      const prisma = getPrismaClient();
      return await resetPortfolioInPrisma(prisma, getDefaultPortfolioContent());
    } catch (error) {
      throw mapStorageError(error, "Failed to reset portfolio content.");
    }
  });
}
