# Handoff — Alovia

Read this right after `CLAUDE.md` at the start of every session; replace it at the end of every session (`CLAUDE.md` §1a). Last written: 2026-12-07.

## Goal
Build Alovia, a pregnancy research prototype: patient app + doctor app + FastAPI backend, phase by phase (`docs/ROADMAP.md`). Phases 0-5, the frontend redesign, the doctor glass redesign and now the patient phone redesign (Impeccable + Emil skills) are done; the owner is manually testing before Phase 6 (AI drafts).

## Where things stand
- `main` = `38c2bbc`, pushed; 11 patient-redesign commits since `caf4e5e`, all in the owner's name (verified).
- Patient redesign done: Mehendi ring on the original lavender tokens (DEC-120), "Up next" card (DEC-121), one-handed urgent flow (DEC-122), henna draw-in (DEC-123), polish, mobile-native, break-ui and review-animations fixes (verified by tests and screenshots at 320/375/1280 px, light and dark).
- Last test runs this session: frontend 93 unit; phone-light + laptop-dark E2E 238 passed, 42 skipped; eslint and tsc clean (verified). The full `bash scripts/check_all.sh` (with backend) was not run this session (assumed still passing; no backend change).
- Mobile-native fixes (no tap flash, link press dim, status bar follows the in-app theme, overscroll in sheets) are not checked on a real phone (assumed).
- Patient snapshot baselines were refreshed with `--update-snapshots=all`; the old phone ones were stale but passed inside the 1% tolerance (verified).
- `.claude/` and `.vscode/` are untracked, not committed (verified).

## Files involved
- `frontend/apps/patient-web/src/components/journey/PregnancyRing.tsx` (ring, draw-in, month fade, motion-value marker glide), `JourneyBlocks.tsx` (`UpNextCard`), `components/PatientNav.tsx`, `main.tsx` (theme-color sync), `index.html`.
- `frontend/apps/patient-web/src/pages/`: `HomePage.tsx`, `UrgentPage.tsx`, `CalendarPage.tsx`, `SimplePages.tsx` (More rows), `DoctorNotesPage.tsx`, `ResultsPage.tsx`, `LogPage.tsx`; `components/symptoms/Advice.tsx`.
- `frontend/apps/patient-web/src/index.css` (henna keyframes); `frontend/packages/ui/src/styles/base.css` (native controls, tap/press, selection); `packages/ui/src/components/Sheet.tsx`, `Field.tsx`.
- `frontend/eslint.config.js` (colour-literal rule); `frontend/e2e/home-ring.spec.ts`, `shell.spec.ts`, `worst-case.spec.ts`, `snapshots.spec.ts-snapshots/patient-*`.
- `DESIGN.md` (learned rules), `CLAUDE.md` §1 step 7, `frontend/apps/patient-web/PRODUCT.md`, `.impeccable/surfaces/src-pages-homepage-tsx.md`, `docs/DECISIONS.md`, `docs/DESIGN_SYSTEM.md`, `docs/FRONTEND_REDESIGN.md`, `docs/tracking/*`.

## What changed (session ending 2026-12-07)
- Steps 1-11 of the patient redesign, one commit each: ring (`ede5749`), Up next (`b5f9473`), layout (`3844f69`), urgent flow (`46f4a0b`), Wk label (`becf4cb`), draw-in (`971bace`), polish (`550147d`), mobile-native (`9c32cbb`), break-ui (`fa7cab3`), review-animations (`cc487ae`), learn-taste (`38c2bbc`).
- Reverted during the session: the first Mehendi palette (orange/maroon), rejected by the owner; the original arc tokens were kept.
- New tests: status bar follows theme (`shell.spec.ts`), 320 px worst case (`worst-case.spec.ts`), marker glide back to today and no month fade on return (`home-ring.spec.ts`). ERR-088 logged.

## What failed and why
- FAILED: do not retry. `npm run dev:patient -- --host`: npm keeps `--host`, Vite stays on `::1`. Use `npm run dev -w patient-web -- --host` (and `-w doctor-web`).
- FAILED: do not retry. Writing Windows paths through a shell or Python snippet: the shell tool collapses `\\` (ERR-082). Use the Edit/Write tools.
- FAILED: do not retry. Running E2E or screenshots while the owner's dev server uses 5173/5174: Playwright reuses it with the real `.env` (ERR-062, ERR-084). Check the ports right before every run.
- FAILED: do not retry. Hand-written check loops with `set -e` in a `{ }` group (ERR-067). Use `bash scripts/check_all.sh`.
- FAILED: do not retry. Invoking `/learn-taste` from the agent: only the owner can type it.
- FAILED: do not retry. Changing the backend launch to `--host 0.0.0.0` from the agent: blocked by the permission check. The owner runs the backend himself for phone/LAN testing.
- FAILED: do not retry. `getByRole('radio', { name: 'Dark' }).check()` on the theme switch: the real radio is visually hidden and the test times out (ERR-088). Click the visible label text.
- FAILED: do not retry. Reading a ref during render to decide a class (`react-hooks/refs` lint error). Use `useState(() => …)` with a module-level value, as `PregnancyRing.tsx` does.

## Next step
Owner tests the patient app on a real phone (tap flash, link press, status bar colour when switching theme in More, sheet/Log scrolling) and answers the four open decisions in `docs/tracking/PROGRESS.md`.

## Decisions
- DEC-120 to DEC-123 (Mehendi ring, Up next card, one-handed urgent flow, henna draw-in).
- `DESIGN.md` › Color: redesigns and concepts use only `DESIGN_SYSTEM.md` §3 tokens, never a new palette; ESLint bans colour literals in app and package `.ts`/`.tsx`.
- Never add Claude/AI as co-author; commit only in the owner's name, with his approval (`CLAUDE.md` rule 13).
- Free LLM for Phases 6/7; only synthetic data reaches an LLM until privacy is settled.
- Open owner items: past appointments length (latest 5 + "Show all"?); drop ", 0 days"; keep the Home card rise; haptics per week instead of per day (§7.2); `docs/illustration_review.md`; doctor sign-off of 189 rule-review rows; doctor-approved texts; legal placeholders; delete `.claude/launch.json` or not.

## Check command
`bash scripts/check_all.sh` (from the repo root; ports 5173/5174 must be free; Supabase projects awake; about 15 minutes).
Pass = last line `All checks passed.` (backend 561 tests; frontend 93 unit tests, build, E2E all passed with only the by-design skips).
