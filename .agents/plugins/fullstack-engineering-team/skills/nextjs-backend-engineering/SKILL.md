---
name: nextjs-backend-engineering
description: >-
  Use when implementing or reviewing Next.js 15 App Router Route Handlers
  (app/api/**), Server Actions, input validation, authentication/authorization,
  caching/revalidation, rate limiting, or server-side integrations.
---

# Next.js Backend Engineering Workflow

## 1. Endpoint & Action Architecture
1. **Route Handlers (`app/api/**/route.ts`) vs Server Actions**:
   - Use **Route Handlers** for REST/webhook endpoints, third-party callbacks, healthchecks, streaming SSE/file responses, or non-form API consumers.
   - Use **Server Actions** (`"use server"`) for authenticated form/UI mutations coupled to Next.js cache invalidation.
2. **Runtime Choice**:
   - Default to the **Node.js runtime** when using Node SDKs, database drivers, crypto, or filesystem APIs.
   - Use `export const runtime = "edge"` only when all dependencies are Web-standard API compatible and low-latency edge execution is required.

## 2. Input Validation & Security Boundaries
1. **Validate at the Boundary**:
   - Parse `await request.json()`, `searchParams`, dynamic route `params` (remember `params` is a `Promise` in Next.js 15!), and `FormData` with a strict schema (e.g., Zod) before touching business logic.
   - Reject malformed input with HTTP `400` and a structured error shape:
     ```json
     { "error": { "code": "VALIDATION_ERROR", "message": "Invalid request payload", "details": [] } }
     ```
2. **AuthN / AuthZ & Trust Boundaries**:
   - Verify session/token inside every Route Handler and Server Action—never assume middleware alone protects an action.
   - Derive `userId` / tenant / role from the verified server session, never from request body fields.
   - Enforce safe external fetch rules (explicit timeout via `AbortSignal.timeout()`, allowlisted hosts to prevent SSRF).
3. **Secrets Hygiene**:
   - Read secrets only via `process.env.*` in server-only modules (consider `import "server-only"`). Never leak stack traces, env vars, or SQL errors in HTTP responses.

## 3. Caching, Revalidation & Reliability
- Explicitly configure `export const dynamic = "force-dynamic"` or `fetch(..., { cache, next: { revalidate, tags } })` per endpoint.
- Call `revalidateTag(...)` or `revalidatePath(...)` after mutations that affect cached RSC views.
- Add idempotency checks and rate limiting for public write endpoints (e.g., contact forms, webhooks, AI endpoints).

## 4. Verification
- Run `npx tsc --noEmit` and `npm run build` to verify Next.js 15 route typing (including `Promise` `params` / `searchParams`).
- Smoke-test valid payloads (`200`/`201`), malformed payloads (`400`), unauthorized requests (`401`/`403`), and upstream failures (`502`/`504`).
