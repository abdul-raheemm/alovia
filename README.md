# Alovia

**A pregnancy companion for women, with a dashboard for their doctors.**

> **Research prototype.** Academic capstone project (MJCET, AI & DS). Not for clinical use. It runs on test data only.

---

## What is Alovia?

Alovia is a web app that walks a pregnant woman through her pregnancy, week by week. She opens it on her phone and sees where she is in her pregnancy, what is typical at this stage, and when something needs her doctor's attention.

Her doctor uses a second app, a dashboard for clinics and hospitals. It shows the doctor what matters about their patients and gives explainable AI support.

## Why we are building it

Pregnancy care today is split in two:

- **Pregnancy apps for women** have week-by-week content and trackers, but no link to the woman's own doctor.
- **Clinical tools for doctors** are doctor-only and cut off from the woman's day-to-day experience. A doctor rarely sees how a patient felt between visits.
- **General AI chatbots** can give answers that are unverified or unsafe for medical questions.

Alovia connects the two sides in one system, so the woman and her doctor work from the same picture.

## Why the pregnancy journey comes first

Alovia is **woman-centric**. The pregnancy journey is the home of the product, and everything else supports it:

- The patient app opens on her journey: her week, a typical baby illustration and size, and what is typical now.
- She can log symptoms quickly and is told straight away if she should seek care, based on fixed, sourced rules.
- An urgent button is always on screen.

The doctor dashboard is an addition on top of that journey. It gives clinics and hospitals a view of their patients without taking the journey away from the woman. AI supports doctors but never replaces them: a doctor reviews and decides.

## What is in it

### Patient app (phone first, also works on a laptop)
- **Pregnancy journey home:** current week, trimester, due date and what is typical now.
- **Calendar and appointments.**
- **Symptom tracking** with safety prompts and an urgent button.
- **Genetic inheritance estimates** (rule-based), reviewed by a doctor.
- **Results and doctor notes** the doctor chooses to share.
- **Knowledge assistant** with cited answers (planned for a later phase).

### Doctor dashboard (for clinics and hospitals)
- Patient list with an inbox that puts urgent patients first.
- CTG and maternal vitals entry with explainable machine-learning risk predictions (XGBoost with SHAP explanations).
- Reviews of symptom histories and genetic assessments, records, notes and appointments.
- A small admin area: doctor accounts, doctor–patient assignments and an activity log. Admins never see clinical data.

### What Alovia does not do
- No diagnosis, treatment or dose advice.
- No combined risk score.
- No baby-sex prediction.

## How it is built

| Part | Technology |
|---|---|
| Patient app and doctor dashboard | React + TypeScript (two separate web apps) |
| Backend | FastAPI (Python 3.14) |
| Database, sign-in and file storage | Supabase (Postgres, Auth, Storage) |

The two apps use Supabase only for sign-in. All data goes through the backend.

## Repository layout

```
backend/          FastAPI service
frontend/         patient-web, doctor-web and shared packages
docs/             all documentation (start with docs/tracking/CONTEXT.md)
knowledge-base/   source library for the knowledge assistant
assets/           illustration and animation sources
CLAUDE.md         rules for the AI coding agent
```

Full structure: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) §7.

## Project status

Phases 0 to 5 are done: foundation, pregnancy journey, symptom tracking, genetic risk, and the doctor dashboard with admin. Both apps have since been redesigned. Next is Phase 6 (AI draft features).

Progress: [`docs/tracking/PROGRESS.md`](docs/tracking/PROGRESS.md). Plan: [`docs/ROADMAP.md`](docs/ROADMAP.md).

## Running it yourself

### What you need (Windows)
- Python **3.14** (`py -3.14`)
- Node.js LTS and npm
- Git
- A Supabase project. Its values go in `.env` files; see [`docs/ENVIRONMENT.md`](docs/ENVIRONMENT.md).

### 1. Start the backend

```powershell
cd backend
py -3.14 -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt -r requirements-dev.txt
copy .env.example .env      # then fill in the values (docs/ENVIRONMENT.md)
alembic upgrade head        # sets up the database tables
python scripts\seed_dev.py  # optional: test logins and connected test data (DATABASE.md §12)
uvicorn app.main:create_app --factory --reload
```

### 2. Start the two apps (in a new terminal)

```powershell
cd frontend
npm install
npx playwright install chromium   # once, for the end-to-end tests
copy apps\patient-web\.env.example apps\patient-web\.env   # then fill in (public values only)
copy apps\doctor-web\.env.example apps\doctor-web\.env
npm run dev:patient         # patient app: http://localhost:5173
npm run dev:doctor          # doctor dashboard: http://localhost:5174
```

### 3. Run the checks

```powershell
powershell -ExecutionPolicy Bypass -File scripts\check_all.ps1
```

On macOS or Linux: `bash scripts/check_all.sh`. Details are in [`docs/TESTING.md`](docs/TESTING.md) §7. After a backend API change, regenerate the frontend types with `cd frontend && npm run gen:api`.

## Working with Claude Code

Open the repository in Claude Code and paste the prompt from [`docs/START_PROMPT.md`](docs/START_PROMPT.md). The agent follows [`CLAUDE.md`](CLAUDE.md): it plans before coding, asks permission, and records its work in `docs/tracking/`.

## Licences and credits

Third-party fonts, icons, illustrations and content sources are listed in [`docs/legal/CREDITS.md`](docs/legal/CREDITS.md).

## Authors

<!-- One author per line. To add a name, replace "Author Name" below. -->

- **Author Name**
- **Syed Abdul Raheem**
- **Afifa Begum**
