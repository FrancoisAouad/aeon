#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# 01-roles.sh — Creates service accounts for every application service.
#
# Convention:
#   svc_{service}  — least-privilege role, owns only its own database/schema.
#   dba            — superuser (created by Docker via POSTGRES_USER).
#
# Passwords come from environment variables set in .env.postgres.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

psql -v ON_ERROR_STOP=1 \
     --username "$POSTGRES_USER" \
     --dbname   "$POSTGRES_DB"   \
<<-SQL

    -- ── aeon-backend service account ────────────────────────────────────────
    CREATE USER svc_backend
        WITH PASSWORD '${SVC_BACKEND_PASSWORD:-changeme}'
        CREATEDB
        CONNECTION LIMIT 100;

    COMMENT ON ROLE svc_backend IS
        'Service account for aeon-backend. Owns aeon_backend / backend schema.';

    -- ── aeon-chatbot service account ────────────────────────────────────────
    CREATE USER svc_chatbot
        WITH PASSWORD '${SVC_CHATBOT_PASSWORD:-changeme}'
        CREATEDB
        CONNECTION LIMIT 100;

    COMMENT ON ROLE svc_chatbot IS
        'Service account for aeon-chatbot. Owns aeon_chatbot / chatbot schema.';

SQL
