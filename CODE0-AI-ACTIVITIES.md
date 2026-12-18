# AI-Assisted Development & Code0 Status Log

This document provides an honest, verifiable record of AI-assisted engineering work performed on **GlycoTrack-AI** alongside the current status of the assessment's **Code0 VS Code extension** requirement.

> **Truthfulness Notice:** No Code0 prompts, Code0 conversations, Code0 transcripts, or synthetic Code0 logs are fabricated in this repository. Other AI assistance used in the IDE is explicitly distinguished from Code0.

---

## Code0 VS Code Extension Status: INCOMPLETE (`0` Verified Activities)

- **Assessment Expectation:** `3–5` genuine development activities completed using the **Code0 VS Code extension**.
- **Verified Code0 Activities Completed:** **`0`**
- **Verification Status:** Code0 VS Code extension usage has **not** been verified during the completed work on this repository, and the Code0 activity requirement therefore remains **incomplete**.
- **Note on `.openrouter-pkce`:** A local `.openrouter-pkce` session file existed outside version control (excluded via `.gitignore`). Its presence does not constitute verified Code0 VS Code extension activities, prompts, or outputs.

### How to Complete Genuine Code0 Activities (When Ready)
If you install and sign into the **Code0 VS Code extension** in your local VS Code IDE, you can genuinely execute `3–5` real tasks (for example: reviewing Mongoose indexes, adding React component tests, inspecting accessibility attributes, or optimizing bundle chunking), verify the resulting edits/tests yourself, and append factual summaries of those verified sessions below.

---

## Verified Non-Code0 AI-Assisted Development & Independent Verification

The engineering phases below were carried out with IDE coding agent assistance (not verified as Code0) and checked independently via automated tests, builds, and manual review:

### 1. Project Audit & Layered MERN Backend Refactoring
- Replaced initial mock-array handlers (`server/data/mockData.js`) with layered Mongoose architecture under `server/src/` (`config/`, `controllers/`, `middleware/`, `models/`, `routes/`, `services/`, `validators/`, `utils/`).
- Implemented 10 Mongoose schemas (`User`, `GlucoseReading`, `Meal`, `Medication`, `Activity`, `Appointment`, `HealthNote`, `DoctorPatientRequest`, `DoctorNote`, `Notification`) with `ObjectId` references, field validation, timestamps, and indexes.
- Added bcrypt password hashing (`bcryptjs`), JWT verification checking active DB users (`authMiddleware`), RBAC (`roleMiddleware`), `express-validator` validation, and centralized error handling.

### 2. Admin-Controlled Provisioning Pipeline & Role Isolation
- Added `role: 'admin'` to `User`, disabled public self-registration (`POST /api/auth/register` returns `403 Forbidden`), and implemented `/api/admin/users` CRUD (`GET`, `POST`, `PUT`, `DELETE`) with self-delete prevention and scoped 9-collection cascading deletes.
- Blocked development demo credentials (`password123` accounts) and `seed.js` execution when `NODE_ENV=production`.
- Independently verified via **4 Jest + Supertest suites (`29/29` tests)** running against `mongodb-memory-server`.

### 3. Frontend API Integration, Cleanup & Deployment Readiness
- Connected all React pages (`client/src/pages/`) to real `/api/*` endpoints via Axios (`client/src/services/`), added Admin provisioning (`AdminDashboard.jsx`, `AdminUserModal.jsx`), Personal Health Notes (`HealthNotes.jsx`), shared PDF exports (`pdfReport.js`), and pre-call camera/microphone permission checks (`VideoCall.jsx`).
- Cleaned up unused `uuid` dependency, obsolete `readme.docx`, dead imports/exports (`0` unused client imports), added `client/vercel.json` SPA rewrites, and verified `npm --prefix client run build` compilation cleanly.
- Verified MongoDB Atlas connectivity (`glycotrack_ai`), `/api/health` (`200 OK`), and owner-executed manual Chrome login checks for Admin, Doctor, and Patient flows.
