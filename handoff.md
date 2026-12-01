# Handoff — Alovia

Read this right after `CLAUDE.md` at the start of every session; replace it at the end of every session (`CLAUDE.md` §1a). Last written: 2026-12-01.

## Goal
Build Alovia, a pregnancy research prototype: patient app + doctor app + FastAPI backend, phase by phase (`docs/ROADMAP.md`). Phases 0-5 and the frontend redesign are done; the owner is manually testing with fresh seed accounts before Phase 6 (AI drafts).

## Where things stand
- `main` holds everything, pushed to GitHub: Phases 0-5 (release 0.5.0) and redesign steps 0-9 (DEC-105..118) (verified).
- Git history was rewritten on 2026-12-01: 0 `Co-Authored-By` lines on any branch, local or GitHub; all 26 branches have the same files as before; only author Abdul Raheem (verified). GitHub's contributor list could not be checked (`gh` is not signed in); GitHub rebuilds it within about a day (assumed).
- Teammates' clones still hold the old commit hashes; they must re-clone or `git fetch` + `git reset --hard origin/main` before pushing (assumed: not done yet).
- Main Supabase project has fresh seed data: Admin, Dr Mary, Test Patient 1-5 (weeks 10 / 22 / 33, patient 4 joined without data, patient 5 after birth); all 7 sign in (verified 2026-11-22).
- Phone testing over Wi-Fi works (verified by the owner, 2026-11-22). One 401 on `/me` after a phone session expires is expected; the backend token check passed (verified).
- Owner's manual testing with the seeded accounts: in progress (assumed).
- Phase 6 not started; owner wants a free LLM (verified, memory).

## Files involved
- `CLAUDE.md`: rules; §1a = this file's start/close routine; rule 13 = no co-author lines.
- `docs/tracking/CONTEXT.md`, `PROGRESS.md`, `HISTORY.md`, `ERROR_LOG.md`: full record (Lessons at the top of ERROR_LOG).
- `docs/FRONTEND_REDESIGN.md`, `docs/DESIGN_SYSTEM.md`, `docs/DECISIONS.md`: redesign brief, tokens, decisions.
- `backend/scripts/seed_dev.py` + `docs/review/reset_seed_data.sql`: reseed (passwords only in `backend/.env`, `SEED_PASSWORD_*`).
- `docs/ENVIRONMENT.md` §3c: phone testing over Wi-Fi.
- `scripts/check_all.sh`, `frontend/playwright.config.ts`: all checks; E2E projects and limits.

## What changed (session ending 2026-12-01)
- `CLAUDE.md`: reads `handoff.md` second; new §1a (session start/close); rule 13 (never add AI co-author or attribution).
- `handoff.md`: new.
- `docs/ENVIRONMENT.md` §3c and ERR-082 merged into `main` (from `docs/phone-testing`).
- Git: every commit on every branch rewritten with `git filter-branch --msg-filter` to drop `Co-Authored-By: Claude …` lines (file contents unchanged), then `main` + 21 branches force-pushed with `--force-with-lease`. All commit hashes changed (`main` was `d6a389e` after the push). A bundle of the old history is outside the repo, in the agent's temp scratchpad (`alovia-before-rewrite.bundle`, never pushed; may be deleted).
- Memory: `no-ai-coauthor` and `handoff-md-sessions` added.

## What failed and why
- FAILED: do not retry. `npm run dev:patient -- --host`: npm keeps `--host`, Vite stays on `::1`. Use `npm run dev -w patient-web -- --host` (and `-w doctor-web`).
- FAILED: do not retry. Writing Windows paths through a shell or Python snippet: the shell tool collapses `\\`, so `\a` became a bell character (ERR-082). Use the Edit/Write tools.
- FAILED: do not retry. Running E2E while the owner's dev servers use 5173/5174: Playwright reuses them with the real `.env` (ERR-062). Check the ports are free first.
- FAILED: do not retry. Hand-written check loops with `set -e` in a `{ }` group: they did not stop on failure and hid a format error (ERR-067). Use `bash scripts/check_all.sh`.
- FAILED: do not retry. Invoking `/learn-taste` from the agent: the skill has `disable-model-invocation`; only the owner can type it.

## Next step
When the owner reports the manual testing is done (and any bugs are fixed): research free LLM options for Phase 6 (and Phase 7 RAG), with limits and data policy, then post the Phase 6 plan for approval (assumed: not started).

## Decisions
- Never add Claude/AI as co-author; commit only in the owner's name, with his approval (`CLAUDE.md` rule 13).
- Free LLM for Phases 6/7; only synthetic data reaches an LLM until privacy is settled.
- Seed passwords stay in `backend/.env`, never in git or chat.
- Month illustrations: licence or replace before any public release (DEC-108).
- Open owner items: `docs/illustration_review.md`; doctor sign-off of 189 rule-review rows; doctor-approved texts; legal placeholders.

## Check command
`bash scripts/check_all.sh` (from the repo root; ports 5173/5174 must be free; about 15 minutes).
Pass = last line `All checks passed.` (backend 561 tests; frontend 91 unit tests, build, 234 E2E passed with 42 skipped by design).
