# Engineering Standards (Next.js 15, React 19, TypeScript, WebGL)

## 1. Frontend & Creative Engineering
- Keep `"use client"` boundaries small; pass serializable props from Server Components.
- Dynamically import heavy Three.js / `@react-three/fiber` scenes (`next/dynamic` with `{ ssr: false }`) or guard WebGL APIs so SSR never touches `window` or `document` during render.
- Always clean up side effects: GSAP `gsap.context()` / `ScrollTrigger` instances, event listeners, `requestAnimationFrame` loops, and Three.js geometries/materials/textures on unmount.
- Respect `prefers-reduced-motion` for GSAP, Framer Motion, and continuous 3D camera/particle motion.
- Use semantic HTML (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`), accessible labels, keyboard navigation, and visible focus states.

## 2. Next.js Backend, Route Handlers & Server Actions
- Validate every external input (`req.json()`, `searchParams`, `FormData`, route params) with a strict schema (e.g., Zod) at entry; reject malformed payloads with `400` and structured error JSON.
- Enforce authentication and authorization inside every Route Handler and Server Action—never rely solely on UI hiding or middleware alone for sensitive mutations.
- Never trust client-supplied user IDs, roles, prices, or state transitions; derive identity from verified server sessions.
- Use explicit cache semantics (`cache: "no-store"`, `next: { revalidate, tags }`, `revalidateTag`, `revalidatePath`) and never cache user-private responses in shared caches.
- Return consistent JSON error shapes without leaking stack traces, SQL/ORM internals, or environment secrets.

## 3. Code Quality & Verification Gates
- Run `npx tsc --noEmit` after TypeScript edits and `npm run build` for App Router, Server/Client boundary, or config changes.
- Keep components modular, avoid duplicated data arrays or magic constants, and prefer shared helpers in `lib/`.
