# Smart Campus

A full-stack university management platform with a React + TypeScript frontend and an Express + Prisma backend.

## Tech Stack

- Frontend: React, TypeScript, Vite
- Backend: Express, TypeScript, Prisma Client, JWT auth, Zod validation
- Database: PostgreSQL (Supabase / Render managed)

## Local Development

Install dependencies:

```bash
npm run install:all
```

Generate Prisma Client:

```bash
npm run prisma:generate
```

Run frontend and backend together:

```bash
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:4000/api/v1`
- Health check: `http://localhost:4000/health`

For LAN/device testing, bind the Vite dev server to all interfaces:

```bash
npm run dev:host
```

## Build

```bash
npm run build
```

This builds:

- Frontend: `frontend/dist`
- Backend: `backend/dist`

## Single-Host Server Run

After `npm run build`, run the backend as the only server and let it serve the built frontend:

```bash
npm run start:server
```

Default URL:

- App and API on one host: `http://localhost:4000`
- API base from the browser: `/api/v1`

## Deploy to Render

This project includes a `render.yaml` for one-click deployment:

1. Push the repo to GitHub.
2. Go to [Render Dashboard](https://dashboard.render.com) → **New** → **Blueprint**.
3. Select the repo — Render reads `render.yaml` and provisions the web service + PostgreSQL DB automatically.
4. The build command installs deps and builds both frontend and backend.
5. The start command runs Prisma migrations then launches the server.

### Manual Deploy

Set these environment variables on your host:

```env
NODE_ENV=production
PORT=4000
HOST=0.0.0.0
DATABASE_URL="postgresql://user:password@host:5432/database?sslmode=require"
JWT_SECRET="replace-with-a-long-random-secret-at-least-32-chars"
CORS_ORIGIN="*"
SERVE_FRONTEND=true
FRONTEND_DIST_PATH="../frontend/dist"
TRUST_PROXY=true
```

Build and start:

```bash
npm run install:all
npm run build
npm run deploy:migrate   # runs prisma migrate deploy
npm run start:server
```

If the frontend is hosted separately (e.g. Vercel), set before building the frontend:

```env
VITE_API_BASE_URL="https://api.your-domain.com/api/v1"
```

## Demo Logins

Seeded credentials:

- Admin: `admin@university.edu` / `admin123`
- Teacher: `rajesh.k@university.edu` / `teacher123`
- Student: `rahul@university.edu` / `student123`

The login page shows role demo buttons when `VITE_SHOW_DEMO_LOGINS=true` is set before building the frontend.

## Useful Scripts

- `npm run dev` — start Vite and backend API locally
- `npm run dev:host` — start local dev servers with frontend bound to `0.0.0.0`
- `npm run build` — build frontend and backend
- `npm run start` — run backend API from `backend/dist`
- `npm run start:server` — run backend and serve `frontend/dist`
- `npm run deploy:migrate` — run Prisma migrations against production DB
- `npm --prefix backend test` - access-control and API error regression tests
- `npm run seed:backend` — reset and reseed the configured database (destructive; development only)

## Production setup and feature status

The campus UI uses a shared Forest & Ivory palette, responsive navigation, and page-level lazy loading. See [project review](docs/PROJECT_REVIEW.md) for implemented fixes and remaining work.

- Demo workspaces are available in development. Production previews require `VITE_SHOW_DEMO_LOGINS=true` at build time and are explicitly labeled as sample data. Failed real logins never enter a demo session.
- Assignments, grades, fees, and admissions currently have **demo-only storage**. Their real-account routes display an unavailable state and are omitted from navigation until backend services are implemented. Demo payments do not process money.
- Production CORS accepts the same origin and exact origins listed in `CORS_ORIGIN`. A wildcard only permits arbitrary origins during development. For a separate frontend host, set its exact HTTPS origin, and use `REFRESH_COOKIE_SAME_SITE=none` only if the deployment needs cross-site cookies. The single-host default is `lax`.
- Deployments no longer seed or reset the administrator automatically. To create the first administrator, supply `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters in the backend environment, then run `npm --prefix backend run seed:admin` once. Existing users and passwords are left unchanged. Sign in using the full email address. Never commit these credentials.
- No database migration or live account modification is required by the UI update.

## AWS hosting

The AWS deployment and GitHub release workflow are documented in [docs/AWS_DEPLOYMENT.md](docs/AWS_DEPLOYMENT.md). Production uses one HTTPS origin, a private PostgreSQL container, and secrets stored only on the server. AWS Free plan credits expire; see the deployment guide before provisioning.
