FROM node:22-alpine AS base

WORKDIR /repo

# Install root deps (workspaces) for api build/run
COPY package.json package-lock.json ./
COPY services/api/package.json ./services/api/package.json

RUN npm ci

COPY services/api ./services/api

WORKDIR /repo/services/api
EXPOSE 8000

CMD ["npm", "run", "start:dev"]

