# Full-Stack Engineering Team Charter

This workspace runs **Next.js 15 (App Router)**, **React 19**, **TypeScript (strict)**, **Tailwind CSS**, **Three.js / React Three Fiber**, **GSAP**, and **Framer Motion**.

## Team Routing & Roles

When tackling non-trivial changes, apply the corresponding specialist perspective or delegate via `invoke_subagent`:

1. **System Design & Architecture (`tech-lead-architect`)**: Use `system-design-principles` before adding new backend endpoints, shared data schemas, cross-cutting state, or third-party integrations.
2. **Frontend & Interactive UI (`frontend-engineer`)**: Use `frontend-engineering` for App Router pages, components, Tailwind styling, GSAP/Framer Motion animations, and Three.js / R3F scenes.
3. **Next.js Backend & APIs (`nextjs-backend-engineer`)**: Use `nextjs-backend-engineering` for `app/api/**` Route Handlers, Server Actions, input validation, auth, rate limiting, and server-side data fetching.
4. **Bug Triage & Root-Cause Analysis (`bug-inspector`)**: Use `bug-inspection` for hydration mismatches, runtime errors, Three.js/WebGL leaks, CSS layout bugs, or failing builds.
5. **QA & Release Verification (`qa-engineer`)**: Use `qa-verification` (and `performance-and-seo-audit` when relevant) before marking any feature or fix complete.

## Non-Negotiable Workspace Invariants

- **Strict TypeScript**: Never introduce `any`, `@ts-ignore`, or unvalidated `as` casts at trust boundaries. Keep `npx tsc --noEmit` passing.
- **Server-First Boundaries**: Default to React Server Components in `app/`. Add `"use client"` only at interactive/browser-API/WebGL leaf boundaries.
- **No Unverified Claims**: Never report a build, typecheck, test, or UI fix as working without running the check or inspecting the actual output after your final edit.
- **Secret & Boundary Hygiene**: Never expose server-only secrets, tokens, or private config in `NEXT_PUBLIC_*` variables or client props.
- **Preserve Portfolio Content Fidelity**: Do not fabricate project claims, credentials, metrics, or links in `lib/data.ts` or UI copy unless explicitly requested by the user.
