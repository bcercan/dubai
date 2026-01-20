# Infra

## Local (dev)

Start required infra services:

```bash
docker compose -f infra/docker-compose.dev.yml up -d
```

Services:
- Postgres: `localhost:5432`
- Redis: `localhost:6379`
- MinIO: `localhost:9000` (console `localhost:9001`)
- Meilisearch: `localhost:7700`
- KYC service: `localhost:8001/health`

