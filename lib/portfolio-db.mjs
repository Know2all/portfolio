const PROJECT_ID_MAX = 64;
const PROJECT_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const SCHEMA_VERSION = "1";

const READ_ONLY_ERROR_CODES = new Set([
  "EROFS",
  "EACCES",
  "EPERM",
  "SQLITE_READONLY",
  "SQLITE_PERM",
  "P1010",
]);

const READ_ONLY_MESSAGE_REGEX =
  /readonly|read-only|attempt to write a readonly database|permission denied/i;

const configuredClients = new WeakSet();

function getErrorCode(error) {
  if (typeof error !== "object" || error === null || !("code" in error)) {
    return undefined;
  }
  return typeof error.code === "string" ? error.code : undefined;
}

function getErrorMessage(error) {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === "object" && error !== null && "message" in error) {
    return typeof error.message === "string" ? error.message : "";
  }
  return "";
}

function isTableMissingError(error) {
  let current = error;
  const seen = new Set();
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    if (getErrorCode(current) === "P2021") {
      return true;
    }
    current = "cause" in current ? current.cause : undefined;
  }
  return false;
}

function isReadOnlyError(error) {
  let current = error;
  const seen = new Set();
  while (current && typeof current === "object" && !seen.has(current)) {
    seen.add(current);
    const code = getErrorCode(current);
    if (code && READ_ONLY_ERROR_CODES.has(code)) {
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

/**
 * Generates a deterministic project ID matching /^[a-zA-Z0-9_-]+$/ (max 64 chars) without colliding with existingIds.
 */
export function createUniqueProjectId(name, existingIds = new Set()) {
  const used = existingIds instanceof Set ? existingIds : new Set(existingIds);

  const rawSlug = String(name ?? "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-_]+|[-_]+$/g, "");

  const baseSlug =
    (rawSlug || "project")
      .slice(0, PROJECT_ID_MAX)
      .replace(/[-_]+$/g, "") || "project";

  if (!used.has(baseSlug)) {
    return baseSlug;
  }

  for (let suffixNumber = 2; ; suffixNumber += 1) {
    const suffix = `-${suffixNumber}`;
    const maxPrefixLen = Math.max(1, PROJECT_ID_MAX - suffix.length);
    const prefix =
      baseSlug.slice(0, maxPrefixLen).replace(/[-_]+$/g, "") || "p";
    const candidate = `${prefix}${suffix}`;
    if (!used.has(candidate)) {
      return candidate;
    }
  }
}

/**
 * Configures SQLite connection pragmas once per PrismaClient instance.
 */
export async function configureSqlitePragmas(prisma) {
  if (configuredClients.has(prisma)) {
    return;
  }

  try {
    await prisma.$queryRawUnsafe("PRAGMA journal_mode = WAL");
  } catch (error) {
    if (!isReadOnlyError(error)) {
      throw error;
    }
  }

  await prisma.$executeRawUnsafe("PRAGMA synchronous = NORMAL");
  await prisma.$executeRawUnsafe("PRAGMA foreign_keys = ON");
  await prisma.$queryRawUnsafe("PRAGMA busy_timeout = 5000");

  configuredClients.add(prisma);
}

/**
 * Ensures all portfolio tables and unique indexes exist on a fresh SQLite database.
 */
export async function ensurePortfolioTables(prisma) {
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "portfolio_meta" (
      "key" TEXT NOT NULL PRIMARY KEY,
      "value" TEXT NOT NULL
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "projects" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "sort_order" INTEGER NOT NULL,
      "name" TEXT NOT NULL,
      "category" TEXT NOT NULL,
      "problem" TEXT NOT NULL,
      "features_json" TEXT NOT NULL,
      "stack_json" TEXT NOT NULL,
      "video" TEXT NOT NULL DEFAULT '',
      "live_url" TEXT NOT NULL DEFAULT '',
      "repo_url" TEXT NOT NULL DEFAULT '',
      "updated_at" TEXT NOT NULL
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE UNIQUE INDEX IF NOT EXISTS "projects_name_key" ON "projects"("name")
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "contact_info" (
      "id" INTEGER NOT NULL PRIMARY KEY DEFAULT 1,
      "email" TEXT NOT NULL,
      "phone" TEXT NOT NULL DEFAULT '',
      "github" TEXT NOT NULL DEFAULT '',
      "linkedin" TEXT NOT NULL DEFAULT '',
      "resume" TEXT NOT NULL DEFAULT '',
      "updated_at" TEXT NOT NULL
    )
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "social_links" (
      "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
      "sort_order" INTEGER NOT NULL,
      "label" TEXT NOT NULL,
      "url" TEXT NOT NULL
    )
  `);
}

function parseStringArrayJson(rawValue, columnName) {
  const parsed = JSON.parse(String(rawValue));
  if (!Array.isArray(parsed)) {
    throw new Error(`Expected ${columnName} to be a JSON array.`);
  }
  return parsed.map((entry) => {
    if (typeof entry !== "string") {
      throw new Error(`Expected ${columnName} entries to be strings.`);
    }
    return entry;
  });
}

function buildMetaMap(metaRows) {
  const meta = new Map();
  for (const row of metaRows) {
    meta.set(String(row.key), String(row.value));
  }
  return meta;
}

function formatPortfolioResponse(metaRows, projectRows, contactRow, socialRows) {
  const meta = buildMetaMap(metaRows);
  const source = meta.get("source") === "database" ? "database" : "seed";
  const updatedAt = meta.get("updated_at")?.trim() || "";

  const projects = projectRows.map((row) => {
    const id = typeof row.id === "string" ? row.id.trim() : "";
    const liveUrl = typeof row.liveUrl === "string" ? row.liveUrl.trim() : "";
    const repoUrl = typeof row.repoUrl === "string" ? row.repoUrl.trim() : "";

    return {
      ...(id ? { id } : {}),
      name: String(row.name),
      category: String(row.category),
      problem: String(row.problem),
      features: parseStringArrayJson(row.featuresJson, "features_json"),
      stack: parseStringArrayJson(row.stackJson, "stack_json"),
      video: String(row.video ?? ""),
      ...(liveUrl ? { liveUrl } : {}),
      ...(repoUrl ? { repoUrl } : {}),
    };
  });

  if (!contactRow) {
    throw new Error("Contact info row (id = 1) not found in portfolio database.");
  }

  const phone =
    typeof contactRow.phone === "string" ? contactRow.phone.trim() : "";
  const contact = {
    email: String(contactRow.email),
    ...(phone ? { phone } : {}),
    github: String(contactRow.github ?? ""),
    linkedin: String(contactRow.linkedin ?? ""),
    resume: String(contactRow.resume ?? ""),
    ...(socialRows.length > 0
      ? {
          socials: socialRows.map((row) => ({
            label: String(row.label),
            url: String(row.url),
          })),
        }
      : {}),
  };

  const content = {
    projects,
    contact,
    ...(updatedAt ? { updatedAt } : {}),
  };

  return {
    content,
    source,
  };
}

async function readAllFromClient(client, prefetchedMetaRows) {
  const metaRows = prefetchedMetaRows ?? (await client.portfolioMeta.findMany());
  const projectRows = await client.project.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });
  const contactRow = await client.contactInfo.findUnique({
    where: { id: 1 },
  });
  const socialRows = await client.socialLink.findMany({
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
  });

  return formatPortfolioResponse(metaRows, projectRows, contactRow, socialRows);
}

async function upsertMetaEntry(tx, key, value) {
  await tx.portfolioMeta.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
}

async function writeContentRows(tx, content, metaOptions) {
  await upsertMetaEntry(tx, "schema_version", SCHEMA_VERSION);
  await upsertMetaEntry(tx, "source", metaOptions.source);
  await upsertMetaEntry(tx, "updated_at", metaOptions.updatedAt);

  if (metaOptions.overwriteSeededAt) {
    await upsertMetaEntry(tx, "seeded_at", metaOptions.seededAt);
  } else {
    await tx.portfolioMeta.upsert({
      where: { key: "seeded_at" },
      update: {},
      create: { key: "seeded_at", value: metaOptions.seededAt },
    });
  }

  await tx.socialLink.deleteMany();
  await tx.project.deleteMany();

  const usedIds = new Set();
  for (let index = 0; index < content.projects.length; index += 1) {
    const project = content.projects[index];
    const candidateId =
      typeof project.id === "string" ? project.id.trim() : "";
    const resolvedId =
      candidateId.length > 0 &&
      candidateId.length <= PROJECT_ID_MAX &&
      PROJECT_ID_REGEX.test(candidateId) &&
      !usedIds.has(candidateId)
        ? candidateId
        : createUniqueProjectId(project.name, usedIds);

    usedIds.add(resolvedId);

    await tx.project.create({
      data: {
        id: resolvedId,
        sortOrder: index,
        name: project.name,
        category: project.category,
        problem: project.problem,
        featuresJson: JSON.stringify(project.features ?? []),
        stackJson: JSON.stringify(project.stack ?? []),
        video: project.video ?? "",
        liveUrl: project.liveUrl ?? "",
        repoUrl: project.repoUrl ?? "",
        updatedAt: metaOptions.rowUpdatedAt,
      },
    });
  }

  await tx.contactInfo.upsert({
    where: { id: 1 },
    update: {
      email: content.contact.email,
      phone: content.contact.phone ?? "",
      github: content.contact.github ?? "",
      linkedin: content.contact.linkedin ?? "",
      resume: content.contact.resume ?? "",
      updatedAt: metaOptions.rowUpdatedAt,
    },
    create: {
      id: 1,
      email: content.contact.email,
      phone: content.contact.phone ?? "",
      github: content.contact.github ?? "",
      linkedin: content.contact.linkedin ?? "",
      resume: content.contact.resume ?? "",
      updatedAt: metaOptions.rowUpdatedAt,
    },
  });

  const socials = content.contact.socials ?? [];
  for (let index = 0; index < socials.length; index += 1) {
    const social = socials[index];
    await tx.socialLink.create({
      data: {
        sortOrder: index,
        label: social.label,
        url: social.url,
      },
    });
  }
}

async function runWithTableRecovery(prisma, operation) {
  try {
    return await operation();
  } catch (error) {
    if (isTableMissingError(error)) {
      await ensurePortfolioTables(prisma);
      return operation();
    }
    throw error;
  }
}

/**
 * Seeds the SQLite database via Prisma with defaultContent (or migrates legacy JSON content) if not yet seeded, or when force=true.
 */
export async function seedPortfolioIfNeeded(
  prisma,
  defaultContent,
  options = {}
) {
  await configureSqlitePragmas(prisma);

  return runWithTableRecovery(prisma, () =>
    prisma.$transaction(async (tx) => {
      const metaRows = await tx.portfolioMeta.findMany();
      const meta = buildMetaMap(metaRows);
      const hasSeededAt = Boolean(meta.get("seeded_at")?.trim());
      const projectCount = await tx.project.count();

      if (!options?.force && hasSeededAt && projectCount > 0) {
        return {
          seeded: false,
          migrated: false,
          result: await readAllFromClient(tx, metaRows),
        };
      }

      const nowIso = new Date().toISOString();
      if (!options?.force && options?.migrateJsonContent) {
        const migratedUpdatedAt =
          options.migrateJsonContent.updatedAt?.trim() || nowIso;
        await writeContentRows(tx, options.migrateJsonContent, {
          source: "database",
          seededAt: nowIso,
          updatedAt: migratedUpdatedAt,
          rowUpdatedAt: migratedUpdatedAt,
          overwriteSeededAt: true,
        });
        return {
          seeded: true,
          migrated: true,
          result: await readAllFromClient(tx),
        };
      }

      await writeContentRows(tx, defaultContent, {
        source: "seed",
        seededAt: nowIso,
        updatedAt: "",
        rowUpdatedAt: nowIso,
        overwriteSeededAt: true,
      });
      return {
        seeded: true,
        migrated: false,
        result: await readAllFromClient(tx),
      };
    })
  );
}

/**
 * Reads normalized portfolio content from Prisma, seeding or migrating legacy JSON on first access.
 */
export async function readPortfolioFromPrisma(
  prisma,
  defaultContent,
  migrateJsonContent = null
) {
  await configureSqlitePragmas(prisma);

  const fastState = await runWithTableRecovery(prisma, async () => {
    const metaRows = await prisma.portfolioMeta.findMany();
    const projectCount = await prisma.project.count();
    return { metaRows, projectCount };
  });

  const meta = buildMetaMap(fastState.metaRows);
  const hasSeededAt = Boolean(meta.get("seeded_at")?.trim());

  if (hasSeededAt && fastState.projectCount > 0) {
    return readAllFromClient(prisma, fastState.metaRows);
  }

  const { result } = await seedPortfolioIfNeeded(prisma, defaultContent, {
    migrateJsonContent,
  });
  return result;
}

/**
 * Persists validated portfolio content via Prisma in a single transaction and returns normalized database state.
 */
export async function writePortfolioToPrisma(prisma, content) {
  await configureSqlitePragmas(prisma);

  return runWithTableRecovery(prisma, () =>
    prisma.$transaction(async (tx) => {
      const nowIso = new Date().toISOString();
      await writeContentRows(tx, content, {
        source: "database",
        seededAt: nowIso,
        updatedAt: nowIso,
        rowUpdatedAt: nowIso,
        overwriteSeededAt: false,
      });
      return readAllFromClient(tx);
    })
  );
}

/**
 * Resets the database back to defaultContent with source="seed".
 */
export async function resetPortfolioInPrisma(prisma, defaultContent) {
  const { result } = await seedPortfolioIfNeeded(prisma, defaultContent, {
    force: true,
  });
  return result;
}
