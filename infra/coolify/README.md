# Coolify Production Setup (Guide)

This repo is a monorepo. In Coolify you will typically deploy **each app/service as its own application** and attach domains.

## 1) Required managed services (Coolify resources)

Create resources (or use your existing ones):
- Postgres 16 (persistent volume)
- Redis 7 (persistent volume if using AOF)
- MinIO (persistent volume) + access keys
- (Optional) Meilisearch (persistent volume)

## 2) Deploy applications

Create these applications from this Git repo:

- `services/api`
  - Build command: `npm ci`
  - Start command: `npm run start:prod -w services/api`
  - Port: `8000`
  - Healthcheck: `/` (later `/health`)

- `services/api` (worker)
  - Build command: `npm ci`
  - Start command: `npm run start:worker:prod -w services/api`
  - No public domain required

- `services/kyc`
  - Dockerfile: `services/kyc/Dockerfile`
  - Port: `8001`
  - Healthcheck: `/health`

- `apps/web`
  - Build: `npm ci && npm run build -w apps/web`
  - Start: `npm run start -w apps/web`
  - Port: `3000`
  - Domain: `dubaimatcher.com`

- `apps/admin`
  - Build: `npm ci && npm run build -w apps/admin`
  - Start: `npm run start -w apps/admin`
  - Port: `3001` (configure in app)
  - Domain: `admin.dubaimatcher.com`

## 3) Secrets / ENV

See `infra/coolify/env.example`.

Minimum:
- `DATABASE_URL`
- `REDIS_URL`
- `MINIO_ENDPOINT`, `MINIO_ACCESS_KEY`, `MINIO_SECRET_KEY`
- `JWT_PRIVATE_KEY`, `JWT_PUBLIC_KEY` (later)
- `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`

## 4) Storage & backups

- Postgres: daily backup + offsite.
- MinIO: lifecycle rules + encrypted volumes + offsite backup.

## 5) TLS

Attach domains in Coolify and enable automatic TLS.

