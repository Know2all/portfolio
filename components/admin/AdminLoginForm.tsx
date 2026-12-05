"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { validateLoginInput } from "@/lib/portfolio-schema";

interface AdminLoginFormProps {
  isConfigured: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseApiErrorMessage(payload: unknown): string | null {
  if (!isRecord(payload) || payload.ok !== false || !isRecord(payload.error)) {
    return null;
  }
  return typeof payload.error.message === "string" ? payload.error.message : null;
}

export default function AdminLoginForm({ isConfigured }: AdminLoginFormProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isConfigured || submitting) return;

    setErrorMessage(null);

    const validation = validateLoginInput({ password });
    if (!validation.ok) {
      setErrorMessage(validation.fieldErrors.password ?? validation.message);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: validation.data.password }),
      });

      let parsed: unknown = null;
      try {
        parsed = await response.json();
      } catch {
        parsed = null;
      }

      if (response.ok && isRecord(parsed) && parsed.ok === true) {
        router.push("/admin");
        router.refresh();
        return;
      }

      const apiMessage = parseApiErrorMessage(parsed);
      setErrorMessage(
        apiMessage ??
          (response.status === 429
            ? "Too many login attempts. Please wait and try again."
            : "Authentication failed. Check your password and try again.")
      );
    } catch {
      setErrorMessage("Network error while signing in. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="relative flex min-h-screen flex-col justify-between px-5 py-10 md:px-10">
      <div className="mx-auto flex w-full max-w-lg items-center justify-between">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-sand transition-colors hover:text-primary"
        >
          ← Back to portfolio
        </Link>
        <span className="font-mono text-xs uppercase tracking-[0.12em] text-outline">
          Admin Console
        </span>
      </div>

      <section
        aria-labelledby="admin-login-heading"
        className="mx-auto my-12 w-full max-w-lg rounded-md border border-line bg-surface p-6 shadow-2xl md:p-10"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line pb-6">
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-full border border-line bg-surface-low font-headline text-xs font-semibold text-primary">
              AM
            </span>
            <div>
              <p className="label text-secondary">Restricted access</p>
              <h1
                id="admin-login-heading"
                className="mt-1 font-headline text-2xl font-semibold tracking-[-0.02em] text-ink md:text-3xl"
              >
                Sign in to Portfolio Console
              </h1>
            </div>
          </div>
        </div>

        {!isConfigured && (
          <div
            role="status"
            className="mt-6 rounded-sm border border-secondary/40 bg-secondary/10 p-4 text-sm leading-6 text-ink"
          >
            <p className="font-semibold text-secondary">
              Admin authentication is not configured
            </p>
            <p className="mt-1 text-sand">
              Set <code className="font-mono text-ink">ADMIN_PASSWORD</code> and{" "}
              <code className="font-mono text-ink">ADMIN_SESSION_SECRET</code> in{" "}
              <code className="font-mono text-ink">.env.local</code> and restart
              the server to enable console sign-in.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-8 space-y-6" noValidate>
          <div>
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="admin-password"
                className="label text-sand"
              >
                Admin password
              </label>
              <span className="font-mono text-[11px] text-outline">
                Session cookie · HttpOnly
              </span>
            </div>

            <div className="mt-2.5 flex items-stretch gap-2">
              <input
                id="admin-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                disabled={!isConfigured || submitting}
                aria-invalid={errorMessage ? "true" : "false"}
                aria-describedby={errorMessage ? "admin-login-error" : undefined}
                placeholder="Enter admin password"
                className="min-h-11 w-full rounded-sm border border-line bg-background px-4 py-2.5 text-sm text-ink placeholder:text-outline transition-colors focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={!isConfigured || submitting}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="min-h-11 shrink-0 rounded-sm border border-line bg-surface-low px-3.5 font-mono text-xs font-medium text-sand transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-50"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {errorMessage && (
            <p
              id="admin-login-error"
              role="alert"
              className="rounded-sm border border-red-400/40 bg-red-500/10 px-4 py-3 text-sm text-red-200"
            >
              {errorMessage}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <p className="text-xs text-outline">
              Changes update Workshop, Constellation, and Contact sections.
            </p>
            <button
              type="submit"
              disabled={!isConfigured || submitting}
              className="btn-primary w-full sm:w-auto disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
            >
              {submitting ? "Signing in..." : "Sign in →"}
            </button>
          </div>
        </form>
      </section>

      <footer className="mx-auto flex w-full max-w-lg items-center justify-between border-t border-line pt-4 text-xs text-outline">
        <span>Anwar Mydheen K. · Editorial System</span>
        <span className="font-mono">/admin/login</span>
      </footer>
    </main>
  );
}
