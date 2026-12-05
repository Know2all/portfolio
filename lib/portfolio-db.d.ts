import type { PrismaClient } from "@prisma/client";
import type {
  PortfolioContent,
  PortfolioContentResponse,
  PortfolioSource,
} from "./portfolio-schema";

export type { PortfolioContent, PortfolioContentResponse, PortfolioSource };

export interface SeedPortfolioOptions {
  force?: boolean;
  migrateJsonContent?: PortfolioContent | null;
}

export interface SeedPortfolioResult {
  seeded: boolean;
  migrated: boolean;
  result: PortfolioContentResponse;
}

export function createUniqueProjectId(
  name: string,
  existingIds?: Iterable<string>
): string;

export function configureSqlitePragmas(prisma: PrismaClient): Promise<void>;

export function ensurePortfolioTables(prisma: PrismaClient): Promise<void>;

export function seedPortfolioIfNeeded(
  prisma: PrismaClient,
  defaultContent: PortfolioContent,
  options?: SeedPortfolioOptions
): Promise<SeedPortfolioResult>;

export function readPortfolioFromPrisma(
  prisma: PrismaClient,
  defaultContent: PortfolioContent,
  migrateJsonContent?: PortfolioContent | null
): Promise<PortfolioContentResponse>;

export function writePortfolioToPrisma(
  prisma: PrismaClient,
  content: PortfolioContent
): Promise<PortfolioContentResponse>;

export function resetPortfolioInPrisma(
  prisma: PrismaClient,
  defaultContent: PortfolioContent
): Promise<PortfolioContentResponse>;
