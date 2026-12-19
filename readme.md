# GlycoTrack-AI

**Repository:** https://github.com/sshanmugave/Glycotrack-AI  
**Live Frontend (Vercel):** https://glycotrack-ai.vercel.app  
**Backend API (Render):** https://glycotrack-ai-backend.onrender.com  
**Evaluator Demo Access:** See [Evaluator Demo Login Instructions & Credentials](#evaluator-demo-login-instructions--credentials)

GlycoTrack-AI is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) diabetes self-management web application designed to help users organize, track, and visualize their daily health logs, medications, physical activities, doctor appointments, personal health notes, and educational trend summaries.

> **Important Disclaimer:** GlycoTrack-AI is an informational self-tracking and organization platform only. It is **not** a medical device and does not provide medical diagnoses, clinical thresholds, prescriptions, or treatment advice. Always consult a qualified healthcare professional for medical decisions.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Features](#3-features)
4. [Technology Stack](#4-technology-stack)
5. [System Architecture](#5-system-architecture)
6. [Project Folder Structure](#6-project-folder-structure)
7. [Database Schema Overview](#7-database-schema-overview)
8. [Installation Instructions](#8-installation-instructions)
9. [Environment Configuration](#9-environment-configuration)
10. [How to Run Frontend and Backend](#10-how-to-run-frontend-and-backend)
11. [API Endpoint Documentation](#11-api-endpoint-documentation)
12. [Testing Instructions](#12-testing-instructions)
13. [Screenshots](#13-screenshots)
14. [Known Limitations](#14-known-limitations)
15. [Future Improvements](#15-future-improvements)
16. [AI Development Disclosure & Code0 Status](#16-ai-development-disclosure--code0-status)
17. [Production Deployment Guide (Atlas, Render & Vercel)](#17-production-deployment-guide-atlas-render--vercel)

---

## 1. Project Overview

Living with diabetes involves monitoring multiple daily variables—blood glucose logs, meals, scheduled medications, physical exercise, doctor visits, and personal observations. GlycoTrack-AI unifies these workflows behind authenticated JWT accounts persisted in MongoDB Atlas (via Mongoose ODM) with responsive React dashboards, interactive Chart.js visualizations, downloadable PDF self-tracking summaries, and optional patient–doctor linking for telemedicine consultations.

---

## 2. Problem Statement

Many self-tracking tools store health records in disconnected spreadsheets or paper logs, making it hard to:
- View blood glucose readings alongside meals, activity, and medication check-offs on a shared timeline.
- Filter logs across custom date ranges or export clean summaries for clinic visits.
- Keep personal observations and upcoming appointments organized securely under authenticated user accounts.

GlycoTrack-AI addresses this by offering a structured, role-aware MERN platform with strict per-user data ownership and transparent educational summaries.

---

## 3. Features

- **Admin Provisioning & Role Protection**: Admin-exclusive creation, editing, and removal of Patient and Doctor accounts via `/admin` (`POST /api/admin/users`); public self-registration (`/api/auth/register`) is disabled (`403 Forbidden`), with bcrypt password hashing, JWT Bearer authentication, login/logout, session hydration, and role-guarded routes for Admin, Doctor, and Patient portals.
- **User Profile & Preferences**: View and update personal details (`name`, `phone`, `dateOfBirth`, `gender`, `diabetesType`, doctor `specialization`/`hospitalName`), personal glucose target range (`targetMin`–`targetMax`), language toggle (`en` / `ta`), and reminder preferences.
- **Blood Glucose Tracking**: Full CRUD (`POST`/`GET`/`PUT`/`DELETE`), date & time selection, optional context notes, date-range & reading-type filters, Chart.js trend & 7-day average charts, and target-range summary stats.
- **Meal Tracking**: Full CRUD with `mealType` (Breakfast, Lunch, Dinner, Snack), food description, carbohydrates, date/time, notes, optional image attachment, 7-day carb bar chart, and deterministic reference carb lookup.
- **Medication Management**: Full CRUD with `dosage`, `frequency`, `scheduledTime`, `date`, `notes`, one-click taken/undo check-off (`takenAt`), and completion percentage tracking.
- **Physical Activity Tracking**: Full CRUD with activity `type`, `duration`, date/time, optional `notes`, date-range filtering, and 7-day activity minutes chart.
- **Personal Health Notes (`/notes`)**: Full CRUD for user-owned notes categorized by `General`, `Symptoms`, `Diet`, `Activity`, `Medication`, or `Doctor Questions`, with search & category filters.
- **Doctor Appointments (`/appointments`)**: Supports **both** personal appointments (entered directly with `doctorName`) and linked telemedicine appointments (`doctorId`), plus edit, cancel, delete, and Upcoming vs. Past/Cancelled tabs.
- **Dashboard & Analytics**: Date-range filter (`7d`, `14d`, `30d`, `All`, custom range), Total Glucose Readings, Latest Glucose, In Target Range %, Medication Adherence %, Physical Activity Summary, Glucose Trend Chart, Recent Readings, Recent Meals, Medication Schedule check-offs, Upcoming Appointments, and Educational Insights.
- **Educational Insights**: Transparent, explainable summaries (week-over-week average glucose change, user-configured target range counts, weekly activity totals, and incomplete/missing tracking reminders) with clear educational disclaimers.
- **PDF Summary Export (`/reports`)**: Client-side PDF generation via `jspdf` & `jspdf-autotable` from live backend API responses.
- **Doctor Telemedicine & Patient Reports (`/doctor`)**: Patient connection requests, linked-patient glucose charts, doctor notes, downloadable authorized Patient Health Report PDFs, critical glucose alerts, and Jitsi Meet consultations with pre-call camera/microphone permission checks.

---

## 4. Technology Stack

**Frontend (`client/`)**
- React `18.2.0` + Vite `5.4.21` (`^5.0.8`)
- Tailwind CSS `3.3.6` (custom clinical deep-teal/mint/slate SaaS palette + `Inter` typography)
- React Router DOM `6.20.1`
- Axios `1.6.2`
- Chart.js `4.4.1` + `react-chartjs-2` `5.2.0`
- `lucide-react` `0.294.0`, `react-hot-toast` `2.4.1`, `jspdf` `2.5.1`, `jspdf-autotable` `^3.8.1`

**Backend (`server/`)**
- Node.js + Express.js `4.18.2`
- Mongoose ODM `9.13.6` (MongoDB Atlas / MongoDB)
- `bcryptjs` `2.4.3`, `jsonwebtoken` `9.0.2`
- `express-validator` `7.3.2`, `dotenv` `18.0.10`, `cors` `2.8.5`
- Jest `30.5.2`, Supertest `7.3.2`, `mongodb-memory-server` `12.0.0` (dev/test)

---

## 5. System Architecture

```text
React SPA (Vite :3000)
   │  Axios HTTP client (/api/*, Bearer JWT header, 401 handler)
   ▼
Express REST API (:5000)
   ├── Middleware: CORS (CLIENT_URL), Security Headers, JSON parser, JWT authMiddleware, roleMiddleware, express-validator
   ├── Routes -> Controllers (HTTP req/res) -> Services (Business Logic & Ownership Checks) -> Mongoose Models
   └── Centralized Error Handler (400 / 401 / 403 / 404 / 409 / 413 / 500)
   │
   ▼
MongoDB Atlas / MongoDB (Mongoose ODM)
```

- **Backend Layers**:
  - `config/`: Environment variable loader/validator and Mongoose connection management.
  - `models/`: Mongoose schemas with `ObjectId` references, field validation, timestamps, and compound indexes.
  - `validators/`: `express-validator` rules for params (`isMongoId`), query strings (`startDate`, `endDate`), and request bodies.
  - `middleware/`: JWT verification (`authMiddleware` validates both token signature and active database user), RBAC (`roleMiddleware`), validation collector, and centralized error handling.
  - `services/`: Database queries, ownership verification (`findOwnedRecord`), stats computation, and educational insight generation.
  - `controllers/`: Thin HTTP handlers delegating to services via `asyncHandler`.

---

## 6. Project Folder Structure

```text
Glycotrack-AI/
├── .env.example
├── .gitignore
├── readme.md
├── .github/workflows/ci.yml
├── docs/
│   └── demo/
│       ├── screenshots/       # Demo screenshots (.gitkeep until captured)
│       └── video/             # Demo walkthrough video (.gitkeep until uploaded)
├── client/
│   ├── vercel.json
│   ├── .env.example
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── context/AuthContext.jsx
│       ├── components/
│       │   ├── ui/            # Button, FormFields, Card, StatCard, Badge, Modal, Table, Dropdown, PageHeader, DateRangeBar, Skeleton
│       │   └── ...            # AdminUserModal, DashboardLayout, Navbar, Sidebar, ConfirmModal, EmptyState, ErrorBanner, EducationalDisclaimer, LoadingSpinner
│       ├── pages/             # Login, Register (restricted notice), AdminDashboard, Dashboard, GlucoseTracking, MealLogging, MedicationReminder, ActivityTracking, HealthNotes, BookAppointment, AIInsights, Reports, Settings, Doctor* & VideoCall
│       ├── services/          # api.js + per-domain API modules
│       └── utils/             # helpers.js, chartTheme.js, pdfReport.js
└── server/
    ├── .env.example
    ├── jest.config.js
    ├── package.json
    ├── src/
    │   ├── app.js
    │   ├── server.js
    │   ├── config/            # db.js, env.js
    │   ├── controllers/       # HTTP request/response handlers
    │   ├── middleware/        # auth.js, validate.js, errorHandler.js
    │   ├── models/            # Mongoose schemas & indexes
    │   ├── routes/            # Modular Express routers
    │   ├── services/          # Business logic & ownership checks
    │   ├── utils/             # errors.js, dateRange.js, ownership.js, seed.js, seedDemo.js
    │   └── validators/        # express-validator chains
    └── tests/                 # Jest + Supertest integration suites
```

---

## 7. Database Schema Overview

All personal collections reference `User` via `ObjectId` (`userId` or `patientId`), store `timestamps: true`, and map `_id` → `id` in JSON responses.

| Collection / Model | Key Fields | Indexes |
| --- | --- | --- |
| **User** | `name`, `email` (unique, lowercase), `password` (`select: false`, bcrypt hashed), `role` (`patient`/`doctor`/`admin`), `isDemo` (sandbox isolation flag), `diabetesType`, `targetMin`, `targetMax`, `phone`, `dateOfBirth`, `gender`, `language`, `notificationsEnabled`, `specialization`, `hospitalName`, `doctorUniqueId` | `email` (unique), `role`, `isDemo`, `doctorUniqueId` (sparse unique) |
| **GlucoseReading** | `userId` (ref User), `value` (20–600), `type` (`Fasting`/`Before Meal`/`After Meal`/`Bedtime`/`Random`), `timestamp`, `notes` | `{ userId: 1, timestamp: -1 }` |
| **Meal** | `userId` (ref User), `mealType` (`Breakfast`/`Lunch`/`Dinner`/`Snack`), `name`, `carbs` (0–500), `calories`, `notes`, `image`, `timestamp` | `{ userId: 1, timestamp: -1 }` |
| **Medication** | `userId` (ref User), `name`, `dosage` (virtual `dose`), `frequency`, `scheduledTime`, `date` (`YYYY-MM-DD`), `taken`, `takenAt`, `notes` | `{ userId: 1, date: -1, scheduledTime: 1 }` |
| **Activity** | `userId` (ref User), `type`, `duration` (1–600 min), `notes`, `timestamp` | `{ userId: 1, timestamp: -1 }` |
| **Appointment** | `patientId` (ref User), `doctorId` (optional ref User), `patientName`, `doctorName`, `date`, `time`, `type`, `status`, `notes` | `{ patientId: 1, date: 1, time: 1 }`, `{ doctorId: 1, date: 1, time: 1 }` |
| **HealthNote** | `userId` (ref User), `title`, `content`, `category`, `noteDate` | `{ userId: 1, createdAt: -1 }` |
| **DoctorPatientRequest** *(Telemedicine)* | `patientId`, `doctorId`, `status` (`pending`/`approved`/`rejected`) | `{ patientId: 1, doctorId: 1 }`, `{ doctorId: 1, status: 1 }` |
| **DoctorNote** *(Telemedicine)* | `doctorId`, `patientId`, `doctorName`, `note` | `{ patientId: 1, createdAt: -1 }` |
| **Notification** *(Telemedicine)* | `doctorId`, `patientId`, `patientName`, `type`, `message`, `glucoseValue`, `read` | `{ doctorId: 1, read: 1, createdAt: -1 }` |

---

## 8. Installation Instructions

### Prerequisites
- **Node.js** `18+` (verified on `v22.14.0`)
- **npm** `9+`
- A **MongoDB Atlas** cluster (or local MongoDB instance)

### Install Dependencies

```bash
git clone https://github.com/sshanmugave/Glycotrack-AI.git
cd Glycotrack-AI

npm --prefix server install
npm --prefix client install
```

---

## 9. Environment Configuration

The backend validates required environment variables at startup (`validateEnv()` in `server/src/config/env.js`), failing immediately with a descriptive error if `MONGODB_URI` or `JWT_SECRET` is missing or still contains `.env.example` template placeholders (`<username>`, `<password>`, `<cluster>`).

1. Copy `server/.env.example` (or root `.env.example`) to `server/.env`:
   - Windows PowerShell: `Copy-Item server\.env.example server\.env`
   - macOS/Linux: `cp server/.env.example server/.env`
2. Optionally copy `client/.env.example` to `client/.env` if deploying frontend and backend separately (the local Vite dev server proxies `/api` to `http://localhost:5000` automatically).
3. Configure real values in `server/.env` (never commit `.env` files):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/glycotrack_ai?retryWrites=true&w=majority
JWT_SECRET=your-long-random-secret-key-at-least-32-chars
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000

# Optional Evaluator Demo Mode (set strong non-default passwords via environment)
DEMO_MODE=false
DEMO_SEED_ON_START=false
DEMO_ADMIN_EMAIL=demo.admin@glycotrack.com
DEMO_ADMIN_PASSWORD=
DEMO_DOCTOR_EMAIL=demo.doctor@glycotrack.com
DEMO_DOCTOR_PASSWORD=
DEMO_PATIENT_EMAIL=demo.patient@glycotrack.com
DEMO_PATIENT_PASSWORD=
```

### Configuring MongoDB Atlas
1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0** cluster.
2. Under **Database Access**, create a database user with read/write permissions and save the username and password.
3. Under **Network Access**, add your current IP address (or `0.0.0.0/0` for development testing).
4. Click **Connect** → **Drivers** (Node.js), copy the SRV connection string, replace `<password>` and append the database name `/glycotrack_ai`, and paste it into `MONGODB_URI` in `server/.env`.

---

## 10. How to Run Frontend and Backend

**Optional: Seed Demo Data (Development Only)**
```bash
npm --prefix server run seed
# Or reset and re-seed demo records:
npm --prefix server run seed -- --reset
```
> **Development-Only Demo Credentials Warning:** The credentials below are strictly for local development and testing (`NODE_ENV !== 'production'`). Both `npm --prefix server run seed` and logging in with these default `password123` credentials are automatically blocked when `NODE_ENV=production`.
- System Admin: `admin@glycotrack.com` / `password123`
- Patient: `arun@glycotrack.com` / `password123`
- Doctor: `priya@glycotrack.com` / `password123`

**Production-Safe Isolated Evaluator Demo Seeding**
When `DEMO_MODE=true` and `DEMO_ADMIN_PASSWORD`, `DEMO_DOCTOR_PASSWORD`, and `DEMO_PATIENT_PASSWORD` are configured in your environment, provision or sync dedicated sandboxed demo accounts (with synthetic sample records only, never touching non-demo data):
```bash
npm --prefix server run seed:demo
# Reset and re-seed ONLY synthetic demo data (isDemo=true):
npm --prefix server run seed:demo -- --reset
```
> *Note:* Demo passwords are never hardcoded in source code; they are supplied strictly via environment variables (`DEMO_*_PASSWORD`). Setting `DEMO_MODE=false` immediately blocks all demo account logins and active demo JWT tokens.

### Evaluator Demo Login Instructions & Credentials
The three dedicated accounts below were provisioned into MongoDB Atlas (`glycotrack_ai`) with purely synthetic sample records and verified end-to-end. All three accounts carry `isDemo: true` isolation:
- **Demo Admin (`/admin`)** only views and manages `isDemo: true` accounts, can create/edit/delete temporary demo patient/doctor accounts, and is blocked (`403`) from viewing, modifying, or deleting real non-demo users or core evaluator logins.
- **Demo Doctor (`/doctor`)** is linked exclusively to the synthetic Demo Patient (`Kavya Menon`), viewing synthetic readings, appointments, clinical notes, and alerts without access to real patient data.
- **Demo Patient (`/`)** contains 7 days of pre-populated synthetic glucose, meal, medication, activity, health note, and appointment logs, plus PDF export and a doctor directory scoped solely to synthetic demo clinicians (`Dr. Meera Nair`, `DOC-DEMO1`).

| Role | Portal Route | Email | Password |
| --- | --- | --- | --- |
| **Demo Admin** | `/admin` | `demo.admin@glycotrack.com` | `EvalAdmin@Glyco26` |
| **Demo Doctor** | `/doctor` | `demo.doctor@glycotrack.com` | `EvalDoctor@Glyco26` |
| **Demo Patient** | `/` | `demo.patient@glycotrack.com` | `EvalPatient@Glyco26` |

**How to test:**
1. Open https://glycotrack-ai.vercel.app/login (or `http://localhost:3000/login` locally; requires `DEMO_MODE=true` configured on the backend).
2. Sign in with any credential pair above (`Demo Admin`, `Demo Doctor`, or `Demo Patient`).
3. Verify each dashboard (`Demo Mode` indicator badge in the navbar), CRUD/filter flows, PDF export, and role isolation.
4. Click your profile menu in the top bar → **Logout** before switching to another demo role.

**Run Backend (Terminal 1)**
```bash
npm --prefix server run dev
```
- API runs on `http://localhost:5000`
- Health check: `http://localhost:5000/api/health`

**Run Frontend (Terminal 2)**
```bash
npm --prefix client run dev
```
- Frontend runs on `http://localhost:3000` (Vite proxies `/api` to `http://localhost:5000`).

**Production Frontend Build**
```bash
npm --prefix client run build
```

---

## 11. API Endpoint Documentation

Base URL: `/api`  
Protected routes require header: `Authorization: Bearer <jwt_token>`

### Authentication & Profile (`/api/auth`)
- `POST /api/auth/register` — Disabled (`403 Forbidden`; accounts are created by administrators)
- `POST /api/auth/login` — Authenticate and receive JWT + user profile
- `POST /api/auth/logout` *(Protected)* — Logout acknowledgement
- `GET /api/auth/profile` *(Protected)* — Retrieve authenticated user's profile
- `PUT /api/auth/profile` *(Protected)* — Update profile details & settings
- `PUT /api/auth/settings` *(Protected)* — Update glucose target bounds, language, notifications

### Admin User Provisioning (`/api/admin`) — *Protected (`admin` role only)*
- `GET /api/admin/users?role=all|patient|doctor|admin&search=...` — List users and role counts (`total`, `patients`, `doctors`, `admins`)
- `POST /api/admin/users` — Create a Patient or Doctor account (auto-assigns `DOC-*` ID for doctors, hashes password)
- `PUT /api/admin/users/:id` — Update user details or issue a replacement password
- `DELETE /api/admin/users/:id` — Delete a user and cascading associated health records (blocks deleting own active admin account)

**Example Request (`POST /api/auth/login`)**:
```json
{
  "email": "arun@glycotrack.com",
  "password": "password123"
}
```
**Example Response (`200 OK`)**:
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "6760a1b2c3d4e5f601234567",
    "name": "Arun Kumar",
    "email": "arun@glycotrack.com",
    "role": "patient",
    "diabetesType": "Type 2",
    "targetMin": 70,
    "targetMax": 180,
    "language": "en",
    "notificationsEnabled": true
  }
}
```

### Glucose Tracking (`/api/glucose`) — *Protected*
- `GET /api/glucose?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD&type=...`
- `GET /api/glucose/stats?startDate=...&endDate=...`
- `POST /api/glucose`
- `PUT /api/glucose/:id` *(owner only)*
- `DELETE /api/glucose/:id` *(owner only)*
- `GET /api/glucose/patient/:patientId` *(approved linked doctor only)*
- `GET /api/glucose/patient/:patientId/stats` *(approved linked doctor only)*

**Example Request (`POST /api/glucose`)**:
```json
{
  "value": 124,
  "type": "Fasting",
  "timestamp": "2026-12-16T07:30:00.000Z",
  "notes": "Morning fasting reading"
}
```
**Example Response (`201 Created`)**:
```json
{
  "id": "6760a210c3d4e5f601234568",
  "userId": "6760a1b2c3d4e5f601234567",
  "value": 124,
  "type": "Fasting",
  "timestamp": "2026-12-16T07:30:00.000Z",
  "notes": "Morning fasting reading",
  "createdAt": "2026-12-16T07:30:05.120Z",
  "updatedAt": "2026-12-16T07:30:05.120Z"
}
```

### Meals (`/api/meals`) — *Protected*
- `GET /api/meals?startDate=...&endDate=...&mealType=...`
- `POST /api/meals`
- `POST /api/meals/estimate` — Deterministic reference carbohydrate estimate (`{ "description": "..." }`)
- `PUT /api/meals/:id` *(owner only)*
- `DELETE /api/meals/:id` *(owner only)*

### Medications (`/api/medications`) — *Protected*
- `GET /api/medications?startDate=...&endDate=...`
- `GET /api/medications/adherence?startDate=...&endDate=...`
- `POST /api/medications`
- `PUT /api/medications/:id` *(owner only)*
- `PUT /api/medications/:id/taken` *(owner only; `{ "taken": true | false }`)*
- `DELETE /api/medications/:id` *(owner only)*

### Activities (`/api/activities`) — *Protected*
- `GET /api/activities?startDate=...&endDate=...`
- `GET /api/activities/weekly?startDate=...&endDate=...`
- `POST /api/activities`
- `PUT /api/activities/:id` *(owner only)*
- `DELETE /api/activities/:id` *(owner only)*

### Appointments (`/api/appointments`) — *Protected*
- `POST /api/appointments` *(patient; accepts either `doctorName` directly or an approved linked `doctorId`)*
- `GET /api/appointments/patient?timeframe=upcoming|past&status=...` *(patient)*
- `GET /api/appointments/doctor?timeframe=upcoming|past&status=...` *(doctor)*
- `PUT /api/appointments/:id` *(participant patient or doctor)*
- `PUT /api/appointments/update-status/:id` *(participant patient or doctor)*
- `DELETE /api/appointments/:id` *(participant patient or doctor)*

### Personal Health Notes (`/api/health-notes`) — *Protected*
- `GET /api/health-notes?startDate=...&endDate=...&category=...`
- `GET /api/health-notes/:id` *(owner only)*
- `POST /api/health-notes`
- `PUT /api/health-notes/:id` *(owner only)*
- `DELETE /api/health-notes/:id` *(owner only)*

### Educational Insights (`/api/insights`) — *Protected*
- `GET /api/insights` — Returns `{ isEducational: true, disclaimer, insights, weeklySummary }`

**Example Error Response (`403 Forbidden`)**:
```json
{
  "error": "Access denied. You do not own this glucose reading."
}
```

### Telemedicine Linking, Doctor Notes & Notifications (`/api/requests`, `/api/notes`, `/api/notifications`)
- `GET /api/requests/doctors`, `POST /api/requests/send`, `GET /api/requests/patient`, `GET /api/requests/doctor`, `PUT /api/requests/update-status/:id`, `GET /api/requests/linked-patients`
- `POST /api/notes`, `GET /api/notes`, `GET /api/notes/:patientId` *(linked doctor or patient self)*
- `GET /api/notifications/doctor`, `GET /api/notifications/unread-count`, `PUT /api/notifications/read/:id` *(owning doctor only)*

---

## 12. Testing Instructions

The backend includes Jest + Supertest integration tests backed by `mongodb-memory-server` covering registration, duplicate email prevention, login/invalid login, protected routes, profile updates, environment placeholder checks, full CRUD across all modules, date-range filtering, personal vs. linked appointments, cross-patient data isolation, and role-based authorization (`401`/`403`):

```bash
# Run all backend integration tests (5 suites, 34 tests)
npm --prefix server test

# Validate server entry syntax
node --check server/src/server.js

# Build frontend production bundle
npm --prefix client run build
```

---

## 13. Screenshots

Visual media slots are prepared under [`docs/demo/screenshots/`](./docs/demo/screenshots/) and [`docs/demo/video/`](./docs/demo/video/) (currently containing `.gitkeep` placeholders until real captures are recorded):

- **Login Screen** (`docs/demo/screenshots/login.png`) — *Pending capture*
- **Admin Dashboard** (`docs/demo/screenshots/admin-dashboard.png`) — *Pending capture*
- **Doctor Dashboard** (`docs/demo/screenshots/doctor-dashboard.png`) — *Pending capture*
- **Patient Dashboard** (`docs/demo/screenshots/patient-dashboard.png`) — *Pending capture*

### Demo Video Walkthrough
- **Demo Video Link:** *Pending — No demo video has been recorded or uploaded yet (`docs/demo/video/`).*

To inspect the running application interface directly right now:
- **Deployed Frontend:** https://glycotrack-ai.vercel.app
- **Local Development:** Follow Sections 8–10 and open `http://localhost:3000/login` in your browser.

---

## 14. Known Limitations

- **Database Configuration Required for `npm --prefix server start`**: `server/.env` must be populated with a real MongoDB Atlas SRV URI (or local `mongod` URI) and a non-placeholder `JWT_SECRET`. Placeholder URIs containing `<username>`/`<cluster>` fail startup validation intentionally.
- **No Refresh Token Rotation or Email Verification**: Authentication uses a single 7-day JWT stored in `localStorage` without email verification or password reset emails.
- **Daily Medication Schedule Entries**: Medications are logged per scheduled date entry rather than auto-generating recurring future calendar rows via a background cron job.
- **Image Uploads Stored Inline**: Optional meal photos are stored as bounded base64 strings in MongoDB (`<= 2MB`) rather than external object storage (e.g., S3 / Cloudinary).
- **Video Consultations**: Telemedicine video calls embed external Jitsi Meet (`meet.jit.si`) rooms via iframe and require internet access and browser camera/microphone permissions.
- **Automated Frontend Component Tests & Live Browser Automation**: Automated test coverage currently covers the Express/MongoDB backend APIs (`Jest` + `Supertest`, `34/34` tests across 5 suites); interactive frontend UI tests and automated Chrome screenshots are not included in this repository.
- **Code0 Assessment Activity Requirement**: Genuine Code0 VS Code extension activities (`3–5` required) have not been verified/completed (`0` completed). See Section 16 and [CODE0-AI-ACTIVITIES.md](./CODE0-AI-ACTIVITIES.md).

---

## 15. Future Improvements

- Add refresh token cookies (`HttpOnly`) and password reset via email.
- Add recurring medication schedule generation and push/email reminders.
- Upload meal photos to cloud object storage with image compression.
- Add React component and Playwright browser E2E tests into GitHub Actions CI.
- Support CSV/JSON data export in addition to PDF summaries.

---

## 16. AI Development Disclosure & Code0 Status

- **Documented AI-Assisted Engineering Work:** See [CODE0-AI-ACTIVITIES.md](./CODE0-AI-ACTIVITIES.md) for a factual record of the IDE coding-agent work performed on this project (layered backend refactoring, Mongoose models, JWT + bcrypt + RBAC admin provisioning pipeline, UI redesign, cleanup, and deployment configuration).
- **Independently Reviewed & Verified Work:** Backend API contracts, data isolation, privilege-escalation guards, demo-scope isolation, and validation were independently verified by automated Jest + Supertest suites (`34/34` passing), the React production build (`npm --prefix client run build`), MongoDB Atlas health/seeding verification, and manual owner Chrome login testing across Admin, Doctor, and Patient accounts.
- **Code0 VS Code Extension Requirement (Incomplete):** Genuine usage of the **Code0 VS Code extension** has **not** been verified in this workspace (`0` verified Code0 activities). Other AI tooling used during development is **not** represented as Code0, and the assessment's `3–5` Code0 activity requirement currently remains **incomplete**.

### End-to-End Role Workflows
1. **System Admin (`/admin`)**: Signs in at `/login` → views user directory and counts → creates/edits Patient & Doctor accounts (`POST`/`PUT /api/admin/users`) → removes accounts safely with cascading data cleanup (self-deletion blocked).
2. **Patient (`/`)**: Signs in with admin-issued credentials → logs Glucose, Meals, Medications (`taken`/`not taken`), Physical Activity, Personal Health Notes (`/notes`), and Appointments (`/appointments` personal or linked) → views Educational Insights (`/insights`) → filters and downloads self-tracking PDF reports (`/reports`).
3. **Doctor (`/doctor`)**: Signs in with admin-issued credentials → approves patient requests → monitors linked patients' glucose trends and clinician notes (`/doctor/patient/:patientId`) → exports Patient Report PDFs → conducts Jitsi Meet telemedicine calls (`/video-call/:appointmentId`).

---

## 17. Production Deployment Guide (Atlas, Render & Vercel)

Deploy services in this exact order: **MongoDB Atlas → Render (Backend) → Vercel (Frontend) → Update Render CORS**.

### Step A — MongoDB Atlas (Database)
1. Create a free **M0** cluster in MongoDB Atlas.
2. Create a database user with read/write access under **Database Access**.
3. Under **Network Access**, allow your Render egress IPs (or `0.0.0.0/0` for Render free/dynamic IPs).
4. Copy the Node.js SRV connection string and append the database name:
   `mongodb+srv://<username>:<password>@<cluster>.mongodb.net/glycotrack_ai?retryWrites=true&w=majority`

### Step B — Render (Express Backend)
1. Create a new **Web Service** on [Render](https://render.com) connected to `sshanmugave/Glycotrack-AI`.
2. Configure build and runtime settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install --omit=dev`
   - **Start Command:** `npm start`
   - **Health Check Path:** `/api/health` *(returns `200` only when Mongoose is connected, `503` otherwise)*
3. Add Environment Variables in Render:
   - `NODE_ENV=production`
   - `PORT=5000` *(or Render's injected `PORT`)*
   - `MONGODB_URI=<your-atlas-connection-string>`
   - `JWT_SECRET=<generate-a-strong-random-32+-char-secret>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://glycotrack-ai.vercel.app`
   - **Optional Safe Evaluator Demo Access:**
     - `DEMO_MODE=true` *(set `false` anytime to disable all demo logins immediately)*
     - `DEMO_SEED_ON_START=true` *(idempotently provisions/syncs demo accounts + synthetic data on startup when passwords are provided)*
     - `DEMO_ADMIN_EMAIL=demo.admin@glycotrack.com` & `DEMO_ADMIN_PASSWORD=<strong-password>`
     - `DEMO_DOCTOR_EMAIL=demo.doctor@glycotrack.com` & `DEMO_DOCTOR_PASSWORD=<strong-password>`
     - `DEMO_PATIENT_EMAIL=demo.patient@glycotrack.com` & `DEMO_PATIENT_PASSWORD=<strong-password>`
4. Deploy and verify `https://glycotrack-ai-backend.onrender.com/api/health` returns `{"status":"ok","database":"connected"}`.
5. **Provision First Production Admin** (since `seed.js` and public signup are disabled in production): connect via `mongosh` or a one-off Render shell script using `User.create` / bcrypt hash with a strong password, or temporarily run an explicit admin creation script using a non-default email/password.

### Step C — Vercel (React Frontend)
1. Import `sshanmugave/Glycotrack-AI` in [Vercel](https://vercel.com).
2. Configure project settings:
   - **Framework Preset:** `Vite`
   - **Root Directory:** `client`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **SPA Routing:** Included via [client/vercel.json](./client/vercel.json) (`/(.*) -> /index.html`), ensuring page refresh (`F5`) on `/admin`, `/doctor`, or `/glucose` never returns `404`.
3. Add Environment Variable in Vercel:
   - `VITE_API_URL=https://glycotrack-ai-backend.onrender.com/api`
4. Deploy, copy your Vercel `https://glycotrack-ai.vercel.app` origin, set it as `CLIENT_URL` on Render (Step B), and redeploy Render if needed.

### Step D — Post-Deployment Smoke Checks
1. Verify `GET https://glycotrack-ai-backend.onrender.com/api/health` returns `200` (`database: "connected"`).
2. Verify direct browser refresh (`F5`) on `https://glycotrack-ai.vercel.app/login` and authenticated subroutes (`/admin`, `/doctor`, `/glucose`) loads without `404`.
3. Confirm in DevTools Network tab that requests go to `https://glycotrack-ai-backend.onrender.com/api/...` without CORS errors.
