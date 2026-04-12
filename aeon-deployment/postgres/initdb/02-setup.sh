#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# 02-setup.sh — Configures both service databases.
#
# aeon_backend  — created by Docker (POSTGRES_DB). We transfer ownership and
#                 create the aeon schema.
# aeon_chatbot  — created here. Same pattern applied.
#
# Each service role:
#   - Owns its database and schema
#   - Has search_path set so SQL never needs to qualify object names
#   - Default privileges cover all future tables/sequences/functions
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

# ── aeon_backend ──────────────────────────────────────────────────────────────
# Docker created this DB owned by dba. Hand it to svc_backend.

psql -v ON_ERROR_STOP=1 \
     --username "$POSTGRES_USER" \
     --dbname   "aeon_backend"   \
<<-SQL

    ALTER DATABASE aeon_backend OWNER TO svc_backend;

    CREATE SCHEMA IF NOT EXISTS aeon AUTHORIZATION svc_backend;

    GRANT ALL PRIVILEGES ON DATABASE aeon_backend TO svc_backend;
    GRANT ALL ON SCHEMA aeon TO svc_backend;

    ALTER ROLE svc_backend SET search_path TO aeon, public;

    ALTER DEFAULT PRIVILEGES FOR ROLE svc_backend IN SCHEMA aeon
        GRANT ALL ON TABLES    TO svc_backend;
    ALTER DEFAULT PRIVILEGES FOR ROLE svc_backend IN SCHEMA aeon
        GRANT ALL ON SEQUENCES TO svc_backend;
    ALTER DEFAULT PRIVILEGES FOR ROLE svc_backend IN SCHEMA aeon
        GRANT ALL ON FUNCTIONS TO svc_backend;

SQL

# ── aeon_chatbot ──────────────────────────────────────────────────────────────
# CREATE DATABASE must run outside a transaction block, so it gets its own
# psql call against aeon_backend before we connect to the new DB.

psql -v ON_ERROR_STOP=1 \
     --username "$POSTGRES_USER" \
     --dbname   "aeon_backend"   \
<<-SQL
    CREATE DATABASE aeon_chatbot OWNER svc_chatbot;
SQL

psql -v ON_ERROR_STOP=1 \
     --username "$POSTGRES_USER" \
     --dbname   "aeon_chatbot"   \
<<-SQL

    CREATE SCHEMA IF NOT EXISTS chatbot AUTHORIZATION svc_chatbot;

    GRANT ALL PRIVILEGES ON DATABASE aeon_chatbot TO svc_chatbot;
    GRANT ALL ON SCHEMA chatbot TO svc_chatbot;

    ALTER ROLE svc_chatbot SET search_path TO chatbot, public;

    ALTER DEFAULT PRIVILEGES FOR ROLE svc_chatbot IN SCHEMA chatbot
        GRANT ALL ON TABLES    TO svc_chatbot;
    ALTER DEFAULT PRIVILEGES FOR ROLE svc_chatbot IN SCHEMA chatbot
        GRANT ALL ON SEQUENCES TO svc_chatbot;
    ALTER DEFAULT PRIVILEGES FOR ROLE svc_chatbot IN SCHEMA chatbot
        GRANT ALL ON FUNCTIONS TO svc_chatbot;

SQL
