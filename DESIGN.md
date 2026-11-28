# Engineering Design — GridFlow WMS

## 1. Interpretation of the Brief

The application models a compact 5×5 automated shuttle warehouse:
- **Grid layout**: Columns `A`–`E` (left to right) and rows `1`–`5` (top to bottom), forming 25 addressable cells (`A1`..`E5`).
- **Transfer point (`A1`)**: Transient I/O gate where incoming pallets are palletized before immediate shuttle transfer to a storage slot, and where unloaded pallets return and leave warehouse stock without a separate tray-clear step. `A1` never holds stored inventory.
- **Storage locations (`24` slots)**: Every cell other than `A1` holds at most one pallet.
- **Synchronous operational model**: Because physical hardware integration and movement animation are out of scope, Load and Unload complete atomically in a single database transaction and update the floor state immediately.

## 2. Architecture & Data Relationships

- **Frontend (`wms-ui`)**: React 18 + TypeScript + Vite, Mantine v7 component library, Lucide icons, and Recharts for the 7-day capacity bar chart. Communicates with the REST API over HTTPS/JSON using JWT Bearer tokens.
- **Backend (`wms-api`)**: Django 5 + Django REST Framework + `djangorestframework-simplejwt`. Uses SQLite (`SQLITE_PATH`) for local evaluation and PostgreSQL (`DATABASE_URL`) for hosted deployment.

### Core Models (`warehouse/models.py`)

1. **`User`** (`AbstractUser` extension):
   - `role`: `admin` | `auditor` | `technician`
   - `token_version`: integer incremented on password reset, role change, or deactivation to immediately invalidate existing JWT tokens
   - `is_demo`: boolean flag used by `seed_demo` to keep seeded demo updates isolated from user-created accounts
2. **`WarehouseLocation`**:
   - Primary key `code` (`"A1"`..`"E5"`), `col`, `row`, `location_type` (`"transfer"` for `A1`, `"storage"` for the remaining 24)
3. **`Pallet`** (active in-stock inventory):
   - `pallet_number` (`unique=True`), `barcode`, `item_name`, `quantity` (`>= 1`), `location` (`OneToOneField(WarehouseLocation, on_delete=models.PROTECT)`), `loaded_at`, `loaded_by`, `loaded_by_username`
   - Using a `OneToOneField` on `location` enforces the single-pallet-per-slot invariant at the database schema level.
4. **`Shuttle`**:
   - `identifier` (`SHUTTLE-01`), `status` (`IDLE`), `battery_percent` (`87`), `current_location` (`A1`), `updated_at`
5. **`DailyOccupancySnapshot`**:
   - `date` (`unique=True`), `occupied_count`, `free_count`, `total_capacity` (`24`), `is_synthetic`
6. **`MovementEvent`**:
   - Immutable audit log (`LOAD` / `UNLOAD`), preserving `pallet_number`, `barcode`, `item_name`, `quantity`, `location_code`, `performed_by_username`, and `created_at` even if a user account is later deleted.

## 3. Workflows & Role-Based Permissions

Permissions are enforced in both DRF permission classes (`warehouse/permissions.py`) and React route/UI guards (`src/App.tsx`, `src/components/Layout.tsx`):

| Capability | Admin | Auditor | Technician |
|---|---|---|---|
| View 5×5 Warehouse Map & Pallet Details | Yes | Yes (Read-only) | Yes |
| View Shuttle Status | Yes | Yes | Yes |
| Load / Unload Pallets | Yes | No (`403`) | Yes |
| Auditor Dashboard & 7-Day History | Yes | Yes | No (`403`) |
| User Administration (Create, Role, Password, Remove) | Yes | No (`403`) | No (`403`) |

### Cross-Session Synchronization
- Active mutations (`Load` and `Unload`) return the refreshed floor payload immediately in the HTTP response.
- To satisfy the 5-second cross-session propagation requirement, `WarehouseMapPage` polls `GET /api/warehouse/floor/` every `3000ms` while `document.visibilityState === 'visible'` and triggers an immediate refresh when a tab regains focus.

## 4. Historical Chart Definition & Relationship to Current State

The Auditor Dashboard renders a 7-day stacked bar chart covering `[today - 6 days, ..., today]`:
- **Daily metric definition**: Each bar shows the end-of-day occupied slot count (`occupied_count`) and free slot count (`free_count`), strictly summing to the 24 storage slots (`occupied_count + free_count = 24`).
- **Sample history (`today - 6` through `today - 1`)**: `seed_demo` populates 6 reproducible baseline days (`[11, 13, 14, 12, 16, 15]` occupied) using `get_or_create` with `is_synthetic=True`.
- **Live today (`today`)**: Rather than storing a static disconnected number for today, `sync_today_snapshot()` updates today's `DailyOccupancySnapshot` (`is_synthetic=False`) from the live `Pallet` count on dashboard reads and after every `Load` or `Unload`. Consequently, today's bar on the 7-day chart always matches the live Occupied/Free KPI cards.

## 5. Key Assumptions, Validation & Failure Handling

- **Authentication across separate hosted origins**: Uses `Authorization: Bearer <jwt>` headers instead of cross-site cookies so hosted UI (`*.vercel.app` / `*.netlify.app`) and API (`*.onrender.com`) domains work reliably even when browsers restrict third-party cookies.
- **Immediate session revocation**: `VersionedJWTAuthentication` checks `user.is_active` and `token['tv'] == user.token_version` on every authenticated request. Resetting a password, changing a role, or disabling/deleting a user invalidates all previously issued tokens immediately without kicking out unrelated concurrent sessions for the same user.
- **Concurrency on Load/Unload**: `load_pallet()` and `unload_pallet()` run inside `transaction.atomic()` with `select_for_update()` on the target `WarehouseLocation` row. Concurrent loads into the same slot or duplicate active `pallet_number` submissions return HTTP `409 Conflict` with a clear message, and the UI refreshes the map automatically.
- **Active `pallet_number` uniqueness vs. `barcode`**: `pallet_number` is unique among currently stored pallets (and reusable once unloaded and removed from stock), whereas `barcode` is indexed but not unique so multiple pallets carrying the same SKU/product barcode can be stored simultaneously.
- **Admin self-lockout protection**: Admins cannot delete or deactivate their own account, demote their own role, or remove/disable the last active administrator (`400 Bad Request`).
- **Accessibility beyond color**: Each grid cell displays text badges (`TRANSFER`, `FREE`, `OCCUPIED`), distinct icons, border styles (dashed indigo for `A1`, solid green for free, solid red for occupied), and descriptive `aria-label` attributes.

## 6. Trade-offs & Deferred Work

- **Polling (3s) vs. WebSockets**: Polling every 3 seconds avoids adding ASGI/Channels/Redis infrastructure to a free-tier deployment while comfortably meeting the 5-second cross-session requirement. If sub-second push updates are needed later, Django Channels + WebSockets can replace the `setInterval` poller cleanly.
- **Immediate shuttle execution**: `Shuttle.current_location` remains at `A1` after immediate transfers instead of simulating multi-step travel states or battery drain.
- **Audit movement pagination**: Currently returns the latest 25 movement events; cursor/page pagination can be added if long-term history grows.
