import fs from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";
import { seedPortfolioIfNeeded } from "../lib/portfolio-db.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, "..");
const DATA_TS_PATH = path.join(PROJECT_ROOT, "lib", "data.ts");
const DOTENV_PATH = path.join(PROJECT_ROOT, ".env");

function readEnvDatabaseUrl() {
  if (!fs.existsSync(DOTENV_PATH)) {
    return null;
  }
  const content = fs.readFileSync(DOTENV_PATH, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    if (key !== "DATABASE_URL") continue;
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    return value || null;
  }
  return null;
}

function toFileUrl(absPath, query = "") {
  return `file:${absPath.replace(/\\/g, "/")}${query}`;
}

function resolveSeedDatabase() {
  const overridePath = process.env.PORTFOLIO_DB_PATH?.trim();
  if (overridePath) {
    if (overridePath === ":memory:") {
      return { url: "file::memory:?cache=shared", filePath: null };
    }
    const absPath = path.resolve(process.cwd(), overridePath);
    return { url: toFileUrl(absPath), filePath: absPath };
  }

  const configuredUrl =
    process.env.DATABASE_URL?.trim() ||
    readEnvDatabaseUrl() ||
    "file:../data/portfolio.db";

  if (!configuredUrl.startsWith("file:")) {
    return { url: configuredUrl, filePath: null };
  }

  const rest = configuredUrl.slice("file:".length);
  const queryIndex = rest.indexOf("?");
  const filePart = queryIndex === -1 ? rest : rest.slice(0, queryIndex);
  const query = queryIndex === -1 ? "" : rest.slice(queryIndex);

  if (filePart === ":memory:" || filePart.startsWith(":memory:")) {
    return { url: configuredUrl, filePath: null };
  }

  let absPath;
  if (filePart.startsWith("///")) {
    const stripped = filePart.slice(2);
    absPath =
      process.platform === "win32" && /^\/[a-zA-Z]:/.test(stripped)
        ? path.resolve(stripped.slice(1))
        : path.resolve(stripped);
  } else if (path.isAbsolute(filePart)) {
    absPath = path.resolve(filePart);
  } else {
    absPath = path.resolve(__dirname, filePart);
  }

  return {
    url: toFileUrl(absPath, query),
    filePath: absPath,
  };
}

async function loadDefaultContent() {
  const tsSource = fs.readFileSync(DATA_TS_PATH, "utf8");
  const jsSource = stripTypeScriptTypes(tsSource, { mode: "strip" });
  const moduleUrl = `data:text/javascript;base64,${Buffer.from(jsSource, "utf8").toString("base64")}`;
  const dataModule = await import(moduleUrl);

  const projects = Array.isArray(dataModule.PROJECTS) ? dataModule.PROJECTS : [];
  const contact = dataModule.CONTACT;
  if (!contact || typeof contact !== "object") {
    throw new Error("Unable to load CONTACT from lib/data.ts");
  }

  return {
    projects: projects.map((project) => ({
      ...project,
      features: Array.isArray(project.features) ? [...project.features] : [],
      stack: Array.isArray(project.stack) ? [...project.stack] : [],
    })),
    contact: {
      ...contact,
    },
  };
}

async function main() {
  const force = process.argv.includes("--force");
  const defaultContent = await loadDefaultContent();
  const { url, filePath } = resolveSeedDatabase();

  if (filePath) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
  }

  const prisma = new PrismaClient({
    datasources: {
      db: { url },
    },
  });

  try {
    const { seeded, result } = await seedPortfolioIfNeeded(
      prisma,
      defaultContent,
      { force }
    );
    const dbDisplay = filePath ?? url;
    console.log(
      `[db:seed] seeded=${seeded} source=${result.source} projects=${result.content.projects.length} db=${dbDisplay}`
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error("[db:seed] Failed:", error);
  process.exitCode = 1;
});
