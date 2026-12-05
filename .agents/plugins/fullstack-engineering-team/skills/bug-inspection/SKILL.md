---
name: bug-inspection
description: >-
  Use when investigating any bug, runtime exception, React hydration mismatch,
  Next.js build failure, Three.js/WebGL issue, GSAP animation glitch, CSS layout
  defect, or API error. Enforces evidence-first root-cause debugging.
---

# Systematic Bug Inspection Protocol

Do not guess or patch symptoms blindly. Follow this 6-step root-cause workflow.

## Step 1: Capture Exact Reproduction & Evidence
- Record the exact error message, stack trace, HTTP status, browser console warning, or visual misbehavior.
- Identify triggers: route, viewport width, user interaction sequence, data payload, dev vs `next build` / `next start`.

## Step 2: Isolate the Failing Layer
Narrow the fault systematically:
1. **Build / Type Layer**: Run `npx tsc --noEmit` and `npm run build` to rule out stale `.next` artifacts or type mismatches.
2. **SSR / Hydration Boundary**: Look for non-deterministic values (`Date.now()`, `Math.random()`), `window`/`document`/`localStorage` read during initial render, or invalid HTML nesting (`<p>` inside `<p>`, `<a>` inside `<a>`).
3. **Client State & Effects**: Inspect stale closures, missing `useEffect` dependencies, race conditions on async fetches (`AbortController` missing), or double-invocation under React Strict Mode.
4. **WebGL / Three.js / Motion**: Check missing `gsap.context()` cleanup, `ScrollTrigger` stale measurements on resize/dynamic content, WebGL context loss, or un-disposed geometries.
5. **Backend / API / Cache**: Check unawaited `params`/`searchParams` in Next.js 15, missing Zod validation, stale Next.js fetch cache, or unhandled promise rejections.
6. **CSS / Layout**: Check overflow clipping breaking `position: sticky`, z-index stacking contexts (`transform`/`opacity`/`filter` creating new contexts), or flex/grid `min-width: 0` issues.

## Step 3: Form & Verify a Falsifiable Hypothesis
- Read the exact file and line range where the fault occurs.
- Trace data flow upstream to find *why* the bad state arose—not just where it crashed.

## Step 4: Apply a Minimal, Root-Cause Fix
- Fix the underlying cause without breaking adjacent invariants.
- Never suppress errors with empty `catch {}`, `@ts-ignore`, or `any`.

## Step 5: Verify Fix & Check Regressions
- Re-run the reproduction case and confirm the symptom disappears.
- Run `npx tsc --noEmit` and `npm run build` (plus browser verification if UI/runtime).

## Step 6: Report Format
Summarize concisely:
- **Symptom**: Observed failure
- **Root Cause**: Exact file/line and mechanism
- **Fix**: What changed and why
- **Verification**: Commands/checks run after final edit and observed results
