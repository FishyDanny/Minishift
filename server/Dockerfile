# syntax=docker/dockerfile:1
# Minishift backend — Node 20, multi-stage.
# Build from repo root: docker build -f ./server/Dockerfile -t minishift-backend .

# ---- Development stage (hot reload) ----
FROM node:20-alpine AS development

WORKDIR /app

# Copy shared types + server manifest first for layer caching
COPY shared ./shared
COPY server/package*.json server/tsconfig.json ./server/

WORKDIR /app/server
RUN npm install

# Source mounted via compose; copy here for stand-alone builds
COPY server ./

# Schema files, applied on boot by utils/migrate.ts.
WORKDIR /app
COPY db ./db
WORKDIR /app/server

EXPOSE 3080
CMD ["npm", "run", "dev"]

# ---- Builder stage (compile TypeScript) ----
FROM node:20-alpine AS builder

WORKDIR /app

COPY shared ./shared
COPY server/package*.json server/tsconfig.json ./server/

WORKDIR /app/server
RUN npm ci

COPY server ./

# tsconfig outDir=dist with ../shared in include → rootDir = repo root
# → output lands at dist/server/src/... and dist/shared/...
RUN npm run build

# ---- Production stage ----
FROM node:20-alpine AS production

# dumb-init for proper PID 1 / signal handling
RUN apk add --no-cache dumb-init curl

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3080

# Production deps only
COPY server/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Built artifacts from builder
COPY --from=builder /app/server/dist ./dist

# Schema files. The server applies these on boot (utils/migrate.ts) — the
# managed-database deploy has no separate migration step.
COPY db ./db

# Uploaded HR documents with the default local storage driver (#86). Owned by
# the node user so it can write; mount a volume here to keep the files when
# the container is replaced, or use STORAGE_DRIVER=s3.
ENV STORAGE_DIR=/app/storage
RUN mkdir -p /app/storage && chown node:node /app/storage

# Run as the non-root node user (provided by node:alpine)
USER node

EXPOSE 3080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD curl -fsS http://127.0.0.1:${PORT}/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "dist/server/src/app.js"]