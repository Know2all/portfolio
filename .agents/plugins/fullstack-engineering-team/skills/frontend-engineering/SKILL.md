---
name: frontend-engineering
description: >-
  Use when designing, building, or refactoring React 19 / Next.js 15 App Router
  UI components, Tailwind CSS layouts, Framer Motion / GSAP animations, or
  Three.js / React Three Fiber 3D scenes in the workspace.
---

# Frontend Engineering Workflow

## 1. Component & Boundary Design
1. **Server vs Client Split**:
   - Keep `app/**/page.tsx` and `app/**/layout.tsx` as Server Components by default.
   - Push `"use client"` down to the smallest interactive leaf components (forms, modals, scroll/animation wrappers, `<Canvas>` scenes).
   - Pass only plain, JSON-serializable props from Server Components to Client Components.
2. **State & Data Flow**:
   - Derive computed values instead of duplicating state in `useEffect`.
   - Keep shared portfolio/domain fixtures typed in `lib/data.ts` and reusable hooks in `lib/hooks.ts`.

## 2. Styling, Layout & Accessibility
1. **Tailwind & Design Tokens**:
   - Reuse existing font CSS variables (`--font-space`, `--font-inter`) and Tailwind theme tokens (`tailwind.config.ts`).
   - Design mobile-first (`375px` up to `1440px+`), verifying zero horizontal overflow (`overflow-x-hidden` only when not breaking `sticky` elements).
2. **Accessibility (WCAG 2.1 AA)**:
   - Use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<footer>`) and proper heading hierarchy (`h1` -> `h2` -> `h3`).
   - Provide `aria-label` on icon-only buttons, keyboard focus rings (`focus-visible:`), and `prefers-reduced-motion` fallbacks.

## 3. Motion & 3D WebGL (`GSAP`, `Framer Motion`, `Three.js` / `R3F`)
1. **Dynamic Loading & SSR Safety**:
   - Load heavy `@react-three/fiber` / `three` scene components with `next/dynamic(() => import(...), { ssr: false })` or guard browser globals inside `useEffect`.
2. **Lifecycle & Memory Cleanup**:
   - Wrap GSAP animations in `gsap.context(() => { ... }, containerRef)` and return `() => ctx.revert()` in `useEffect`.
   - Dispose manually allocated `BufferGeometry`, `Material`, `Texture`, and cancel `requestAnimationFrame` on unmount.
   - Cap DPR (`dpr={[1, 2]}`) on R3F `<Canvas>` to protect mobile GPU frame budgets.

## 4. Verification
- Run `npx tsc --noEmit` to confirm zero type errors.
- Run `npm run build` to verify App Router SSR/client bundling succeeds cleanly.
- Visually verify desktop + mobile layouts and interactive states when UI changes are significant.
