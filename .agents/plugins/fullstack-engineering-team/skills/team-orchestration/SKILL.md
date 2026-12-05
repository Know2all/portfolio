---
name: team-orchestration
description: >-
  Use when coordinating a multi-role feature build, major refactor, or incident
  resolution across tech-lead-architect, frontend-engineer, nextjs-backend-engineer,
  bug-inspector, and qa-engineer.
---

# Multi-Agent Team Orchestration Workflow

Use this workflow to coordinate specialist agents cleanly without duplicate edits or integration mismatches.

## Phase 1: Architecture & Contract (`tech-lead-architect`)
1. Review the request and inspect affected files (`app/`, `components/`, `lib/`).
2. Define:
   - Component/module boundaries (Server vs Client, Route Handlers vs Server Actions)
   - Shared TypeScript interfaces & Zod schemas (single source of truth in `lib/`)
   - Acceptance criteria & edge cases
3. Freeze the API/props contract before parallel frontend & backend work begins.

## Phase 2: Parallel Implementation
- **Backend Track (`nextjs-backend-engineer`)**: Implement Route Handlers, Server Actions, validation, auth, caching/revalidation, and data helpers matching the frozen contract.
- **Frontend Track (`frontend-engineer`)**: Implement UI components, responsive Tailwind layout, accessibility, animations/3D scenes, and loading/error states against the shared contract.
- **File Ownership Rule**: Never assign two concurrent subagents to edit the same file simultaneously. Keep shared contract types in a dedicated file written in Phase 1.

## Phase 3: Integration & Triage (`bug-inspector` if needed)
- Wire frontend to backend endpoints/actions and run `npx tsc --noEmit` + `npm run build`.
- If any type, hydration, API, or runtime issue surfaces, route to `bug-inspector` for root-cause resolution.

## Phase 4: Release Gate (`qa-engineer`)
- Run `qa-verification` (static checks, production build, functional/edge-case matrix, responsive & live browser check if UI changed).
- Only report completion to the user once QA signs off with observed evidence.
