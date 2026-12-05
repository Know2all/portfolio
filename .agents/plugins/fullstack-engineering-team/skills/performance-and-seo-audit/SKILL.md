---
name: performance-and-seo-audit
description: >-
  Use when auditing or optimizing Next.js bundle size, Core Web Vitals (LCP, INP,
  CLS), Three.js/GSAP client weight, media loading, metadata, and technical SEO.
---

# Performance & Technical SEO Audit

## 1. Bundle & Rendering Performance
1. **Client JS Budget**:
   - Inspect `"use client"` usage across `app/` and `components/`. Ensure static sections stay Server Components.
   - Verify heavy libraries (`three`, `@react-three/fiber`, `@react-three/drei`, `gsap`) are dynamically imported or code-split where not needed for initial paint.
2. **Core Web Vitals**:
   - **LCP**: Ensure hero headline/media is not blocked behind heavy JS hydration or unprioritized fetches. Keep hero `<video>`/`<img>` lightweight with `preload="metadata"` or poster fallbacks.
   - **CLS**: Reserve explicit dimensions / aspect ratios for images, videos, canvases, and dynamically revealed cards; use `next/font` (`display: "swap"`).
   - **INP**: Avoid main-thread stalls during scroll/hover; keep WebGL frame loops lean, pause offscreen animations (`IntersectionObserver`), and avoid synchronous layout thrashing in GSAP/scroll handlers.

## 2. Technical SEO & Metadata
- Verify `app/layout.tsx` and route pages export complete `metadata` (`title`, `description`, `openGraph`, `twitter`, `metadataBase` when canonical URLs exist).
- Check single `<h1>` per page, semantic landmarks, descriptive `alt` text on images, and crawlable links (`<Link href>` vs JS-only `onClick` div navigation).
- Check `robots.txt` / `sitemap.ts` when public multi-route indexing is needed.

## 3. Audit Execution
1. Run `npm run build` and inspect Next.js route bundle sizes (First Load JS) in build output.
2. Inspect media/asset loading strategies and dynamic imports in `components/`.
3. Output prioritized findings (**High / Medium / Low impact**) with exact file paths and concrete optimizations.
