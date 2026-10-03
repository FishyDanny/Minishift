# syntax=docker/dockerfile:1
# Minishift frontend — Vite build on Node 20, nginx serve.
# Build from repo root: docker build -f ./client/Dockerfile -t minishift-client .

# ---- Development stage (Vite dev server with hot reload) ----
FROM node:20-alpine AS development

WORKDIR /app

COPY shared ./shared
COPY client/package*.json ./client/

WORKDIR /app/client
RUN npm install

COPY client ./

ARG REACT_APP_BACKEND_URL=http://localhost:3080
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL
# Bind mounts from Windows and macOS hosts deliver no file events, so the dev
# server polls (read in vite.config.ts).
ENV CHOKIDAR_USEPOLLING=true

EXPOSE 3000
CMD ["npm", "start"]

# ---- Builder stage (typecheck, then vite build into client/build) ----
FROM node:20-alpine AS builder

WORKDIR /app

COPY shared ./shared
COPY client/package*.json ./client/

WORKDIR /app/client
RUN npm ci

COPY client ./

# REACT_APP_* names kept from Create React App: vite.config.ts accepts the
# prefix, so existing build args work unchanged. Vite inlines them at build.
ARG REACT_APP_BACKEND_URL=http://localhost:3080
ENV REACT_APP_BACKEND_URL=$REACT_APP_BACKEND_URL
# Free early access unless the build passes REACT_APP_EARLY_ACCESS=false (see
# src/earlyAccess.ts). Baked in here: changing it means rebuilding the image.
ARG REACT_APP_EARLY_ACCESS=
ENV REACT_APP_EARLY_ACCESS=$REACT_APP_EARLY_ACCESS

RUN npm run build

# ---- Production stage (nginx) ----
FROM nginx:1.31-alpine AS production

# Replace default site config with SPA-aware config
COPY client/nginx.conf /etc/nginx/conf.d/default.conf
COPY client/nginx-security-headers.conf /etc/nginx/snippets/security-headers.conf

# Built static assets
COPY --from=builder /app/client/build /usr/share/nginx/html

# nginx alpine image already runs as non-root by default for the worker;
# keep master as root (port 80) but drop privileges for workers (in nginx.conf).
# For port 80 binding in restricted runtimes, listen 8080 in nginx.conf is an option.

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null 2>&1 || exit 1

CMD ["nginx", "-g", "daemon off;"]