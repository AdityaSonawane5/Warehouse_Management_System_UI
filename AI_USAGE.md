# AI Usage & Verification Summary

## Tools Used

- **Antigravity AI coding assistant**: Used interactively for architecture planning, implementing the Django REST Framework API (`wms-api`) and React + TypeScript + Mantine frontend (`wms-ui`), authoring backend unit/integration tests and Playwright Chromium E2E tests, and drafting documentation.

## Tasks Supported

1. **Backend (`wms-api`)**: Django models (`User`, `WarehouseLocation`, `Pallet`, `Shuttle`, `DailyOccupancySnapshot`, `MovementEvent`), `VersionedJWTAuthentication`, role permissions, transactional Load/Unload services, idempotent `seed_demo` management command, and `warehouse/tests.py`.
2. **Frontend (`wms-ui`)**: Vite + TypeScript setup, Mantine responsive layout and 5×5 warehouse grid, Load/Unload modals, 3-second polling sync, Recharts 7-day occupancy chart, Shuttle Status page, and Admin User Administration page.
3. **Testing & Documentation**: Playwright E2E test suite (`tests/warehouse.spec.ts`), `evaluation.json` setup config, `README.md`, and `DESIGN.md`.

## Verification & Concrete Corrections

All generated code was reviewed and executed locally against real SQLite databases and live local servers:

1. **TypeScript & Production Bundle Check (`npm run build`)**:
   - Initial `tsc -b` build caught missing `src/vite-env.d.ts` (`ImportMeta.env` typing) and missing `@types/node` for `vite.config.ts` / `playwright.config.ts`. Added both and verified `tsc -b && vite build` exited `0`.
2. **Backend API & Seeding Tests (`python manage.py test warehouse --verbosity=2`)**:
   - Verified 8/8 tests passing, including RBAC enforcement (`401`/`403`), `A1` transfer restrictions, `409 Conflict` duplicate slot/pallet handling, JWT `token_version` revocation on password reset, and `seed_demo` idempotency with non-demo data preservation.
3. **Playwright E2E Tests (`npm test` in `wms-ui`)**:
   - First live run exposed a real accessibility bug: Mantine `<NavLink>` components without `component={Link}` rendered as buttons rather than semantic `<a href>` links (`role="link"`). Updated `src/components/Layout.tsx` to render `<NavLink component={Link} to={item.path} ... />`, rebuilt, and re-ran the full Playwright suite.
   - Verified **4/4 Playwright tests passing** in Chromium against live `runserver --noreload` + `vite` servers using `EVAL_*` environment variables and a fresh `SQLITE_PATH` database (including `< 5s` cross-session sync between Technician and Auditor contexts and `375×812` mobile viewport overflow check).

## Remaining Uncertainty / Open Items

- Hosted deployment URLs (e.g., Render + PostgreSQL for API and Vercel/Netlify for UI) and public GitHub repository URLs must be provisioned and verified live after pushing these repositories.
