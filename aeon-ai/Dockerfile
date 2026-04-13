FROM python:3.12-slim AS builder

WORKDIR /build

RUN apt-get update && apt-get install -y --no-install-recommends \
        build-essential \
        libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .

RUN pip install --upgrade pip \
 && pip install --prefix=/install --no-cache-dir -r requirements.txt

FROM python:3.12-slim AS runtime

RUN apt-get update && apt-get install -y --no-install-recommends \
        libpq5 \
        curl \
    && rm -rf /var/lib/apt/lists/*

RUN groupadd --gid 1001 aeon \
 && useradd  --uid 1001 --gid aeon --shell /bin/bash --create-home aeon

COPY --from=builder /install /usr/local

WORKDIR /app
COPY --chown=aeon:aeon . .

USER aeon

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONPATH=/app \
    HOST=0.0.0.0 \
    PORT=8000 \
    LOG_LEVEL=info \
    PYTHONFAULTHANDLER=1

EXPOSE ${PORT}

HEALTHCHECK --interval=30s --timeout=10s --start-period=20s --retries=3 \
    CMD curl -f http://localhost:${PORT}/health || exit 1


CMD ["sh", "-c", \
     "uvicorn app.main:app \
        --host ${HOST} \
        --port ${PORT} \
        --log-level ${LOG_LEVEL} \
        --no-access-log \
        --proxy-headers \
        --forwarded-allow-ips '*'"]