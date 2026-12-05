export const PORTFOLIO_LIMITS = {
  maxProjects: 20,
  minProjects: 1,
  projectIdMax: 64,
  projectNameMax: 80,
  projectCategoryMax: 80,
  projectProblemMax: 600,
  maxFeaturesPerProject: 12,
  featureMax: 220,
  maxStackPerProject: 16,
  stackItemMax: 50,
  urlMax: 500,
  emailMax: 254,
  phoneMax: 32,
  maxSocials: 10,
  socialLabelMax: 40,
  passwordMax: 256,
} as const;

export interface ProjectItem {
  id?: string;
  name: string;
  category: string;
  problem: string;
  features: string[];
  stack: string[];
  video: string;
  liveUrl?: string;
  repoUrl?: string;
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface ContactInfo {
  email: string;
  phone?: string;
  github: string;
  linkedin: string;
  resume: string;
  socials?: SocialLink[];
}

export interface PortfolioContent {
  projects: ProjectItem[];
  contact: ContactInfo;
  updatedAt?: string;
}

export const PORTFOLIO_SOURCES = ["seed", "database"] as const;

export type PortfolioSource = (typeof PORTFOLIO_SOURCES)[number];

export interface PortfolioContentResponse {
  content: PortfolioContent;
  source: PortfolioSource;
}

export interface AdminSessionView {
  authenticated: boolean;
  configured: boolean;
  expiresAt: string | null;
}

export interface LoginRequest {
  password: string;
}

export interface LoginSuccess {
  authenticated: true;
  expiresAt: string;
}

export interface LogoutSuccess {
  authenticated: false;
}

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "INVALID_CREDENTIALS"
  | "AUTH_NOT_CONFIGURED"
  | "RATE_LIMITED"
  | "ORIGIN_MISMATCH"
  | "PAYLOAD_TOO_LARGE"
  | "STORAGE_READ_ONLY"
  | "STORAGE_WRITE_FAILED"
  | "INTERNAL_ERROR";

export type FieldErrors = Record<string, string>;

export interface ApiErrorPayload {
  code: ApiErrorCode;
  message: string;
  fieldErrors?: FieldErrors;
}

export type ApiResponse<T> =
  | { ok: true; data: T }
  | { ok: false; error: ApiErrorPayload };

export type ValidationResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string; fieldErrors: FieldErrors };

const EMAIL_REGEX = /^[^\s@<>?#/]+@[^\s@<>?#/]+\.[^\s@<>?#/]+$/;
const PHONE_CHARS_REGEX = /^\+?[0-9\s().-]+$/;
const PROJECT_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasDisallowedControlChars(value: string): boolean {
  return CONTROL_CHARS_REGEX.test(value);
}

export function isExternalHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function isSafeRootRelativePath(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !/\s/.test(trimmed) &&
    !hasDisallowedControlChars(trimmed)
  );
}

export function formatPhoneHref(value: string): string {
  const trimmed = value.trim();
  if (!trimmed || !PHONE_CHARS_REGEX.test(trimmed)) return "";
  const hasLeadingPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (digits.length < 6 || digits.length > 20) return "";
  return `tel:${hasLeadingPlus ? "+" : ""}${digits}`;
}

interface UrlValidationOptions {
  allowEmpty?: boolean;
  allowHash?: boolean;
  allowRelativePath?: boolean;
  label: string;
}

function validateUrlField(
  raw: unknown,
  fieldKey: string,
  errors: FieldErrors,
  options: UrlValidationOptions
): string | undefined {
  if (raw === undefined || raw === null) {
    if (options.allowEmpty) return "";
    errors[fieldKey] = `${options.label} is required.`;
    return undefined;
  }
  if (typeof raw !== "string") {
    errors[fieldKey] = `${options.label} must be a string.`;
    return undefined;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    if (options.allowEmpty) return "";
    errors[fieldKey] = `${options.label} is required.`;
    return undefined;
  }
  if (trimmed.length > PORTFOLIO_LIMITS.urlMax) {
    errors[fieldKey] = `${options.label} must be at most ${PORTFOLIO_LIMITS.urlMax} characters.`;
    return undefined;
  }
  if (hasDisallowedControlChars(trimmed)) {
    errors[fieldKey] = `${options.label} contains invalid characters.`;
    return undefined;
  }
  if (options.allowHash && trimmed === "#") {
    return "#";
  }
  if (options.allowRelativePath && isSafeRootRelativePath(trimmed)) {
    return trimmed;
  }
  if (isExternalHttpUrl(trimmed)) {
    return trimmed;
  }
  const allowedHint = options.allowRelativePath
    ? "an http(s) URL or a root-relative path starting with /"
    : "an http:// or https:// URL";
  errors[fieldKey] = `${options.label} must be ${allowedHint}.`;
  return undefined;
}

function validateRequiredText(
  raw: unknown,
  fieldKey: string,
  label: string,
  maxLength: number,
  errors: FieldErrors
): string {
  if (typeof raw !== "string") {
    errors[fieldKey] = `${label} is required.`;
    return "";
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    errors[fieldKey] = `${label} is required.`;
    return "";
  }
  if (trimmed.length > maxLength) {
    errors[fieldKey] = `${label} must be at most ${maxLength} characters.`;
    return "";
  }
  if (hasDisallowedControlChars(trimmed)) {
    errors[fieldKey] = `${label} contains invalid characters.`;
    return "";
  }
  return trimmed;
}

function validateStringList(
  raw: unknown,
  fieldKey: string,
  itemLabel: string,
  maxItems: number,
  maxItemLength: number,
  errors: FieldErrors
): string[] {
  if (!Array.isArray(raw)) {
    errors[fieldKey] = `${itemLabel} list must be an array.`;
    return [];
  }
  if (raw.length > maxItems) {
    errors[fieldKey] = `At most ${maxItems} ${itemLabel.toLowerCase()} items are allowed.`;
    return [];
  }
  const result: string[] = [];
  for (let i = 0; i < raw.length; i += 1) {
    const entry = raw[i];
    const entryKey = `${fieldKey}.${i}`;
    if (typeof entry !== "string") {
      errors[entryKey] = `${itemLabel} item must be a string.`;
      continue;
    }
    const trimmed = entry.trim();
    if (!trimmed) {
      errors[entryKey] = `${itemLabel} item cannot be empty.`;
      continue;
    }
    if (trimmed.length > maxItemLength) {
      errors[entryKey] = `${itemLabel} item must be at most ${maxItemLength} characters.`;
      continue;
    }
    if (hasDisallowedControlChars(trimmed)) {
      errors[entryKey] = `${itemLabel} item contains invalid characters.`;
      continue;
    }
    result.push(trimmed);
  }
  return result;
}

export function validateLoginInput(input: unknown): ValidationResult<LoginRequest> {
  if (!isRecord(input)) {
    return {
      ok: false,
      message: "Invalid login payload.",
      fieldErrors: { _form: "Request body must be a JSON object." },
    };
  }
  const rawPassword = input.password;
  if (typeof rawPassword !== "string" || rawPassword.length === 0) {
    return {
      ok: false,
      message: "Password is required.",
      fieldErrors: { password: "Password is required." },
    };
  }
  if (rawPassword.length > PORTFOLIO_LIMITS.passwordMax) {
    const message = `Password must be at most ${PORTFOLIO_LIMITS.passwordMax} characters.`;
    return {
      ok: false,
      message,
      fieldErrors: { password: message },
    };
  }
  if (rawPassword.includes("\0")) {
    const message = "Password contains invalid characters.";
    return {
      ok: false,
      message,
      fieldErrors: { password: message },
    };
  }

  return {
    ok: true,
    data: { password: rawPassword },
  };
}

export function validatePortfolioContent(
  input: unknown
): ValidationResult<PortfolioContent> {
  const fieldErrors: FieldErrors = {};

  if (!isRecord(input)) {
    return {
      ok: false,
      message: "Invalid portfolio payload.",
      fieldErrors: { _form: "Request body must be a JSON object." },
    };
  }

  // 1. Validate projects
  const projects: ProjectItem[] = [];
  if (!Array.isArray(input.projects)) {
    fieldErrors.projects = "Projects must be an array.";
  } else {
    if (input.projects.length < PORTFOLIO_LIMITS.minProjects) {
      fieldErrors.projects = `At least ${PORTFOLIO_LIMITS.minProjects} project is required.`;
    } else if (input.projects.length > PORTFOLIO_LIMITS.maxProjects) {
      fieldErrors.projects = `At most ${PORTFOLIO_LIMITS.maxProjects} projects are allowed.`;
    }

    const seenNames = new Set<string>();
    const limit = Math.min(input.projects.length, PORTFOLIO_LIMITS.maxProjects);

    for (let i = 0; i < limit; i += 1) {
      const rawProject = input.projects[i];
      const prefix = `projects.${i}`;

      if (!isRecord(rawProject)) {
        fieldErrors[prefix] = "Project entry must be an object.";
        continue;
      }

      let id: string | undefined;
      if (rawProject.id !== undefined && rawProject.id !== null) {
        if (typeof rawProject.id !== "string") {
          fieldErrors[`${prefix}.id`] = "Project ID must be a string.";
        } else {
          const trimmedId = rawProject.id.trim();
          if (trimmedId.length > 0) {
            if (
              trimmedId.length > PORTFOLIO_LIMITS.projectIdMax ||
              !PROJECT_ID_REGEX.test(trimmedId)
            ) {
              fieldErrors[`${prefix}.id`] =
                "Project ID may only use letters, numbers, hyphens, and underscores.";
            } else {
              id = trimmedId;
            }
          }
        }
      }

      const name = validateRequiredText(
        rawProject.name,
        `${prefix}.name`,
        "Project name",
        PORTFOLIO_LIMITS.projectNameMax,
        fieldErrors
      );

      if (name) {
        const normalizedName = name.toLowerCase();
        if (seenNames.has(normalizedName)) {
          fieldErrors[`${prefix}.name`] = "Project name must be unique.";
        } else {
          seenNames.add(normalizedName);
        }
      }

      const category = validateRequiredText(
        rawProject.category,
        `${prefix}.category`,
        "Category",
        PORTFOLIO_LIMITS.projectCategoryMax,
        fieldErrors
      );

      const problem = validateRequiredText(
        rawProject.problem,
        `${prefix}.problem`,
        "Problem statement",
        PORTFOLIO_LIMITS.projectProblemMax,
        fieldErrors
      );

      const features = validateStringList(
        rawProject.features,
        `${prefix}.features`,
        "Feature",
        PORTFOLIO_LIMITS.maxFeaturesPerProject,
        PORTFOLIO_LIMITS.featureMax,
        fieldErrors
      );

      const stack = validateStringList(
        rawProject.stack,
        `${prefix}.stack`,
        "Stack",
        PORTFOLIO_LIMITS.maxStackPerProject,
        PORTFOLIO_LIMITS.stackItemMax,
        fieldErrors
      );

      const video =
        validateUrlField(rawProject.video, `${prefix}.video`, fieldErrors, {
          allowEmpty: true,
          allowRelativePath: true,
          label: "Video URL",
        }) ?? "";

      const liveUrlRaw = validateUrlField(
        rawProject.liveUrl,
        `${prefix}.liveUrl`,
        fieldErrors,
        {
          allowEmpty: true,
          label: "Live URL",
        }
      );

      const repoUrlRaw = validateUrlField(
        rawProject.repoUrl,
        `${prefix}.repoUrl`,
        fieldErrors,
        {
          allowEmpty: true,
          label: "Repository URL",
        }
      );

      const projectItem: ProjectItem = {
        ...(id ? { id } : {}),
        name,
        category,
        problem,
        features,
        stack,
        video,
        ...(liveUrlRaw ? { liveUrl: liveUrlRaw } : {}),
        ...(repoUrlRaw ? { repoUrl: repoUrlRaw } : {}),
      };

      projects.push(projectItem);
    }
  }

  // 2. Validate contact info
  const contact: ContactInfo = {
    email: "",
    github: "",
    linkedin: "",
    resume: "",
  };

  if (!isRecord(input.contact)) {
    fieldErrors.contact = "Contact details must be an object.";
  } else {
    const rawEmail = input.contact.email;
    if (typeof rawEmail !== "string" || !rawEmail.trim()) {
      fieldErrors["contact.email"] = "Email is required.";
    } else {
      const trimmedEmail = rawEmail.trim();
      if (trimmedEmail.length > PORTFOLIO_LIMITS.emailMax) {
        fieldErrors["contact.email"] = `Email must be at most ${PORTFOLIO_LIMITS.emailMax} characters.`;
      } else if (
        hasDisallowedControlChars(trimmedEmail) ||
        !EMAIL_REGEX.test(trimmedEmail)
      ) {
        fieldErrors["contact.email"] = "Enter a valid email address.";
      } else {
        contact.email = trimmedEmail;
      }
    }

    if (input.contact.phone !== undefined && input.contact.phone !== null) {
      if (typeof input.contact.phone !== "string") {
        fieldErrors["contact.phone"] = "Phone number must be a string.";
      } else {
        const trimmedPhone = input.contact.phone.trim();
        if (trimmedPhone) {
          const digits = trimmedPhone.replace(/\D/g, "");
          if (trimmedPhone.length > PORTFOLIO_LIMITS.phoneMax) {
            fieldErrors["contact.phone"] =
              `Phone number must be at most ${PORTFOLIO_LIMITS.phoneMax} characters.`;
          } else if (
            hasDisallowedControlChars(trimmedPhone) ||
            !PHONE_CHARS_REGEX.test(trimmedPhone) ||
            digits.length < 6 ||
            digits.length > 20
          ) {
            fieldErrors["contact.phone"] =
              "Enter a valid phone number (6–20 digits, optional +, spaces, dashes, or parentheses).";
          } else {
            contact.phone = trimmedPhone;
          }
        }
      }
    }

    contact.github =
      validateUrlField(input.contact.github, "contact.github", fieldErrors, {
        allowEmpty: true,
        allowHash: true,
        label: "GitHub URL",
      }) ?? "";

    contact.linkedin =
      validateUrlField(input.contact.linkedin, "contact.linkedin", fieldErrors, {
        allowEmpty: true,
        allowHash: true,
        label: "LinkedIn URL",
      }) ?? "";

    contact.resume =
      validateUrlField(input.contact.resume, "contact.resume", fieldErrors, {
        allowEmpty: true,
        allowHash: true,
        allowRelativePath: true,
        label: "Resume URL",
      }) ?? "";

    if (input.contact.socials !== undefined && input.contact.socials !== null) {
      if (!Array.isArray(input.contact.socials)) {
        fieldErrors["contact.socials"] = "Social links must be an array.";
      } else if (input.contact.socials.length > PORTFOLIO_LIMITS.maxSocials) {
        fieldErrors["contact.socials"] =
          `At most ${PORTFOLIO_LIMITS.maxSocials} extra social links are allowed.`;
      } else {
        const socials: SocialLink[] = [];
        for (let i = 0; i < input.contact.socials.length; i += 1) {
          const item = input.contact.socials[i];
          const prefix = `contact.socials.${i}`;
          if (!isRecord(item)) {
            fieldErrors[prefix] = "Social link entry must be an object.";
            continue;
          }
          const label = validateRequiredText(
            item.label,
            `${prefix}.label`,
            "Social label",
            PORTFOLIO_LIMITS.socialLabelMax,
            fieldErrors
          );
          const url =
            validateUrlField(item.url, `${prefix}.url`, fieldErrors, {
              allowEmpty: false,
              label: "Social URL",
            }) ?? "";
          socials.push({ label, url });
        }
        if (socials.length > 0) {
          contact.socials = socials;
        }
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      message: "Please fix the highlighted validation errors.",
      fieldErrors,
    };
  }

  const updatedAt =
    typeof input.updatedAt === "string" &&
    !Number.isNaN(Date.parse(input.updatedAt))
      ? input.updatedAt
      : undefined;

  return {
    ok: true,
    data: {
      projects,
      contact,
      ...(updatedAt ? { updatedAt } : {}),
    },
  };
}

/**
 * Matches Constellation's related-projects filter while preserving legacy
 * implicit associations from lib/data.ts when default project names are present.
 */
export function getProjectsForTech(
  tech: string,
  projects: readonly ProjectItem[]
): string[] {
  return projects
    .filter(
      (project) =>
        project.stack.includes(tech) ||
        (tech === "Python" &&
          ["Med.Bot", "PyroSaaS", "Zoya AI"].includes(project.name)) ||
        (tech === "Django REST Framework" && project.name === "Med.Bot")
    )
    .map((project) => project.name);
}
