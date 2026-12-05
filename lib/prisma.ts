import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

if (typeof window !== "undefined") {
  throw new Error("lib/prisma is server-only");
}

const globalForPrisma = globalThis as typeof globalThis & {
  __portfolioPrismaClients?: Map<string, PrismaClient>;
};

function toFileUrl(absPath: string, query = ""): string {
  return `file:${absPath.replace(/\\/g, "/")}${query}`;
}

export function resolveDatabaseUrl(): string {
  const overridePath = process.env.PORTFOLIO_DB_PATH?.trim();
  if (overridePath) {
    if (overridePath === ":memory:") {
      return "file::memory:?cache=shared";
    }
    const absPath = path.resolve(process.cwd(), overridePath);
    return toFileUrl(absPath);
  }

  const configuredUrl = process.env.DATABASE_URL?.trim();
  if (configuredUrl) {
    if (configuredUrl.startsWith("file:")) {
      const rest = configuredUrl.slice("file:".length);
      const queryIndex = rest.indexOf("?");
      const filePart = queryIndex === -1 ? rest : rest.slice(0, queryIndex);
      const query = queryIndex === -1 ? "" : rest.slice(queryIndex);

      if (filePart === ":memory:" || filePart.startsWith(":memory:")) {
        return configuredUrl;
      }

      if (filePart.startsWith("//") || path.isAbsolute(filePart)) {
        return configuredUrl;
      }

      const absPath = path.resolve(process.cwd(), "prisma", filePart);
      return toFileUrl(absPath, query);
    }

    return configuredUrl;
  }

  const defaultAbsPath = path.join(process.cwd(), "data", "portfolio.db");
  return toFileUrl(defaultAbsPath);
}

export function resolvePortfolioDbFilePath(): string | null {
  const url = resolveDatabaseUrl();
  if (!url.startsWith("file:")) {
    return null;
  }

  const rest = url.slice("file:".length);
  const queryIndex = rest.indexOf("?");
  const filePart = queryIndex === -1 ? rest : rest.slice(0, queryIndex);

  if (!filePart || filePart === ":memory:" || filePart.startsWith(":memory:")) {
    return null;
  }

  if (filePart.startsWith("///")) {
    const stripped = filePart.slice(2);
    if (process.platform === "win32" && /^\/[a-zA-Z]:/.test(stripped)) {
      return path.resolve(stripped.slice(1));
    }
    return path.resolve(stripped);
  }

  return path.resolve(filePart);
}

export function getPrismaClient(): PrismaClient {
  const url = resolveDatabaseUrl();
  let clients = globalForPrisma.__portfolioPrismaClients;
  if (!clients) {
    clients = new Map<string, PrismaClient>();
    globalForPrisma.__portfolioPrismaClients = clients;
  }

  const existing = clients.get(url);
  if (existing) {
    return existing;
  }

  const filePath = resolvePortfolioDbFilePath();
  if (filePath) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }

  const client = new PrismaClient({
    datasources: {
      db: { url },
    },
  });

  clients.set(url, client);
  return client;
}
