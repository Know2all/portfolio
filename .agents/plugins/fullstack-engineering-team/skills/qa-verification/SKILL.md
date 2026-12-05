---
name: qa-verification
description: >-
  Use before declaring any feature, refactor, or bugfix complete. Executes static
  checks, production build verification, edge-case matrices, accessibility/responsive
  audits, and outputs an evidence-backed Pass/Fail sign-off report.
---

# QA & Release Verification Gate

Never mark engineering work complete based on assumptions. Execute this verification gate after your **final** edit.

## 1. Static & Build Gates
1. **TypeScript Typecheck**:
   - Run `npx tsc --noEmit` in the workspace root. Confirm exit code `0` with zero errors.
2. **Linting (if configured)**:
   - Check `package.json` scripts; run lint if present and verify clean output.
3. **Production Build**:
   - Run `npm run build` (`next build`). Confirm all routes compile, static/dynamic rendering succeeds, and no server/client boundary errors occur.

## 2. Functional & Edge-Case Matrix
Verify each changed flow against:
- **Happy Path**: Expected inputs produce expected UI/API output.
- **Empty / Missing Data**: Null, empty array, missing optional fields render cleanly without crashes.
- **Invalid / Boundary Input**: Oversized strings, invalid types, bad IDs return `400`/`404` or inline validation feedback.
- **Error / Offline Fallback**: Failed API calls, missing WebGL context, or blocked external media degrade gracefully.
- **Auth & Permissions** (if backend/routes touched): Unauthenticated (`401`) and unauthorized (`403`) cases blocked.

## 3. UI, Accessibility & Responsive Checks
- Check viewports: Mobile (`375x812`), Tablet (`768x1024`), Desktop (`1440x900`).
- Verify zero console errors, zero hydration warnings, keyboard tab order, visible focus outlines, and `prefers-reduced-motion` compatibility.
- When visual or interactive browser behavior changed, start the dev/prod server and delegate live inspection to the `browser` subagent.

## 4. Sign-Off Output Format
Report strictly observed evidence:
- **Checks Run**: Exact commands + exit codes/results.
- **Coverage & Scenarios Verified**: What was tested (and what was not tested / mocked).
- **Defects Found**: Severity, file/line, repro steps (or `None`).
- **Verdict**: `PASS` or `FAIL (blocked by ...)`.
