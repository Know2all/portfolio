# Anwar Mydheen K. — 3D portfolio
Implements Stitch project 6574452524966436725 (design system + desktop/mobile screens).

    npm install && npm run dev

- Replace placeholders in `lib/data.ts` (`CONTACT`): email, GitHub, LinkedIn, resume.
- Videos stream from your GCS bucket (`VIDEOS` in `lib/data.ts`). Keep each under ~5 MB.
- 3D: `ConstellationScene.tsx` (stack orbit, desktop only) and `LabScene.tsx` (monolith + particle field). Both mount only while on screen.
