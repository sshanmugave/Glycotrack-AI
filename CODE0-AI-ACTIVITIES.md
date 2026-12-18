# CODE0 / AI-Assisted Development Activity Log

This file documents the factual repository state and verified AI-assisted engineering activities performed during the completion, UI redesign, and submission preparation of **GlycoTrack-AI**. No synthetic runs, unexecuted tests, or fabricated browser results are recorded.

---

## Baseline Repository Context
- **Initial Commit (`a01b771`)**: Existing React (`client/`) + Express (`server/`) starter scaffold with in-memory `server/data/mockData.js` and unauthenticated/partial routes.
- **Local CLI Artifact Present**: `.openrouter-pkce` was created locally in the workspace root by IDE/CLI authentication tooling and added to `.gitignore` so session files are excluded from version control. No prior Code0 CLI prompt transcripts were committed in Git history.

---

## Verified Engineering Phases Executed

### 1. Project Audit & Backend Architecture Refactoring
- Inspected all frontend and backend files and identified the lack of MongoDB persistence, missing validation/ownership checks, and missing Patient Health Notes / personal appointment flows.
- Refactored `server/` into layered `src/` modules (`config/`, `controllers/`, `middleware/`, `models/`, `routes/`, `services/`, `validators/`, `utils/`):
  - Added Mongoose models with `ObjectId` references, field validation, timestamps, and compound indexes (`User`, `GlucoseReading`, `Meal`, `Medication`, `Activity`, `Appointment`, `HealthNote`, `DoctorPatientRequest`, `DoctorNote`, `Notification`).
  - Replaced mock arrays with database queries, per-owner authorization (`findOwnedRecord`, `verifyDoctorPatientLink`), bcrypt password hashing, JWT authentication, and centralized error handling.
  - Added `express-validator` validation across params, queries, and request bodies.

### 2. Frontend API Integration & SaaS UI/UX Redesign
- Removed mock data fallbacks and wired all React pages in `client/src/pages/` to live `/api/*` REST endpoints via Axios services (`client/src/services/`).
- Built shared UI primitives in `client/src/components/ui/` (`Button`, `FormFields`, `Card`, `Badge`, `Modal`, `Table`, `Dropdown`, `DateRangeBar`, `PageHeader`, `Skeleton`) and `client/src/utils/chartTheme.js`.
- Redesigned authentication (`Login`, `Register` without demo credentials), collapsible navigation (`Sidebar`, `Navbar`), Patient Dashboard, Glucose/Meal/Medication/Activity trackers, Personal Health Notes (`/notes`), Appointments (`/appointments` supporting personal `doctorName` and linked `doctorId`), Reports (`/reports` with `jspdf` + `jspdf-autotable` date-filtered PDF export), Settings (`/settings`), and Doctor views (`/doctor*`, `/video-call/:appointmentId`).

### 3. Quality Assurance, Bug Fixes & Verification
- Added automated Jest + Supertest integration test suites (`server/tests/auth.test.js`, `glucose.test.js`, `healthRecords.test.js`, `appointmentsAndTelemedicine.test.js`) running against `mongodb-memory-server`.
- Fixed verified issues uncovered during final QA:
  1. Added template-placeholder detection in `server/src/config/env.js` (`validateEnv`) to reject unconfigured `<username>`/`<cluster>` URIs cleanly at startup.
  2. Fixed `server/src/services/activityService.js` (`getWeeklyStats`) dividing custom date-range totals by hardcoded `7` instead of the selected range day count, and updated period labels in `client/src/pages/Reports.jsx`.
  3. Added `.openrouter-pkce` to `.gitignore` to keep local CLI session artifacts untracked.
  4. Expanded cross-patient data-isolation (`401`/`403`) and RBAC verification tests in `server/tests/healthRecords.test.js` and `server/tests/appointmentsAndTelemedicine.test.js`.

### 4. Admin-Controlled Provisioning Pipeline & Login Update
- Implemented the Admin role (`role: 'admin'`) across `server/src/models/User.js`, `server/src/services/authService.js`, `server/src/validators/adminValidators.js`, `server/src/services/adminService.js`, `server/src/controllers/adminController.js`, and `server/src/routes/admin.js` (`/api/admin/users`).
- Locked `POST /api/auth/register` (`403 Forbidden`) and updated `/register` (`client/src/pages/Register.jsx`) so Patient and Doctor accounts can only be created by an Administrator.
- Simplified `client/src/pages/Login.jsx` to a clean, minimal sign-in interface and added the Admin Provisioning console (`client/src/pages/AdminDashboard.jsx` + `client/src/components/AdminUserModal.jsx`).
- Seeded `admin@glycotrack.com` alongside demo Patient & Doctor accounts in `server/src/utils/seed.js` (blocked in `NODE_ENV=production`) and added automated RBAC, privilege-escalation, production-credential, password-validation, and cascading-deletion tests (`29/29` Jest tests passing).

### 5. Complete Codebase Cleanup, Modular Refactoring & Completion
- Uninstalled unused `uuid` dependency from `server/package.json`, deleted obsolete `readme.docx`, empty `scripts/`, and root `.vite/` directory, and removed unused exports/imports across `authValidators.js`, `authService.js`, `AuthContext.jsx`, `notesService.js`, `healthNoteService.js`, and `Settings.jsx`.
- Moved `getPresetRange` into `client/src/utils/helpers.js` cleanly to resolve Vite Fast Refresh export invalidations on `DateRangeBar.jsx`.
- Extracted shared PDF generation into `client/src/utils/pdfReport.js`, added authorized **Export Report (PDF)** support for linked clinicians in `client/src/pages/DoctorPatientView.jsx`, extracted `AdminUserModal.jsx` from `AdminDashboard.jsx`, and implemented browser camera/microphone permission & fallback checks in `client/src/pages/VideoCall.jsx`.
- **Code0 VS Code Extension Scope Note**: No verified Code0 VS Code extension activity logs were committed to Git history prior to this cleanup; all entries documented here reflect verifiable repository changes and checks executed in this workspace.
- **Browser Automation Limitation**: Live Chrome DevTools automation (`chrome_devtools` MCP) could not attach cleanly where Chrome remote debugging (`DevToolsActivePort`) was unavailable (`ENOENT: C:\Users\shanm\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`). Accordingly, live browser checks must be verified manually by running Chrome unless remote debugging is enabled.
