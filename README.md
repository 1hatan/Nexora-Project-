# NEXORA – Smart Business & Service Management Platform

**Tagline:** *Manage Smarter. Grow Further.*

A full-stack, dark-theme, database-driven SaaS administration platform for managing clients, services/projects, payments, automated renewal reminders, and business reports.

---

## Tech Stack

- **Frontend:** React 18, Vite, React Router DOM, Axios, Recharts, Lucide React, CSS3 (Poppins + Inter)
- **Backend:** Node.js, Express.js, JWT (HTTP-only cookies + Bearer fallback), bcryptjs, node-cron, Helmet, express-rate-limit
- **Database:** MySQL 8+ (`mysql2/promise`)

---

## Brand Palette

- Main background: `#0B1220`
- Sidebar: `#111B2E`
- Card background: `#17243A`
- Primary blue: `#2563EB`
- Electric cyan: `#38BDF8`
- Success green: `#22C55E`
- Warning amber: `#F59E0B`
- Error red: `#EF4444`
- Primary text: `#F8FAFC`
- Secondary text: `#94A3B8`

> **Logo:** A minimal, futuristic circular `N` monogram (`#2563EB` → `#38BDF8`) is placed at `src/assets/nexora-logo.svg` and `public/favicon.svg`. If you have your own PNG/SVG logo file, replace those two files and keep the same filenames.

---

## Folder Structure

```text
Nexora Project/
├── public/favicon.svg
├── src/
│   ├── assets/nexora-logo.svg
│   ├── components/         # Reusable UI system & modals
│   ├── context/            # AuthContext, ToastContext
│   ├── hooks/              # useDebounce
│   ├── layouts/            # PublicLayout, AdminLayout
│   ├── pages/
│   │   ├── public/         # LandingPage (no admin data exposed)
│   │   ├── auth/           # LoginPage (admin-only, no signup)
│   │   └── admin/          # Dashboard, Clients, Projects, Payments, Renewals, Reports, Notifications, Settings
│   ├── routes/AppRoutes.jsx
│   ├── services/api.js     # Centralized Axios API client
│   ├── styles/theme.css
│   └── utils/format.js
└── backend/
    ├── config/             # env.js, db.js
    ├── controllers/        # Business logic per module
    ├── database/           # schema.sql, seed.sql, seed.js
    ├── jobs/               # renewalScheduler.js (node-cron), runRenewalCheckOnce.js
    ├── middleware/         # auth.js, rateLimit.js, errorHandler.js
    ├── routes/             # Thin Express REST routers
    ├── services/           # renewalService.js, notificationService.js, activityService.js
    ├── utils/              # AppError.js, dates.js, response.js, validators.js
    ├── app.js
    └── server.js
```

---

## Quick Setup & Run

### 1. Install Dependencies

Frontend (root directory):
```bash
npm install
```

Backend:
```bash
cd backend
npm install
```

### 2. Configure MySQL & Environment

Edit `backend/.env` with your MySQL credentials and a strong random `JWT_SECRET`:
```env
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=nexora_db
JWT_SECRET=replace_with_at_least_32_random_characters
```

### 3. Create Schema & Seed Development Data

From `backend/`:
```bash
npm run seed
```
This applies `database/schema.sql`, creates the bcrypt-hashed admin account (`admin@nexora.io` / `ChangeMe@2026!` by default—change it right after login or in `.env`), inserts configurable service categories, and adds sample dev records if the database is empty.

You can also load the schema directly in MySQL:
```bash
mysql -u root -p < backend/database/schema.sql
```

### 4. Start Backend & Frontend

Terminal 1 (Backend API — port `5000`):
```bash
cd backend
npm run dev
```

Terminal 2 (React + Vite — port `5173`, proxies `/api` to `localhost:5000`):
```bash
npm run dev
```

Open `http://localhost:5173` for the public website, or `http://localhost:5173/login` for the admin console.

---

## Core API Endpoints

| Module | Endpoints |
|---|---|
| Auth | `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` |
| Dashboard | `GET /api/dashboard` |
| Clients | `GET /api/clients`, `POST /api/clients`, `GET /api/clients/:id`, `PUT /api/clients/:id`, `DELETE /api/clients/:id` (archives) |
| Service Categories | `GET /api/service-categories`, `POST /api/service-categories`, `PUT /api/service-categories/:id` |
| Projects | `GET /api/projects`, `POST /api/projects`, `GET /api/projects/:id`, `PUT /api/projects/:id`, `DELETE /api/projects/:id` (archives) |
| Payments | `GET /api/payments`, `POST /api/payments`, `GET /api/payments/:id`, `PUT /api/payments/:id` |
| Renewals | `GET /api/renewals`, `GET /api/renewals/upcoming`, `GET /api/renewals/expired`, `POST /api/projects/:id/renew`, `GET /api/projects/:id/renewal-history`, `POST /api/renewals/check-now` |
| Notifications | `GET /api/notifications`, `PATCH /api/notifications/:id/read`, `PATCH /api/notifications/read-all` |
| Reports | `GET /api/reports/revenue`, `GET /api/reports/services`, `GET /api/reports/renewals` |
| Settings | `PUT /api/settings/profile`, `PUT /api/settings/password`, `GET /api/settings/activity-logs` |

---

## Automated Renewal Scheduler (`node-cron`)

Runs daily (default `0 8 * * *` via `RENEWAL_CRON_SCHEDULE`) and also on server startup:
- **7 days before renewal:** `upcoming_7d` reminder
- **1 day before renewal:** `final_1d` reminder
- **On renewal date:** `due_today` reminder & status update
- **After renewal date:** marks service `expired` (never auto-extends!) & records history

Duplicate reminders for the same project + stage + target date are prevented by the MySQL `UNIQUE KEY uq_notif_dedupe`.

Manual trigger command:
```bash
cd backend
npm run check-renewals
```

---

## Security & Production Notes

- Admin passwords are hashed with `bcryptjs` (cost 12).
- All admin endpoints enforce JWT authentication via HTTP-only cookies (`COOKIE_SECURE=true` automatically in production).
- Login endpoint is rate-limited (10 attempts per 15 minutes).
- All SQL queries are parameterized with `mysql2`.
- Non-destructive archival protects financial and renewal history.
- Recommended daily MySQL backup command:
  ```bash
  mysqldump -u root -p --single-transaction nexora_db > backups/nexora_$(date +%F).sql
  ```
- Future Email & WhatsApp dispatch hooks are ready in `backend/services/notificationService.js`.
