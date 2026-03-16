# GlycoTrack AI

GlycoTrack AI is a full-stack diabetes self-management prototype built for demo and learning scenarios.

It includes a modern React frontend, a Node.js/Express backend, JWT-based mock authentication, role-aware views, and analytics-style charts and insights powered by mock data.

## Important Disclaimer

This project is for educational and prototype use only.
It is not a medical device and must not be used for diagnosis, treatment decisions, or emergency care.

## Features

- Authentication: register, login, protected routes, logout
- Dashboard KPIs: glucose summary, time-in-range, adherence, activity
- Glucose tracking with trends and alerts
- Meal logging with mock carb estimation
- Medication reminders and adherence tracking
- Activity tracking with weekly visualization
- Simulated AI insights and weekly recommendations
- Mock PDF report generation
- Role-based experiences for patient, caregiver, and doctor
- Settings for target range, language toggle, notifications

## Tech Stack

- Frontend: React, Vite, Tailwind CSS, Chart.js
- Backend: Node.js, Express
- Auth: JWT (mock secret by default)
- Data: mock JSON/in-memory patterns (no external DB required)

## Project Structure

```text
Glycotrack-AI/
  client/   # React application
  server/   # Express API
```

## Prerequisites

- Node.js 18 or newer
- npm 9 or newer

## Quick Start

1. Clone the repository

```bash
git clone https://github.com/sshanmugave/Glycotrack-AI.git
cd Glycotrack-AI
```

2. Install dependencies

```bash
npm --prefix client install
npm --prefix server install
```

3. Create environment configuration

```bash
copy server\.env.example server\.env
```

4. Run backend (Terminal 1)

```bash
npm --prefix server run dev
```

5. Run frontend (Terminal 2)

```bash
npm --prefix client run dev
```

6. Open the app

- Frontend: http://localhost:3000
- API health check: http://localhost:5000/api/health

## Scripts

Client scripts:

- `npm --prefix client run dev`
- `npm --prefix client run build`
- `npm --prefix client run preview`

Server scripts:

- `npm --prefix server run dev`
- `npm --prefix server run start`

## Environment Variables

Server environment:

- `PORT` default is `5000`
- `JWT_SECRET` default fallback exists for local dev, but set your own value in `.env`

See `server/.env.example` for template values.

## API Overview

Base URL: `/api`

- `/auth`
- `/glucose`
- `/meals`
- `/medications`
- `/activities`
- `/insights`
- `/requests`
- `/appointments`
- `/notifications`
- `/notes`

## GitHub Standards Included

- Community health files: contributing, security, code of conduct
- Issue and PR templates
- CI workflow for install and build checks
- Repository license

## Deployment Notes

This is currently optimized for local development and demo workflows.

For production hardening, add:

- Real database and migrations
- Secure secret management
- Audit logging
- Input rate limiting and stricter validation
- End-to-end tests and monitoring

## Contributing

Pull requests are welcome. Please read `CONTRIBUTING.md` first.

## License

Released under the MIT License. See `LICENSE`.