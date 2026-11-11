# syntax=docker/dockerfile:1
# Minishift auto-scheduler — FastAPI + OR-Tools CP-SAT.
# Build from this dir: docker build -t minishift-scheduler .

# ---- Development stage (auto-reload) ----
FROM python:3.15-slim AS development

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

EXPOSE 3081
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "3081", "--reload"]

# ---- Production stage ----
FROM python:3.15-slim AS production

WORKDIR /app

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

# curl for healthcheck
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Non-root user
RUN useradd --create-home --uid 1000 appuser
COPY --chown=appuser:appuser . .
USER appuser

EXPOSE 3081

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD curl -fsS http://127.0.0.1:3081/health || exit 1

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "3081"]