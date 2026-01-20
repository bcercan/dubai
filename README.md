# DubaiMatcher

Monorepo (npm workspaces):

- `apps/web` - Next.js web app
- `apps/admin` - Next.js admin panel
- `apps/mobile` - React Native (Expo)
- `services/api` - NestJS API (Postgres/Redis/WS)
- `services/kyc` - FastAPI KYC service (self-host CV/ML pipeline)
- `packages/*` - shared packages (types, ui)

## Local dev (Windows)

Prereqs:
- Node.js 22+
- Docker Desktop

Start infra (to be added):
- `infra/docker-compose.dev.yml`

