# FinTrack Monorepo

A full-stack monorepo for the FinTrack (Finansal ve Mali İşlemleri Takip) system. The workspace includes:

- apps/backend: Express + Prisma API server (TypeScript)
- apps/frontend: Next.js frontend (TypeScript, Chakra UI, React Query)
- packages/shared: Shared TypeScript utilities and types

## Prerequisites
- Node.js >= 18
- npm >= 9 (or your preferred package manager)
- Docker + Docker Compose (for Postgres/MinIO)

## Getting Started

1. Copy environment file

```
cp .env.example .env
```

2. Start infrastructure (PostgreSQL and optional MinIO)

```
docker compose up -d
```

3. Install dependencies (in the future; scaffolding includes scripts/configs)

```
npm install
```

4. Backend
- Development: `npm run -w @fintrack/backend dev`
- Build: `npm run -w @fintrack/backend build`
- Start (after build): `npm run -w @fintrack/backend start`
- Health endpoint: `GET http://localhost:4000/health`

5. Frontend
- Development: `npm run -w @fintrack/frontend dev`
- Build: `npm run -w @fintrack/frontend build`
- Start (after build): `npm run -w @fintrack/frontend start`

6. Tests
- Backend unit tests: `npm run -w @fintrack/backend test`
- Frontend unit tests: `npm run -w @fintrack/frontend test`
- Frontend e2e tests (Playwright): `npm run -w @fintrack/frontend test:e2e`

## Project Structure

```
.
├── apps
│   ├── backend
│   │   ├── prisma
│   │   └── src
│   └── frontend
│       └── src
├── packages
│   └── shared
├── docker-compose.yml
├── tsconfig.base.json
├── tsconfig.json
└── .github/workflows/ci.yml
```

## TypeScript Project References
- packages/shared is referenced by apps/backend
- Path alias: `@shared/*` → `packages/shared/src/*`

## Linting and Formatting
- ESLint config at repo root (`.eslintrc.cjs`)
- Prettier config at repo root (`.prettierrc.json`)

## Environment Variables
- DATABASE_URL for Prisma/PostgreSQL
- NEXT_PUBLIC_API_URL for the frontend to reach the backend

See `.env.example` for defaults.

## Notes
This repository is scaffolded. Install dependencies to run apps locally. Extend the validation, error handling, and testing as features evolve.
