# Event Management Portal — Node.js Backend Assignment

Full-stack Event Management Portal built for the **Babaji Shivram Clearing & Carriers Pvt Ltd** Node.js Backend Developer assignment.

## Key Features Implemented

### API Tasks
1. **Login API (`POST /api/auth/login`)**: Username & password authentication with JWT, `bcryptjs` password hashing, and **Login Rate Limiter** (`express-rate-limit`). Also includes `POST /api/auth/register`, `POST /api/auth/logout`, `GET /api/auth/me`, and `PATCH /api/auth/timezone`.
2. **Create Event API (`POST /api/events`)**: Add events with title, description, category, publish date & time (timezone-aware, stored in UTC), and **multiple photo uploads** (`multer`, up to 10 images, 5 MB each). Future-scheduled events do **not** appear in the public event list until their publish time passes.
3. **Delete Event API (`DELETE /api/events/:id`)**: Soft-deletes events (owners & admins). Admins can also permanently delete via `?permanent=true` or the admin endpoint.
4. **Timezone-Aware Events List API (`GET /api/events`)**: Returns only published events (`publishAt <= now` and not deleted) formatted accurately in the user's IANA timezone (`?timezone=`, `x-timezone` header, or user profile timezone).

### Admin / Backend Tasks
1. **Admin Events Console (`/admin/events` & `GET /api/admin/events`)**:
   - View all events with full **creator/user info** and **uploaded media thumbnails**.
   - Filter by **Published**, **Not Published / Waiting Time**, **All Active**, or **Trash (Temp Deleted)**.
   - Search and filter by nested categories.
2. **Temporary & Permanent Deletion with Confirmation**:
   - Admin can choose **Temporary Delete (Soft Delete to Trash)**, **Restore**, or **Permanent Delete** (removes DB record + uploaded files) via confirmation dialog.
3. **Nested Categories Management (`/admin/categories` & `/api/admin/categories`)**:
   - Dedicated Admin page with a collapsible **tree view**.
   - Add root categories or nest subcategories inside any existing category (unlimited depth).
   - Circular parent-child assignment prevention & safe delete validation.

### Real-Time Single Login (Safari ↔ Chrome Scenario)
- Each login generates a unique UUID `sessionId`, saves it to `User.activeSessionId` in the database, and embeds it in the JWT.
- When **User A** logs in from a second browser (e.g., Chrome while logged in on Safari):
  1. The server emits a real-time **Socket.IO** `session:revoked` event to the previous browser's room (`session:<oldSessionId>`).
  2. The first browser immediately clears its session, disconnects, and displays: *"You have logged in from another browser or device, so you have been logged out from here."*
  3. As a fallback (if WebSocket is offline), every protected HTTP API checks `user.activeSessionId === jwt.sessionId` and returns `401 SESSION_REVOKED`.

### Bonus / Code Quality
- **ORM**: Prisma ORM with SQLite (`backend/prisma/dev.db`) — zero external DB setup required to run! Easily switchable to MySQL/PostgreSQL in `backend/prisma/schema.prisma`.
- **SQL Dump Included**: `database/event_portal_dump.sql` (generated via `npm run db:export --prefix backend`).
- **Validation**: Zod schema validation on all auth, event, category, and timezone inputs.
- **ESLint**: Configured for both `backend/` and `frontend/`.
- **API Collection**: Import `POSTMAN_COLLECTION.json` into Postman to execute every API directly.

---

## Tech Stack
- **Backend**: Node.js (v18+), Express, Prisma ORM, SQLite, Socket.IO, JWT, bcryptjs, Multer, Zod, express-rate-limit, ESLint
- **Frontend**: React 18, Vite, Tailwind CSS, React Router, Axios, Socket.IO Client, Lucide Icons, ESLint

---

## Demo Accounts

| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin** | `admin` | `Admin@123` |
| **User A** | `usera` | `User@123` |
| **User B** | `userb` | `User@123` |

---

## How to Run Locally

### 1. Install Dependencies
```bash
npm run install:all
```

### 2. Setup Database & Seed Demo Data
*(A pre-seeded `backend/prisma/dev.db` is already included, or re-run to reset/sync.)*
```bash
npm run db:setup
```

### 3. Run in Development Mode (2 Terminals)

**Terminal 1 — Backend API + Socket.IO (Port 5000):**
```bash
npm run dev:backend
```

**Terminal 2 — React Frontend (Port 5173):**
```bash
npm run dev:frontend
```

Open **http://localhost:5173** in your browser.

### Optional: Single-Server Production Mode
Build the frontend and let the Node.js server serve both the API and React UI on **http://localhost:5000**:
```bash
npm run build:frontend
npm start
```

---

## Testing the Real-Time Single Login Scenario
1. Open **Browser 1** (e.g., Chrome) → log in as `usera` / `User@123`. Notice the green **Live** badge in the top navbar.
2. Open **Browser 2** (e.g., Safari, Firefox, or an Incognito window) → log in as `usera` / `User@123`.
3. Immediately observe **Browser 1**: it logs out in real time and shows the amber warning banner explaining that the account logged in from another browser.

---

## API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register a new user |
| `POST` | `/api/auth/login` | Public (Rate-limited) | Login, enforce single session, emit Socket.IO revoke |
| `POST` | `/api/auth/logout` | Bearer | Clear active session |
| `GET` | `/api/auth/me` | Bearer | Current user profile |
| `PATCH` | `/api/auth/timezone` | Bearer | Update preferred IANA timezone |
| `GET` | `/api/categories` | Public | Nested category tree & flat list |
| `GET` | `/api/events` | Bearer | Published events formatted in user's timezone (`?timezone=&categoryId=&search=&mine=true`) |
| `GET` | `/api/events/:id` | Bearer | Single event details |
| `POST` | `/api/events` | Bearer (`multipart/form-data`) | Create event with `photos` (multiple) & `publishAt` |
| `DELETE` | `/api/events/:id` | Bearer | Soft delete (or `?permanent=true` for Admin) |
| `GET` | `/api/admin/stats` | Admin | Dashboard summary counts |
| `GET` | `/api/admin/events` | Admin | Filter: `?status=all\|published\|unpublished\|deleted` |
| `DELETE` | `/api/admin/events/:id` | Admin | `?type=temporary\|permanent` |
| `PATCH` | `/api/admin/events/:id/restore` | Admin | Restore soft-deleted event |
| `GET` | `/api/admin/categories` | Admin | Full nested category tree with counts |
| `POST` | `/api/admin/categories` | Admin | Create root or nested category (`parentId`) |
| `PUT` | `/api/admin/categories/:id` | Admin | Update category / move parent |
| `DELETE` | `/api/admin/categories/:id` | Admin | Delete category (if no events linked) |

---

## Useful Scripts
- `npm run lint` — Run ESLint on both backend and frontend
- `npm run db:export --prefix backend` — Export current database to `database/event_portal_dump.sql`
- `npm run prisma:studio --prefix backend` — Inspect database visually with Prisma Studio
