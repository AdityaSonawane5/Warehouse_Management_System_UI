# GridFlow WMS — Warehouse Management System (UI)

Full-stack 5×5 Shuttle Warehouse Management System built with React, TypeScript, Mantine, Recharts, and a Django REST Framework API.

## Repositories & Hosted Links

- **UI Repository**: https://github.com/AdityaSonawane5/Warehouse_Management_System_UI
- **API Repository & Setup README**: https://github.com/AdityaSonawane5/Warehouse_Management_System (see [API Setup README](https://github.com/AdityaSonawane5/Warehouse_Management_System/blob/e9ff3a79f13fead13741fb14157915fef9028806/README.md))
- **Hosted UI URL**: https://warehouse-management-system-ui.vercel.app
- **Hosted Browser Login URL**: https://warehouse-management-system-ui.vercel.app/login
- **Hosted API URL**: https://warehouse-management-system-1-4x1w.onrender.com

> See [DESIGN.md](./DESIGN.md) for architecture, engineering decisions, permissions, and historical chart semantics, and [AI_USAGE.md](./AI_USAGE.md) for AI tooling and verification details.

## Supported Runtimes

- **Node.js**: `>= 18.0.0` (verified on Node `v26.13.1`, npm `10.8.1`)
- **Python (API)**: `>= 3.11` (verified on Python `3.11.2`)
- **Browser (E2E)**: Chromium via Playwright

## Demo Accounts

Seeded demo usernames (passwords are supplied via `EVAL_*` environment variables locally and configured separately in the hosted environment; never stored in source control):

| Role | Username | Local Seed Env Variables |
|---|---|---|
| Admin | `demo_admin` | `EVAL_ADMIN_USERNAME`, `EVAL_ADMIN_PASSWORD` |
| Auditor | `demo_auditor` | `EVAL_AUDITOR_USERNAME`, `EVAL_AUDITOR_PASSWORD` |
| Technician | `demo_technician` | `EVAL_TECHNICIAN_USERNAME`, `EVAL_TECHNICIAN_PASSWORD` |

## Local Setup & Execution

### 1. API Setup (in the API repository root)

```bash
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt

# Set required demo credentials in shell or .env (use disposable local passwords)
export EVAL_ADMIN_USERNAME=demo_admin
export EVAL_ADMIN_PASSWORD="<disposable-local-password>"
export EVAL_AUDITOR_USERNAME=demo_auditor
export EVAL_AUDITOR_PASSWORD="<disposable-local-password>"
export EVAL_TECHNICIAN_USERNAME=demo_technician
export EVAL_TECHNICIAN_PASSWORD="<disposable-local-password>"

python manage.py migrate --noinput
python manage.py seed_demo
python manage.py runserver 127.0.0.1:8000 --noreload
```

### 2. UI Setup (in this UI repository root)

```bash
npm install
# Optional: npx playwright install chromium
HOST=127.0.0.1 PORT=5173 VITE_API_BASE_URL=http://127.0.0.1:8000 npm start
```

Open `http://127.0.0.1:5173/login` in your browser.

## Environment Variables

| Variable | Purpose | Default |
|---|---|---|
| `VITE_API_BASE_URL` / `API_BASE_URL` / `REACT_APP_API_BASE_URL` | Backend API base URL injected into Vite | `http://127.0.0.1:8000` |
| `HOST` | Dev server bind host | `127.0.0.1` |
| `PORT` | Dev server port | `5173` |
| `UI_BASE_URL` / `BASE_URL` | Playwright target UI URL | `http://127.0.0.1:5173` |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | Full Playwright JSON report path | `test-results/results.json` |
| `EVAL_*_USERNAME`, `EVAL_*_PASSWORD` | Demo credentials used by Playwright E2E suite | required during test run |

## Test Commands & Recorded Results

### Playwright End-to-End Suite (UI + Live API)

With both the API (`127.0.0.1:8123` / `8000`) and UI (`127.0.0.1:4173` / `5173`) running and `EVAL_*` variables set:

```bash
npm test
```

**Recorded Result** (latest local verification run against fresh SQLite DB, `HOST=127.0.0.1`, `PORT=4173`, `API_BASE_URL=http://127.0.0.1:8123`):
- **4 passed, 0 failed, 0 skipped** (`37.1s` in Chromium):
  1. 5×5 floor map rendering, `A1` transfer distinction, occupied pallet detail inspection, and DB-backed shuttle status (`4.8s`)
  2. Technician Load & Unload workflows, `< 5s` cross-session polling sync to an active Auditor session, and duplicate pallet number validation (`13.3s`)
  3. Backend/UI role-based access enforcement (`auditor` vs `technician`) and Auditor Dashboard 7-day occupancy chart rendering (`5.8s`)
  4. Admin user lifecycle (create, password reset, login with updated credentials, remove user access) and mobile viewport (`375×812`) layout overflow check (`9.8s`)

### Backend API Suite (in API repository)

```bash
python manage.py test warehouse --verbosity=2
```

**Recorded Result**: **8 passed, 0 failed** (`19.5s`).

## Known Limitations

- Cross-session synchronization uses 3-second active-tab polling (`POLL_INTERVAL_MS = 3000`) rather than WebSockets; background browser tabs pause polling until refocused.
- Hosted free-tier infrastructure (e.g., Render + Neon/Supabase) may incur a 20–50 second cold start on the first API request after inactivity.
- Shuttle telemetry (`identifier`, `status`, `battery_percent`) is read from PostgreSQL/SQLite without hardware bus integration or automatic battery drain simulation.
