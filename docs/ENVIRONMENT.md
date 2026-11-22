# Environment Configuration — Alovia

**Version:** 1.0 · **Date:** 2026-11-16
Each part has its own `.env.example` (committed, empty values) and `.env` (never committed). **When a value is needed, the agent stops and asks the owner** (see `CLAUDE.md` "Action needed").

## 1. Backend — `backend/.env` (all private)

| Variable | Purpose | Phase |
|---|---|---|
| `APP_ENV` | `development` / `test` / `production` | 1 |
| `DATABASE_URL` | Supabase Postgres connection string (owner provides; pooled vs direct checked at deploy) | 1 |
| `TEST_DATABASE_URL` | Connection string of the separate, empty `alovia-test` Supabase project, used only by the migration tests (never the main project) | 1 |
| `SUPABASE_URL` | Project URL | 1 |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side key (Storage, admin invites) | 1 |
| `SUPABASE_JWT_ISSUER` / `SUPABASE_JWKS_URL` | Token verification (the project uses JWT signing keys, so no JWT secret is needed) | 1 |
| `CORS_ORIGINS` | Comma-separated frontend origins | 1 |
| `STORAGE_BUCKET` | Private bucket name (`medical-records`); records routes answer 503 when it, `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is missing (the key is read as a hidden secret and never logged) | 5 |
| `DOCTOR_APP_URL` | Where the admin's doctor-invite email leads (`<url>/set-password`, DEC-101); default `http://localhost:5174`; must be listed in Supabase → Authentication → URL Configuration → Redirect URLs | 5 |
| `PATIENT_APP_URL` | Start of the invite links doctors send (Dashboard §8.2); default `http://localhost:5173`; the deployed patient app URL in Phase 9 | 5 |
| `LLM_PROVIDER`, `LLM_MODEL`, `LLM_API_KEY` | AI drafts / RAG | 6–7 |
| `EMBEDDING_PROVIDER`, `EMBEDDING_MODEL`, `EMBEDDING_API_KEY` | RAG | 7 |
| `LOG_LEVEL` | `INFO` default | 1 |

## 2. Frontends — `frontend/apps/<app>/.env` (public values only)

| Variable | Purpose |
|---|---|
| `VITE_API_BASE_URL` | Backend URL (`http://localhost:8000/api/v1` in development) |
| `VITE_SUPABASE_URL` | Project URL (for sign-in) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public (anon/publishable) key — safe in the browser |
| `VITE_APP_ENV` | `development` / `production` |

Anything starting with `VITE_` ends up in the browser. **Never put a private value in a `VITE_` variable.**

## 3. Feature settings (not secrets)
Module settings live in YAML (`backend/rules/*/config.yaml`, `backend/content/`), as defined in each spec — not in `.env`.

## 3a. Creating an admin (owner only, DEC-055)
1. Supabase dashboard → Authentication → Users → Add user → Create new user (tick "Auto confirm"); copy the user's UID.
2. From `backend/` with the venv active and `backend/.env` filled: `python scripts/make_admin.py --user-id <UID> --email <their email>`.
3. The person signs in to the doctor app and accepts the consent once (DEC-046).
The script refuses to change an account that already has another role, and does nothing for an existing admin.

## 3b. A doctor login for manual testing (owner only, DEC-104)
1. Supabase dashboard → Authentication → Users → Add user → Create new user (tick "Auto confirm"); copy the UID.
2. From `backend/`: `python scripts/make_doctor.py --user-id <UID> --email <their email> --name "Test Doctor" [--assign-seed-patients]`.
3. Sign in to the doctor app and accept the consent once. In normal use, doctors are invited from the Admin page instead (DEC-101).
The script refuses to change an account that already has another role, and does nothing the second time.

## 3c. Testing on a phone over Wi-Fi (development only, 2026-11-22)
The phone and the PC must be on the same Wi-Fi. Each device has its own address; the phone always opens the **PC's** address.
1. Find the PC's address: `ipconfig` → Wi-Fi adapter → **IPv4 Address** (example below: `192.168.0.107`).
2. Point both frontends at the backend on the PC (a phone's "localhost" is the phone itself). In `frontend/apps/patient-web/.env` and `frontend/apps/doctor-web/.env`: `VITE_API_BASE_URL=http://192.168.0.107:8000/api/v1`.
3. Let the backend accept the phone's requests. In `backend/.env`: `CORS_ORIGINS=http://localhost:5173,http://localhost:5174,http://192.168.0.107:5173,http://192.168.0.107:5174`.
4. Windows: the Wi-Fi network must be **Private** (Settings → Network & internet → Wi-Fi → your network). Allow the three dev ports once, in an **administrator** PowerShell:
   `New-NetFirewallRule -DisplayName "Alovia dev servers" -Direction Inbound -Protocol TCP -LocalPort 5173,5174,8000 -Action Allow -Profile Private`
   (remove later with `Remove-NetFirewallRule -DisplayName "Alovia dev servers"`).
5. Start the servers so other devices can reach them, each in its own terminal (restart them after any `.env` change):
   - backend, from `backend/` after `.venv\Scripts\activate`: `uvicorn app.main:create_app --factory --reload --host 0.0.0.0`
   - patient app, from `frontend/`: `npm run dev -w patient-web -- --host`
   - doctor app, from `frontend/`: `npm run dev -w doctor-web -- --host`

   Use these exact frontend commands. `npm run dev:patient -- --host` does **not** work: npm keeps `--host` for itself, so Vite stays on this PC only.
6. Each frontend prints `Network: http://192.168.0.107:5173/` (and `:5174`). Open those addresses on the phone.

Troubleshooting: "took too long to respond" on the phone means the connection never reached the PC. Check that `Get-NetTCPConnection -State Listen | Where-Object LocalPort -in 5173,5174,8000` shows `0.0.0.0` (`::1` or `127.0.0.1` means this PC only), that the firewall rule exists, and that the PC's address has not changed (update the three `.env` lines if it has). "Install app" is not offered on the phone: browsers allow it only over HTTPS or on localhost. Stop these servers before running the E2E tests, or Playwright reuses them (ERR-062).

## 4. Rules
- Never commit real secrets; `.env` is in `.gitignore` from the first commit.
- Keep development, test and production values separate.
- Document every new variable here **before** using it.
- Production values are set in the Render and Vercel dashboards by the owner.
