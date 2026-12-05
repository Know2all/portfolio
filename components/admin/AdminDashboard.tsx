"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { CATEGORIES, CONTACT, PROJECTS, VIDEOS } from "@/lib/data";
import {
  PORTFOLIO_LIMITS,
  validatePortfolioContent,
  type ContactInfo,
  type FieldErrors,
  type PortfolioContent,
  type PortfolioContentResponse,
  type PortfolioSource,
  type ProjectItem,
  type SocialLink,
} from "@/lib/portfolio-schema";

interface AdminDashboardProps {
  initialContent: PortfolioContent;
  initialSource: PortfolioSource;
  sessionExpiresAt: string;
}

type AdminTab = "projects" | "contact";

interface StatusBanner {
  kind: "success" | "error" | "info";
  message: string;
}

const VIDEO_PRESETS: ReadonlyArray<{ label: string; url: string }> = [
  { label: "Hero", url: VIDEOS.hero },
  { label: "Skills", url: VIDEOS.skills },
  { label: "Contact", url: VIDEOS.contact },
  { label: "Skills Mobile", url: VIDEOS.skills_mobile },
];

const ALL_CONSTELLATION_TECHS: readonly string[] = CATEGORIES.flatMap(
  (category) => category.techs
);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clonePortfolioContent(content: PortfolioContent): PortfolioContent {
  return {
    projects: content.projects.map((project) => ({
      ...(project.id ? { id: project.id } : {}),
      name: project.name,
      category: project.category,
      problem: project.problem,
      features: [...project.features],
      stack: [...project.stack],
      video: project.video,
      ...(project.liveUrl ? { liveUrl: project.liveUrl } : {}),
      ...(project.repoUrl ? { repoUrl: project.repoUrl } : {}),
    })),
    contact: {
      email: content.contact.email,
      phone: content.contact.phone ?? "",
      github: content.contact.github,
      linkedin: content.contact.linkedin,
      resume: content.contact.resume,
      socials: content.contact.socials
        ? content.contact.socials.map((social) => ({
            label: social.label,
            url: social.url,
          }))
        : [],
    },
    ...(content.updatedAt ? { updatedAt: content.updatedAt } : {}),
  };
}

function createDefaultSeedContent(): PortfolioContent {
  return clonePortfolioContent({
    projects: PROJECTS.map((project) => ({
      name: project.name,
      category: project.category,
      problem: project.problem,
      features: [...project.features],
      stack: [...project.stack],
      video: project.video,
    })),
    contact: {
      email: CONTACT.email,
      phone: CONTACT.phone,
      github: CONTACT.github,
      linkedin: CONTACT.linkedin,
      resume: CONTACT.resume,
      socials: [],
    },
  });
}

function normalizeForDirtyCheck(content: PortfolioContent): string {
  return JSON.stringify({
    projects: content.projects.map((project) => ({
      id: project.id ?? "",
      name: project.name,
      category: project.category,
      problem: project.problem,
      features: project.features,
      stack: project.stack,
      video: project.video,
      liveUrl: project.liveUrl ?? "",
      repoUrl: project.repoUrl ?? "",
    })),
    contact: {
      email: content.contact.email,
      phone: content.contact.phone ?? "",
      github: content.contact.github,
      linkedin: content.contact.linkedin,
      resume: content.contact.resume,
      socials: content.contact.socials ?? [],
    },
  });
}

function parsePortfolioSuccessResponse(
  payload: unknown
): PortfolioContentResponse | null {
  if (!isRecord(payload) || payload.ok !== true || !isRecord(payload.data)) {
    return null;
  }
  const rawSource = payload.data.source;
  if (rawSource !== "seed" && rawSource !== "database") {
    return null;
  }
  const validated = validatePortfolioContent(payload.data.content);
  if (!validated.ok) {
    return null;
  }
  return {
    content: validated.data,
    source: rawSource,
  };
}

function parseApiErrorPayload(
  payload: unknown
): { code?: string; message: string; fieldErrors?: FieldErrors } | null {
  if (!isRecord(payload) || payload.ok !== false || !isRecord(payload.error)) {
    return null;
  }
  if (typeof payload.error.message !== "string") {
    return null;
  }
  let parsedFieldErrors: FieldErrors | undefined;
  if (isRecord(payload.error.fieldErrors)) {
    const collected: FieldErrors = {};
    for (const [key, value] of Object.entries(payload.error.fieldErrors)) {
      if (typeof value === "string") {
        collected[key] = value;
      }
    }
    if (Object.keys(collected).length > 0) {
      parsedFieldErrors = collected;
    }
  }

  return {
    ...(typeof payload.error.code === "string"
      ? { code: payload.error.code }
      : {}),
    message: payload.error.message,
    ...(parsedFieldErrors ? { fieldErrors: parsedFieldErrors } : {}),
  };
}

function createEmptyProject(existingCount: number): ProjectItem {
  return {
    name: `New Project ${existingCount + 1}`,
    category: "Full-stack Engineering",
    problem: "",
    features: [],
    stack: [],
    video: VIDEOS.hero,
  };
}

export default function AdminDashboard({
  initialContent,
  initialSource,
  sessionExpiresAt,
}: AdminDashboardProps) {
  const router = useRouter();
  const [draft, setDraft] = useState<PortfolioContent>(() =>
    clonePortfolioContent(initialContent)
  );
  const [lastSavedContent, setLastSavedContent] = useState<PortfolioContent>(
    () => clonePortfolioContent(initialContent)
  );
  const savedFingerprint = useMemo(
    () => normalizeForDirtyCheck(lastSavedContent),
    [lastSavedContent]
  );
  const [source, setSource] = useState<PortfolioSource>(initialSource);
  const [activeTab, setActiveTab] = useState<AdminTab>("projects");
  const [selectedProjectIndex, setSelectedProjectIndex] = useState(0);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [statusBanner, setStatusBanner] = useState<StatusBanner | null>(null);
  const [saving, setSaving] = useState(false);
  const [resetConfirming, setResetConfirming] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [newStackTag, setNewStackTag] = useState("");
  const [pendingFocusKey, setPendingFocusKey] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const safeProjectIndex = Math.min(
    selectedProjectIndex,
    Math.max(0, draft.projects.length - 1)
  );
  const activeProject = draft.projects[safeProjectIndex];

  const hasUnsavedChanges = useMemo(
    () => normalizeForDirtyCheck(draft) !== savedFingerprint,
    [draft, savedFingerprint]
  );

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (!pendingFocusKey) return;
    const target = document.querySelector<HTMLElement>(
      `[data-field-key="${CSS.escape(pendingFocusKey)}"]`
    );
    if (target) {
      const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      target.scrollIntoView({
        block: "center",
        behavior: reducedMotion ? "auto" : "smooth",
      });
      target.focus({ preventScroll: true });
    }
    setPendingFocusKey(null);
  }, [pendingFocusKey, activeTab, safeProjectIndex]);

  const projectErrorCount = useMemo(
    () =>
      Object.keys(fieldErrors).filter((key) => key.startsWith("projects"))
        .length,
    [fieldErrors]
  );

  const contactErrorCount = useMemo(
    () =>
      Object.keys(fieldErrors).filter((key) => key.startsWith("contact"))
        .length,
    [fieldErrors]
  );

  const formattedUpdatedAt = useMemo(() => {
    if (!draft.updatedAt) return "Never modified";
    if (!mounted) return draft.updatedAt;
    const parsed = new Date(draft.updatedAt);
    return Number.isNaN(parsed.getTime())
      ? draft.updatedAt
      : parsed.toLocaleString();
  }, [draft.updatedAt, mounted]);

  const formattedSessionExpiry = useMemo(() => {
    if (!mounted) return "";
    const parsed = new Date(sessionExpiresAt);
    return Number.isNaN(parsed.getTime()) ? "" : parsed.toLocaleTimeString();
  }, [sessionExpiresAt, mounted]);

  const clearFieldError = (...keys: string[]) => {
    setFieldErrors((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const key of keys) {
        if (key in next) {
          delete next[key];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  };

  const clearErrorsWithPrefix = (prefix: string) => {
    setFieldErrors((prev) => {
      let changed = false;
      const next: FieldErrors = {};
      for (const [key, value] of Object.entries(prev)) {
        if (key === prefix || key.startsWith(`${prefix}.`)) {
          changed = true;
        } else {
          next[key] = value;
        }
      }
      return changed ? next : prev;
    });
  };

  const revealFirstError = (errors: FieldErrors) => {
    const firstKey = Object.keys(errors)[0];
    if (!firstKey) return;

    if (firstKey.startsWith("projects.")) {
      const match = /^projects\.(\d+)/.exec(firstKey);
      const index = match ? Number.parseInt(match[1], 10) : 0;
      setActiveTab("projects");
      if (!Number.isNaN(index) && index >= 0 && index < draft.projects.length) {
        setSelectedProjectIndex(index);
      }
    } else if (firstKey.startsWith("contact")) {
      setActiveTab("contact");
    }

    setPendingFocusKey(firstKey);
  };

  const updateProject = (
    index: number,
    updater: (project: ProjectItem) => ProjectItem
  ) => {
    setSavedNotice(null);
    setDraft((prev) => ({
      ...prev,
      projects: prev.projects.map((item, idx) =>
        idx === index ? updater(item) : item
      ),
    }));
  };

  const handleAddProject = () => {
    if (draft.projects.length >= PORTFOLIO_LIMITS.maxProjects) return;
    setSavedNotice(null);
    clearErrorsWithPrefix("projects");
    const nextIndex = draft.projects.length;
    setDraft((prev) => ({
      ...prev,
      projects: [...prev.projects, createEmptyProject(prev.projects.length)],
    }));
    setSelectedProjectIndex(nextIndex);
    setActiveTab("projects");
  };

  const handleMoveProject = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= draft.projects.length) return;
    setSavedNotice(null);
    clearErrorsWithPrefix("projects");
    setDraft((prev) => {
      const next = [...prev.projects];
      const current = next[index];
      const swap = next[targetIndex];
      if (!current || !swap) return prev;
      next[index] = swap;
      next[targetIndex] = current;
      return { ...prev, projects: next };
    });
    if (safeProjectIndex === index) {
      setSelectedProjectIndex(targetIndex);
    } else if (safeProjectIndex === targetIndex) {
      setSelectedProjectIndex(index);
    }
  };

  const handleDeleteProject = (index: number) => {
    if (draft.projects.length <= PORTFOLIO_LIMITS.minProjects) return;
    setSavedNotice(null);
    clearErrorsWithPrefix("projects");
    const nextLength = draft.projects.length - 1;
    setDraft((prev) => ({
      ...prev,
      projects: prev.projects.filter((_, idx) => idx !== index),
    }));
    if (safeProjectIndex >= nextLength) {
      setSelectedProjectIndex(Math.max(0, nextLength - 1));
    } else if (safeProjectIndex > index) {
      setSelectedProjectIndex(safeProjectIndex - 1);
    }
  };

  const handleAddFeature = (projectIndex: number) => {
    const project = draft.projects[projectIndex];
    if (
      !project ||
      project.features.length >= PORTFOLIO_LIMITS.maxFeaturesPerProject
    ) {
      return;
    }
    clearErrorsWithPrefix(`projects.${projectIndex}.features`);
    updateProject(projectIndex, (item) => ({
      ...item,
      features: [...item.features, ""],
    }));
  };

  const handleUpdateFeature = (
    projectIndex: number,
    featureIndex: number,
    value: string
  ) => {
    clearFieldError(
      `projects.${projectIndex}.features`,
      `projects.${projectIndex}.features.${featureIndex}`
    );
    updateProject(projectIndex, (item) => ({
      ...item,
      features: item.features.map((entry, idx) =>
        idx === featureIndex ? value : entry
      ),
    }));
  };

  const handleMoveFeature = (
    projectIndex: number,
    featureIndex: number,
    direction: -1 | 1
  ) => {
    const project = draft.projects[projectIndex];
    if (!project) return;
    const targetIndex = featureIndex + direction;
    if (targetIndex < 0 || targetIndex >= project.features.length) return;
    clearErrorsWithPrefix(`projects.${projectIndex}.features`);
    updateProject(projectIndex, (item) => {
      const next = [...item.features];
      const current = next[featureIndex];
      const swap = next[targetIndex];
      if (current === undefined || swap === undefined) return item;
      next[featureIndex] = swap;
      next[targetIndex] = current;
      return { ...item, features: next };
    });
  };

  const handleRemoveFeature = (projectIndex: number, featureIndex: number) => {
    clearErrorsWithPrefix(`projects.${projectIndex}.features`);
    updateProject(projectIndex, (item) => ({
      ...item,
      features: item.features.filter((_, idx) => idx !== featureIndex),
    }));
  };

  const handleAddStackItem = (projectIndex: number, rawTag: string) => {
    const trimmed = rawTag.trim();
    if (!trimmed) return;
    const project = draft.projects[projectIndex];
    if (!project) return;
    if (project.stack.includes(trimmed)) {
      setNewStackTag("");
      return;
    }
    if (project.stack.length >= PORTFOLIO_LIMITS.maxStackPerProject) return;
    clearErrorsWithPrefix(`projects.${projectIndex}.stack`);
    updateProject(projectIndex, (item) => ({
      ...item,
      stack: [...item.stack, trimmed],
    }));
    setNewStackTag("");
  };

  const handleTogglePresetStack = (projectIndex: number, tech: string) => {
    const project = draft.projects[projectIndex];
    if (!project) return;
    clearErrorsWithPrefix(`projects.${projectIndex}.stack`);
    if (project.stack.includes(tech)) {
      updateProject(projectIndex, (item) => ({
        ...item,
        stack: item.stack.filter((entry) => entry !== tech),
      }));
      return;
    }
    if (project.stack.length >= PORTFOLIO_LIMITS.maxStackPerProject) return;
    updateProject(projectIndex, (item) => ({
      ...item,
      stack: [...item.stack, tech],
    }));
  };

  const handleRemoveStackItem = (projectIndex: number, stackIndex: number) => {
    clearErrorsWithPrefix(`projects.${projectIndex}.stack`);
    updateProject(projectIndex, (item) => ({
      ...item,
      stack: item.stack.filter((_, idx) => idx !== stackIndex),
    }));
  };

  const updateContact = (updater: (contact: ContactInfo) => ContactInfo) => {
    setSavedNotice(null);
    setDraft((prev) => ({
      ...prev,
      contact: updater(prev.contact),
    }));
  };

  const handleAddSocial = () => {
    const currentSocials = draft.contact.socials ?? [];
    if (currentSocials.length >= PORTFOLIO_LIMITS.maxSocials) return;
    clearErrorsWithPrefix("contact.socials");
    updateContact((contact) => ({
      ...contact,
      socials: [...(contact.socials ?? []), { label: "", url: "" }],
    }));
  };

  const handleUpdateSocial = (
    index: number,
    patch: Partial<SocialLink>
  ) => {
    clearFieldError(
      "contact.socials",
      `contact.socials.${index}`,
      `contact.socials.${index}.label`,
      `contact.socials.${index}.url`
    );
    updateContact((contact) => ({
      ...contact,
      socials: (contact.socials ?? []).map((item, idx) =>
        idx === index ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleRemoveSocial = (index: number) => {
    clearErrorsWithPrefix("contact.socials");
    updateContact((contact) => ({
      ...contact,
      socials: (contact.socials ?? []).filter((_, idx) => idx !== index),
    }));
  };

  const applyServerContent = (
    response: PortfolioContentResponse,
    bannerMessage: string,
    noticeText: string
  ) => {
    const cloned = clonePortfolioContent(response.content);
    setDraft(cloned);
    setLastSavedContent(clonePortfolioContent(response.content));
    setSource(response.source);
    setFieldErrors({});
    setSelectedProjectIndex((prev) =>
      Math.min(prev, Math.max(0, cloned.projects.length - 1))
    );
    setStatusBanner({ kind: "success", message: bannerMessage });
    setSavedNotice(noticeText);
    router.refresh();
  };

  const persistPortfolioPayload = async (
    payload: PortfolioContent,
    successMessage: string,
    noticeText: string
  ): Promise<boolean> => {
    const response = await fetch("/api/admin/portfolio", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.status === 401) {
      router.push("/admin/login");
      router.refresh();
      return false;
    }

    let parsed: unknown = null;
    try {
      parsed = await response.json();
    } catch {
      parsed = null;
    }

    if (response.ok) {
      const successData = parsePortfolioSuccessResponse(parsed);
      if (successData) {
        applyServerContent(successData, successMessage, noticeText);
        return true;
      }
      setStatusBanner({
        kind: "error",
        message: "Unexpected response format from server.",
      });
      return false;
    }

    const apiError = parseApiErrorPayload(parsed);
    if (apiError?.fieldErrors) {
      setFieldErrors(apiError.fieldErrors);
      revealFirstError(apiError.fieldErrors);
    }

    setStatusBanner({
      kind: "error",
      message:
        apiError?.message ??
        (response.status === 503
          ? "Storage is currently read-only in this environment."
          : "Could not save portfolio changes."),
    });
    return false;
  };

  const handleSave = async () => {
    if (saving || resetting) return;
    setStatusBanner(null);
    setSavedNotice(null);

    const validation = validatePortfolioContent(draft);
    if (!validation.ok) {
      setFieldErrors(validation.fieldErrors);
      setStatusBanner({ kind: "error", message: validation.message });
      revealFirstError(validation.fieldErrors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      await persistPortfolioPayload(
        validation.data,
        "Portfolio changes saved and published.",
        "Saved"
      );
    } catch {
      setStatusBanner({
        kind: "error",
        message: "Network error while saving changes. Please try again.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetToDefaults = async () => {
    if (resetting || saving) return;
    setStatusBanner(null);
    setSavedNotice(null);
    setResetting(true);

    try {
      const deleteResponse = await fetch("/api/admin/portfolio", {
        method: "DELETE",
      });

      if (deleteResponse.status === 401) {
        router.push("/admin/login");
        router.refresh();
        return;
      }

      if (deleteResponse.status === 405) {
        const seed = createDefaultSeedContent();
        await persistPortfolioPayload(
          seed,
          "Portfolio reset to seeded defaults.",
          "Reset to defaults"
        );
        setResetConfirming(false);
        return;
      }

      let parsed: unknown = null;
      try {
        parsed = await deleteResponse.json();
      } catch {
        parsed = null;
      }

      if (deleteResponse.ok) {
        const successData = parsePortfolioSuccessResponse(parsed);
        if (successData) {
          applyServerContent(
            successData,
            "Prisma SQLite database reverted to seeded defaults.",
            "Reset to defaults"
          );
          setResetConfirming(false);
          return;
        }
      }

      const apiError = parseApiErrorPayload(parsed);
      setStatusBanner({
        kind: "error",
        message:
          apiError?.message ??
          "Failed to reset portfolio overrides. Please try again.",
      });
    } catch {
      setStatusBanner({
        kind: "error",
        message: "Network error while resetting portfolio.",
      });
    } finally {
      setResetting(false);
    }
  };

  const handleDiscardChanges = () => {
    setDraft(clonePortfolioContent(lastSavedContent));
    setFieldErrors({});
    setStatusBanner(null);
    setSavedNotice(null);
  };

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Redirect regardless so the user exits the console view.
    } finally {
      router.push("/admin/login");
      router.refresh();
    }
  };

  const activePrefix = `projects.${safeProjectIndex}`;
  const currentSocials = draft.contact.socials ?? [];

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 border-b border-line bg-background/95 backdrop-blur-xl">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 py-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface-low font-headline text-xs font-semibold text-primary">
                AM
              </span>
              <div>
                <h1 className="font-headline text-lg font-semibold tracking-[-0.02em] text-ink">
                  Portfolio Console
                </h1>
                <div className="flex flex-wrap items-center gap-2 text-xs text-outline">
                  <Link
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sand underline decoration-line underline-offset-4 transition-colors hover:text-primary"
                  >
                    View public site ↗
                  </Link>
                  {formattedSessionExpiry && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">
                        Session exp {formattedSessionExpiry}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono text-[11px] uppercase tracking-[0.08em] ${
                  source === "database"
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-line bg-surface-low text-sand"
                }`}
              >
                <i
                  className={`h-1.5 w-1.5 rounded-full ${
                    source === "database" ? "bg-primary" : "bg-outline"
                  }`}
                />
                {source === "database" ? "Prisma SQLite" : "Seeded defaults"}
              </span>

              <span className="rounded-full border border-line bg-surface px-3 py-1 font-mono text-[11px] text-outline">
                Updated: {formattedUpdatedAt}
              </span>

              {hasUnsavedChanges && (
                <span className="rounded-full border border-secondary/50 bg-secondary/15 px-3 py-1 font-mono text-[11px] text-secondary">
                  Unsaved changes
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {resetConfirming ? (
              <div
                role="group"
                aria-label="Confirm reset to default portfolio content"
                className="flex flex-wrap items-center gap-2 rounded-full border border-red-400/40 bg-red-500/10 px-3 py-1.5"
              >
                <span className="text-xs font-medium text-red-200">
                  Reset all projects &amp; contact to defaults?
                </span>
                <button
                  type="button"
                  onClick={handleResetToDefaults}
                  disabled={resetting}
                  className="rounded-full bg-red-400 px-3 py-1 text-xs font-semibold text-background transition-opacity hover:opacity-90 disabled:opacity-50"
                >
                  {resetting ? "Resetting..." : "Confirm reset"}
                </button>
                <button
                  type="button"
                  onClick={() => setResetConfirming(false)}
                  disabled={resetting}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-xs text-sand hover:text-ink"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setResetConfirming(true)}
                disabled={saving || resetting}
                className="btn-ghost !min-h-10 !px-4 !py-2 text-xs"
              >
                Reset to defaults
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="btn-ghost !min-h-10 !px-4 !py-2 text-xs"
            >
              {signingOut ? "Signing out..." : "Sign out"}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="wrap flex-1 py-8 md:py-12">
        {statusBanner && (
          <div
            role={statusBanner.kind === "error" ? "alert" : "status"}
            aria-live="polite"
            className={`mb-8 flex flex-wrap items-center justify-between gap-4 rounded-sm border px-5 py-4 text-sm ${
              statusBanner.kind === "error"
                ? "border-red-400/40 bg-red-500/10 text-red-200"
                : statusBanner.kind === "success"
                  ? "border-primary/40 bg-primary/10 text-ink"
                  : "border-secondary/40 bg-secondary/10 text-ink"
            }`}
          >
            <span>{statusBanner.message}</span>
            <button
              type="button"
              onClick={() => setStatusBanner(null)}
              aria-label="Dismiss status message"
              className="font-mono text-xs text-sand hover:text-ink"
            >
              Dismiss ×
            </button>
          </div>
        )}

        {/* Section Tabs */}
        <div
          role="tablist"
          aria-label="Portfolio sections"
          className="mb-8 flex flex-wrap gap-2 border-b border-line pb-4"
        >
          <button
            type="button"
            role="tab"
            id="tab-projects"
            aria-selected={activeTab === "projects"}
            aria-controls="panel-projects"
            onClick={() => setActiveTab("projects")}
            className={`inline-flex min-h-11 items-center gap-2.5 rounded-full border px-5 py-2 text-sm font-semibold transition-colors ${
              activeTab === "projects"
                ? "border-primary bg-primary text-on-primary-container"
                : "border-line bg-surface-low text-sand hover:border-primary hover:text-ink"
            }`}
          >
            <span>Projects ({draft.projects.length})</span>
            {projectErrorCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                  activeTab === "projects"
                    ? "bg-on-primary-container text-primary"
                    : "bg-red-500/20 text-red-200"
                }`}
              >
                {projectErrorCount} err
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            id="tab-contact"
            aria-selected={activeTab === "contact"}
            aria-controls="panel-contact"
            onClick={() => setActiveTab("contact")}
            className={`inline-flex min-h-11 items-center gap-2.5 rounded-full border px-5 py-2 text-sm font-semibold transition-colors ${
              activeTab === "contact"
                ? "border-primary bg-primary text-on-primary-container"
                : "border-line bg-surface-low text-sand hover:border-primary hover:text-ink"
            }`}
          >
            <span>Social Links &amp; Contact</span>
            {contactErrorCount > 0 && (
              <span
                className={`rounded-full px-2 py-0.5 font-mono text-[11px] ${
                  activeTab === "contact"
                    ? "bg-on-primary-container text-primary"
                    : "bg-red-500/20 text-red-200"
                }`}
              >
                {contactErrorCount} err
              </span>
            )}
          </button>
        </div>

        {/* Projects Tab Panel */}
        {activeTab === "projects" && (
          <section
            id="panel-projects"
            role="tabpanel"
            aria-labelledby="tab-projects"
            className="grid gap-8 lg:grid-cols-[320px_1fr]"
          >
            {/* Sidebar Rail */}
            <aside className="rounded-md border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <div>
                  <p className="label">Workshop items</p>
                  <p className="mt-1 font-mono text-xs text-sand">
                    {draft.projects.length} / {PORTFOLIO_LIMITS.maxProjects}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddProject}
                  disabled={
                    draft.projects.length >= PORTFOLIO_LIMITS.maxProjects
                  }
                  className="rounded-full border border-primary/50 bg-primary/10 px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-on-primary-container disabled:cursor-not-allowed disabled:opacity-40"
                >
                  + Add project
                </button>
              </div>

              {fieldErrors.projects && (
                <p
                  role="alert"
                  className="border-b border-line bg-red-500/10 px-5 py-3 text-xs text-red-200"
                >
                  {fieldErrors.projects}
                </p>
              )}

              <ul className="divide-y divide-line">
                {draft.projects.map((item, index) => {
                  const isSelected = safeProjectIndex === index;
                  const itemHasError = Object.keys(fieldErrors).some((key) =>
                    key.startsWith(`projects.${index}`)
                  );
                  return (
                    <li
                      key={item.id ?? `project-row-${index}`}
                      className={`p-3 transition-colors ${
                        isSelected ? "bg-surface-high" : "hover:bg-surface-low"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedProjectIndex(index)}
                          aria-current={isSelected ? "true" : undefined}
                          className="flex min-w-0 flex-1 items-start gap-3 rounded-sm p-2 text-left"
                        >
                          <span
                            className={`mt-0.5 font-mono text-xs ${
                              isSelected ? "text-primary" : "text-outline"
                            }`}
                          >
                            {String(index + 1).padStart(2, "0")}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-2">
                              <strong className="truncate font-headline text-sm font-semibold text-ink">
                                {item.name.trim() || "Untitled project"}
                              </strong>
                              {itemHasError && (
                                <span
                                  aria-label="Contains validation errors"
                                  className="h-2 w-2 shrink-0 rounded-full bg-red-400"
                                />
                              )}
                            </span>
                            <small className="mt-0.5 block truncate text-xs text-outline">
                              {item.category.trim() || "No category"}
                            </small>
                          </span>
                        </button>

                        <div className="flex shrink-0 items-center gap-1 pt-1.5">
                          <button
                            type="button"
                            onClick={() => handleMoveProject(index, -1)}
                            disabled={index === 0}
                            aria-label={`Move ${item.name || "project"} up`}
                            className="grid h-8 w-8 place-items-center rounded-sm border border-line bg-background text-xs text-sand hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveProject(index, 1)}
                            disabled={index === draft.projects.length - 1}
                            aria-label={`Move ${item.name || "project"} down`}
                            className="grid h-8 w-8 place-items-center rounded-sm border border-line bg-background text-xs text-sand hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(index)}
                            disabled={
                              draft.projects.length <=
                              PORTFOLIO_LIMITS.minProjects
                            }
                            aria-label={`Delete ${item.name || "project"}`}
                            className="grid h-8 w-8 place-items-center rounded-sm border border-line bg-background text-xs text-sand hover:border-red-400 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-30"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </aside>

            {/* Active Project Editor */}
            {activeProject && (
              <div className="rounded-md border border-line bg-surface p-6 md:p-8">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-5">
                  <div>
                    <p className="label text-secondary">
                      Editing project {String(safeProjectIndex + 1).padStart(2, "0")}
                    </p>
                    <h2 className="mt-1 font-headline text-2xl font-semibold text-ink">
                      {activeProject.name.trim() || "Untitled project"}
                    </h2>
                  </div>
                  <span className="font-mono text-xs text-outline">
                    Synced with Workshop &amp; Constellation
                  </span>
                </div>

                <div className="mt-6 space-y-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="project-name"
                          className="label text-sand"
                        >
                          Project name *
                        </label>
                        <span className="font-mono text-[11px] text-outline">
                          {activeProject.name.length}/{PORTFOLIO_LIMITS.projectNameMax}
                        </span>
                      </div>
                      <input
                        id="project-name"
                        data-field-key={`${activePrefix}.name`}
                        type="text"
                        maxLength={PORTFOLIO_LIMITS.projectNameMax}
                        value={activeProject.name}
                        onChange={(event) => {
                          clearFieldError(`${activePrefix}.name`);
                          updateProject(safeProjectIndex, (item) => ({
                            ...item,
                            name: event.target.value,
                          }));
                        }}
                        aria-invalid={
                          fieldErrors[`${activePrefix}.name`] ? "true" : "false"
                        }
                        className="mt-2 min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                      />
                      {fieldErrors[`${activePrefix}.name`] && (
                        <p className="mt-1.5 text-xs text-red-300" role="alert">
                          {fieldErrors[`${activePrefix}.name`]}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="project-category"
                          className="label text-sand"
                        >
                          Category *
                        </label>
                        <span className="font-mono text-[11px] text-outline">
                          {activeProject.category.length}/{PORTFOLIO_LIMITS.projectCategoryMax}
                        </span>
                      </div>
                      <input
                        id="project-category"
                        data-field-key={`${activePrefix}.category`}
                        type="text"
                        maxLength={PORTFOLIO_LIMITS.projectCategoryMax}
                        value={activeProject.category}
                        onChange={(event) => {
                          clearFieldError(`${activePrefix}.category`);
                          updateProject(safeProjectIndex, (item) => ({
                            ...item,
                            category: event.target.value,
                          }));
                        }}
                        aria-invalid={
                          fieldErrors[`${activePrefix}.category`]
                            ? "true"
                            : "false"
                        }
                        className="mt-2 min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                      />
                      {fieldErrors[`${activePrefix}.category`] && (
                        <p className="mt-1.5 text-xs text-red-300" role="alert">
                          {fieldErrors[`${activePrefix}.category`]}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="project-problem"
                        className="label text-sand"
                      >
                        Problem statement *
                      </label>
                      <span className="font-mono text-[11px] text-outline">
                        {activeProject.problem.length}/{PORTFOLIO_LIMITS.projectProblemMax}
                      </span>
                    </div>
                    <textarea
                      id="project-problem"
                      data-field-key={`${activePrefix}.problem`}
                      rows={3}
                      maxLength={PORTFOLIO_LIMITS.projectProblemMax}
                      value={activeProject.problem}
                      onChange={(event) => {
                        clearFieldError(`${activePrefix}.problem`);
                        updateProject(safeProjectIndex, (item) => ({
                          ...item,
                          problem: event.target.value,
                        }));
                      }}
                      aria-invalid={
                        fieldErrors[`${activePrefix}.problem`] ? "true" : "false"
                      }
                      className="mt-2 w-full rounded-sm border border-line bg-background px-4 py-3 text-sm leading-6 text-ink focus:border-primary focus:outline-none"
                    />
                    {fieldErrors[`${activePrefix}.problem`] && (
                      <p className="mt-1.5 text-xs text-red-300" role="alert">
                        {fieldErrors[`${activePrefix}.problem`]}
                      </p>
                    )}
                  </div>

                  {/* Video URL + Presets */}
                  <div>
                    <label htmlFor="project-video" className="label text-sand">
                      Video URL
                    </label>
                    <input
                      id="project-video"
                      data-field-key={`${activePrefix}.video`}
                      type="text"
                      maxLength={PORTFOLIO_LIMITS.urlMax}
                      value={activeProject.video}
                      placeholder="https://... or /videos/demo.mp4"
                      onChange={(event) => {
                        clearFieldError(`${activePrefix}.video`);
                        updateProject(safeProjectIndex, (item) => ({
                          ...item,
                          video: event.target.value,
                        }));
                      }}
                      aria-invalid={
                        fieldErrors[`${activePrefix}.video`] ? "true" : "false"
                      }
                      className="mt-2 min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none"
                    />
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] text-outline">
                        Presets:
                      </span>
                      {VIDEO_PRESETS.map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => {
                            clearFieldError(`${activePrefix}.video`);
                            updateProject(safeProjectIndex, (item) => ({
                              ...item,
                              video: preset.url,
                            }));
                          }}
                          className={`chip transition-colors hover:border-primary ${
                            activeProject.video === preset.url
                              ? "!border-primary !bg-primary/15 !text-primary"
                              : ""
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    {fieldErrors[`${activePrefix}.video`] && (
                      <p className="mt-1.5 text-xs text-red-300" role="alert">
                        {fieldErrors[`${activePrefix}.video`]}
                      </p>
                    )}
                  </div>

                  {/* Optional External URLs */}
                  <div className="grid gap-6 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor="project-live-url"
                        className="label text-sand"
                      >
                        Live URL (optional)
                      </label>
                      <input
                        id="project-live-url"
                        data-field-key={`${activePrefix}.liveUrl`}
                        type="url"
                        maxLength={PORTFOLIO_LIMITS.urlMax}
                        value={activeProject.liveUrl ?? ""}
                        placeholder="https://example.com"
                        onChange={(event) => {
                          clearFieldError(`${activePrefix}.liveUrl`);
                          const val = event.target.value;
                          updateProject(safeProjectIndex, (item) => {
                            const next: ProjectItem = { ...item };
                            if (val.trim().length > 0) {
                              next.liveUrl = val;
                            } else {
                              delete next.liveUrl;
                            }
                            return next;
                          });
                        }}
                        aria-invalid={
                          fieldErrors[`${activePrefix}.liveUrl`]
                            ? "true"
                            : "false"
                        }
                        className="mt-2 min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none"
                      />
                      {fieldErrors[`${activePrefix}.liveUrl`] && (
                        <p className="mt-1.5 text-xs text-red-300" role="alert">
                          {fieldErrors[`${activePrefix}.liveUrl`]}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="project-repo-url"
                        className="label text-sand"
                      >
                        Repository URL (optional)
                      </label>
                      <input
                        id="project-repo-url"
                        data-field-key={`${activePrefix}.repoUrl`}
                        type="url"
                        maxLength={PORTFOLIO_LIMITS.urlMax}
                        value={activeProject.repoUrl ?? ""}
                        placeholder="https://github.com/..."
                        onChange={(event) => {
                          clearFieldError(`${activePrefix}.repoUrl`);
                          const val = event.target.value;
                          updateProject(safeProjectIndex, (item) => {
                            const next: ProjectItem = { ...item };
                            if (val.trim().length > 0) {
                              next.repoUrl = val;
                            } else {
                              delete next.repoUrl;
                            }
                            return next;
                          });
                        }}
                        aria-invalid={
                          fieldErrors[`${activePrefix}.repoUrl`]
                            ? "true"
                            : "false"
                        }
                        className="mt-2 min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none"
                      />
                      {fieldErrors[`${activePrefix}.repoUrl`] && (
                        <p className="mt-1.5 text-xs text-red-300" role="alert">
                          {fieldErrors[`${activePrefix}.repoUrl`]}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Features List Editor */}
                  <div className="border-t border-line pt-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="label text-sand">
                          Core capabilities ({activeProject.features.length}/
                          {PORTFOLIO_LIMITS.maxFeaturesPerProject})
                        </p>
                        <p className="mt-1 text-xs text-outline">
                          Leave empty to use default Workshop architectural
                          fallbacks.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddFeature(safeProjectIndex)}
                        disabled={
                          activeProject.features.length >=
                          PORTFOLIO_LIMITS.maxFeaturesPerProject
                        }
                        className="rounded-full border border-line bg-surface-low px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        + Add feature
                      </button>
                    </div>

                    {fieldErrors[`${activePrefix}.features`] && (
                      <p className="mt-2 text-xs text-red-300" role="alert">
                        {fieldErrors[`${activePrefix}.features`]}
                      </p>
                    )}

                    {activeProject.features.length === 0 ? (
                      <p className="mt-4 rounded-sm border border-dashed border-line bg-background/60 px-4 py-4 text-xs text-outline">
                        No custom capabilities added yet. Click &ldquo;+ Add
                        feature&rdquo; to list engineering highlights.
                      </p>
                    ) : (
                      <ul className="mt-4 space-y-3">
                        {activeProject.features.map((feature, featureIndex) => {
                          const featureErrKey = `${activePrefix}.features.${featureIndex}`;
                          return (
                            <li key={`feature-${featureIndex}`}>
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-xs text-outline">
                                  {String(featureIndex + 1).padStart(2, "0")}
                                </span>
                                <input
                                  data-field-key={featureErrKey}
                                  type="text"
                                  maxLength={PORTFOLIO_LIMITS.featureMax}
                                  value={feature}
                                  aria-label={`Feature ${featureIndex + 1}`}
                                  placeholder="Describe a key architectural capability"
                                  onChange={(event) =>
                                    handleUpdateFeature(
                                      safeProjectIndex,
                                      featureIndex,
                                      event.target.value
                                    )
                                  }
                                  aria-invalid={
                                    fieldErrors[featureErrKey]
                                      ? "true"
                                      : "false"
                                  }
                                  className="min-h-10 flex-1 rounded-sm border border-line bg-background px-3.5 py-2 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleMoveFeature(
                                      safeProjectIndex,
                                      featureIndex,
                                      -1
                                    )
                                  }
                                  disabled={featureIndex === 0}
                                  aria-label={`Move feature ${featureIndex + 1} up`}
                                  className="grid h-10 w-9 shrink-0 place-items-center rounded-sm border border-line bg-background text-xs text-sand hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleMoveFeature(
                                      safeProjectIndex,
                                      featureIndex,
                                      1
                                    )
                                  }
                                  disabled={
                                    featureIndex ===
                                    activeProject.features.length - 1
                                  }
                                  aria-label={`Move feature ${featureIndex + 1} down`}
                                  className="grid h-10 w-9 shrink-0 place-items-center rounded-sm border border-line bg-background text-xs text-sand hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                                >
                                  ↓
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleRemoveFeature(
                                      safeProjectIndex,
                                      featureIndex
                                    )
                                  }
                                  aria-label={`Remove feature ${featureIndex + 1}`}
                                  className="grid h-10 w-9 shrink-0 place-items-center rounded-sm border border-line bg-background text-xs text-sand hover:border-red-400 hover:text-red-300"
                                >
                                  ×
                                </button>
                              </div>
                              {fieldErrors[featureErrKey] && (
                                <p
                                  className="ml-6 mt-1 text-xs text-red-300"
                                  role="alert"
                                >
                                  {fieldErrors[featureErrKey]}
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Stack Tags Editor */}
                  <div className="border-t border-line pt-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="label text-sand">
                          Technology stack ({activeProject.stack.length}/
                          {PORTFOLIO_LIMITS.maxStackPerProject})
                        </p>
                        <p className="mt-1 text-xs text-outline">
                          First 4 tags populate the 01–04 Workshop system layers;
                          matching tags link into Constellation.
                        </p>
                      </div>
                    </div>

                    {fieldErrors[`${activePrefix}.stack`] && (
                      <p className="mt-2 text-xs text-red-300" role="alert">
                        {fieldErrors[`${activePrefix}.stack`]}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      {activeProject.stack.map((tech, stackIndex) => {
                        const stackErrKey = `${activePrefix}.stack.${stackIndex}`;
                        return (
                          <span
                            key={`${tech}-${stackIndex}`}
                            className={`inline-flex items-center gap-2 rounded-sm border px-3 py-1.5 text-xs font-medium ${
                              fieldErrors[stackErrKey]
                                ? "border-red-400/60 bg-red-500/10 text-red-200"
                                : "border-primary/40 bg-primary/10 text-primary"
                            }`}
                          >
                            <span>{tech}</span>
                            <button
                              type="button"
                              onClick={() =>
                                handleRemoveStackItem(
                                  safeProjectIndex,
                                  stackIndex
                                )
                              }
                              aria-label={`Remove ${tech} from stack`}
                              className="text-sand transition-colors hover:text-ink"
                            >
                              ×
                            </button>
                          </span>
                        );
                      })}
                      {activeProject.stack.length === 0 && (
                        <span className="text-xs text-outline">
                          No stack technologies selected.
                        </span>
                      )}
                    </div>

                    <div className="mt-4 flex gap-2">
                      <input
                        data-field-key={`${activePrefix}.stack`}
                        type="text"
                        maxLength={PORTFOLIO_LIMITS.stackItemMax}
                        value={newStackTag}
                        aria-label="Add custom stack technology"
                        placeholder="Add custom technology (e.g., Redis)"
                        onChange={(event) => setNewStackTag(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") {
                            event.preventDefault();
                            handleAddStackItem(safeProjectIndex, newStackTag);
                          }
                        }}
                        disabled={
                          activeProject.stack.length >=
                          PORTFOLIO_LIMITS.maxStackPerProject
                        }
                        className="min-h-10 flex-1 rounded-sm border border-line bg-background px-3.5 py-2 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none disabled:opacity-50"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleAddStackItem(safeProjectIndex, newStackTag)
                        }
                        disabled={
                          !newStackTag.trim() ||
                          activeProject.stack.length >=
                            PORTFOLIO_LIMITS.maxStackPerProject
                        }
                        className="rounded-sm border border-line bg-surface-low px-4 text-xs font-semibold text-ink transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        Add tag
                      </button>
                    </div>

                    <div className="mt-5">
                      <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-outline">
                        Constellation quick-pick
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {ALL_CONSTELLATION_TECHS.map((tech) => {
                          const selected = activeProject.stack.includes(tech);
                          const atLimit =
                            !selected &&
                            activeProject.stack.length >=
                              PORTFOLIO_LIMITS.maxStackPerProject;
                          return (
                            <button
                              key={tech}
                              type="button"
                              aria-pressed={selected}
                              disabled={atLimit}
                              onClick={() =>
                                handleTogglePresetStack(safeProjectIndex, tech)
                              }
                              className={`chip transition-colors hover:border-primary disabled:cursor-not-allowed disabled:opacity-40 ${
                                selected
                                  ? "!border-primary !bg-primary !text-on-primary-container"
                                  : ""
                              }`}
                            >
                              {selected ? `✓ ${tech}` : `+ ${tech}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* Social Links & Contact Tab Panel */}
        {activeTab === "contact" && (
          <section
            id="panel-contact"
            role="tabpanel"
            aria-labelledby="tab-contact"
            className="mx-auto max-w-4xl rounded-md border border-line bg-surface p-6 md:p-8"
          >
            <div className="border-b border-line pb-5">
              <p className="label text-secondary">Contact &amp; Socials</p>
              <h2 className="mt-1 font-headline text-2xl font-semibold text-ink">
                Direct channels &amp; external profiles
              </h2>
              <p className="mt-2 text-sm text-sand">
                Updates the Contact section links, phone number, copy-email
                action, resume download, and extra social profiles.
              </p>
            </div>

            {fieldErrors.contact && (
              <p
                role="alert"
                className="mt-6 rounded-sm border border-red-400/40 bg-red-500/10 px-4 py-3 text-xs text-red-200"
              >
                {fieldErrors.contact}
              </p>
            )}

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div>
                <label htmlFor="contact-email" className="label text-sand">
                  Email address *
                </label>
                <input
                  id="contact-email"
                  data-field-key="contact.email"
                  type="email"
                  maxLength={PORTFOLIO_LIMITS.emailMax}
                  value={draft.contact.email}
                  onChange={(event) => {
                    clearFieldError("contact.email");
                    updateContact((contact) => ({
                      ...contact,
                      email: event.target.value,
                    }));
                  }}
                  aria-invalid={fieldErrors["contact.email"] ? "true" : "false"}
                  className="mt-2 min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink focus:border-primary focus:outline-none"
                />
                {fieldErrors["contact.email"] && (
                  <p className="mt-1.5 text-xs text-red-300" role="alert">
                    {fieldErrors["contact.email"]}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contact-phone" className="label text-sand">
                  Phone number
                </label>
                <input
                  id="contact-phone"
                  data-field-key="contact.phone"
                  type="tel"
                  maxLength={PORTFOLIO_LIMITS.phoneMax}
                  value={draft.contact.phone ?? ""}
                  placeholder="+91 98765 43210"
                  onChange={(event) => {
                    clearFieldError("contact.phone");
                    updateContact((contact) => ({
                      ...contact,
                      phone: event.target.value,
                    }));
                  }}
                  aria-invalid={fieldErrors["contact.phone"] ? "true" : "false"}
                  className="mt-2 min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-outline">
                  Leave empty to hide the phone number on the site.
                </p>
                {fieldErrors["contact.phone"] && (
                  <p className="mt-1.5 text-xs text-red-300" role="alert">
                    {fieldErrors["contact.phone"]}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contact-resume" className="label text-sand">
                  Resume URL
                </label>
                <input
                  id="contact-resume"
                  data-field-key="contact.resume"
                  type="text"
                  maxLength={PORTFOLIO_LIMITS.urlMax}
                  value={draft.contact.resume}
                  placeholder="https://..., /resume.pdf, or #"
                  onChange={(event) => {
                    clearFieldError("contact.resume");
                    updateContact((contact) => ({
                      ...contact,
                      resume: event.target.value,
                    }));
                  }}
                  aria-invalid={
                    fieldErrors["contact.resume"] ? "true" : "false"
                  }
                  className="mt-2 min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-outline">
                  Leave empty to hide the Download resume button.
                </p>
                {fieldErrors["contact.resume"] && (
                  <p className="mt-1.5 text-xs text-red-300" role="alert">
                    {fieldErrors["contact.resume"]}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contact-github" className="label text-sand">
                  GitHub URL
                </label>
                <input
                  id="contact-github"
                  data-field-key="contact.github"
                  type="url"
                  maxLength={PORTFOLIO_LIMITS.urlMax}
                  value={draft.contact.github}
                  placeholder="https://github.com/username"
                  onChange={(event) => {
                    clearFieldError("contact.github");
                    updateContact((contact) => ({
                      ...contact,
                      github: event.target.value,
                    }));
                  }}
                  aria-invalid={
                    fieldErrors["contact.github"] ? "true" : "false"
                  }
                  className="mt-2 min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none"
                />
                {fieldErrors["contact.github"] && (
                  <p className="mt-1.5 text-xs text-red-300" role="alert">
                    {fieldErrors["contact.github"]}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="contact-linkedin" className="label text-sand">
                  LinkedIn URL
                </label>
                <input
                  id="contact-linkedin"
                  data-field-key="contact.linkedin"
                  type="url"
                  maxLength={PORTFOLIO_LIMITS.urlMax}
                  value={draft.contact.linkedin}
                  placeholder="https://www.linkedin.com/in/..."
                  onChange={(event) => {
                    clearFieldError("contact.linkedin");
                    updateContact((contact) => ({
                      ...contact,
                      linkedin: event.target.value,
                    }));
                  }}
                  aria-invalid={
                    fieldErrors["contact.linkedin"] ? "true" : "false"
                  }
                  className="mt-2 min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none"
                />
                {fieldErrors["contact.linkedin"] && (
                  <p className="mt-1.5 text-xs text-red-300" role="alert">
                    {fieldErrors["contact.linkedin"]}
                  </p>
                )}
              </div>
            </div>

            {/* Extra Social Links */}
            <div className="mt-8 border-t border-line pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="label text-sand">
                    Additional social links ({currentSocials.length}/
                    {PORTFOLIO_LIMITS.maxSocials})
                  </p>
                  <p className="mt-1 text-xs text-outline">
                    Displayed alongside LinkedIn and GitHub in the Contact
                    section.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddSocial}
                  disabled={
                    currentSocials.length >= PORTFOLIO_LIMITS.maxSocials
                  }
                  className="rounded-full border border-line bg-surface-low px-3.5 py-2 text-xs font-semibold text-ink transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
                >
                  + Add social link
                </button>
              </div>

              {fieldErrors["contact.socials"] && (
                <p className="mt-2 text-xs text-red-300" role="alert">
                  {fieldErrors["contact.socials"]}
                </p>
              )}

              {currentSocials.length === 0 ? (
                <p className="mt-4 rounded-sm border border-dashed border-line bg-background/60 px-4 py-4 text-xs text-outline">
                  No additional social links configured. Click &ldquo;+ Add
                  social link&rdquo; to add X/Twitter, YouTube, Hugging Face,
                  or a blog link.
                </p>
              ) : (
                <ul className="mt-4 space-y-4">
                  {currentSocials.map((social, socialIndex) => {
                    const labelKey = `contact.socials.${socialIndex}.label`;
                    const urlKey = `contact.socials.${socialIndex}.url`;
                    return (
                      <li
                        key={`social-${socialIndex}`}
                        className="rounded-sm border border-line bg-background p-4"
                      >
                        <div className="grid gap-4 md:grid-cols-[200px_1fr_auto] md:items-start">
                          <div>
                            <label
                              htmlFor={`social-label-${socialIndex}`}
                              className="font-mono text-[11px] uppercase tracking-[0.08em] text-outline"
                            >
                              Label *
                            </label>
                            <input
                              id={`social-label-${socialIndex}`}
                              data-field-key={labelKey}
                              type="text"
                              maxLength={PORTFOLIO_LIMITS.socialLabelMax}
                              value={social.label}
                              placeholder="e.g., X / Twitter"
                              onChange={(event) =>
                                handleUpdateSocial(socialIndex, {
                                  label: event.target.value,
                                })
                              }
                              aria-invalid={
                                fieldErrors[labelKey] ? "true" : "false"
                              }
                              className="mt-1.5 min-h-10 w-full rounded-sm border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none"
                            />
                            {fieldErrors[labelKey] && (
                              <p
                                className="mt-1 text-xs text-red-300"
                                role="alert"
                              >
                                {fieldErrors[labelKey]}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor={`social-url-${socialIndex}`}
                              className="font-mono text-[11px] uppercase tracking-[0.08em] text-outline"
                            >
                              URL *
                            </label>
                            <input
                              id={`social-url-${socialIndex}`}
                              data-field-key={urlKey}
                              type="url"
                              maxLength={PORTFOLIO_LIMITS.urlMax}
                              value={social.url}
                              placeholder="https://..."
                              onChange={(event) =>
                                handleUpdateSocial(socialIndex, {
                                  url: event.target.value,
                                })
                              }
                              aria-invalid={
                                fieldErrors[urlKey] ? "true" : "false"
                              }
                              className="mt-1.5 min-h-10 w-full rounded-sm border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-outline focus:border-primary focus:outline-none"
                            />
                            {fieldErrors[urlKey] && (
                              <p
                                className="mt-1 text-xs text-red-300"
                                role="alert"
                              >
                                {fieldErrors[urlKey]}
                              </p>
                            )}
                          </div>

                          <div className="md:pt-6">
                            <button
                              type="button"
                              onClick={() => handleRemoveSocial(socialIndex)}
                              className="min-h-10 rounded-sm border border-line bg-surface-low px-3.5 text-xs font-medium text-sand transition-colors hover:border-red-400 hover:text-red-300"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        )}
      </main>

      {/* Sticky Save Bar */}
      <div className="sticky bottom-0 z-30 border-t border-line bg-background/95 backdrop-blur-md">
        <div className="wrap flex flex-wrap items-center justify-between gap-4 py-4">
          <div aria-live="polite" className="flex items-center gap-3 text-sm">
            {saving ? (
              <span className="font-mono text-xs text-secondary">
                Saving changes...
              </span>
            ) : savedNotice ? (
              <span className="inline-flex items-center gap-2 font-mono text-xs text-primary">
                <i className="h-2 w-2 rounded-full bg-primary" />
                {savedNotice}
              </span>
            ) : hasUnsavedChanges ? (
              <span className="font-mono text-xs text-secondary">
                You have unsaved changes.
              </span>
            ) : (
              <span className="font-mono text-xs text-outline">
                All changes synced.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {hasUnsavedChanges && (
              <button
                type="button"
                onClick={handleDiscardChanges}
                disabled={saving || resetting}
                className="btn-ghost !min-h-10 !px-4 !py-2 text-xs"
              >
                Discard changes
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || resetting}
              className="btn-primary !min-h-10 !px-6 !py-2 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
            >
              {saving ? "Saving..." : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
