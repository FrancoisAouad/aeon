#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# 03-extensions.sh — Installs extensions into each service database.
# All extensions here are part of postgresql-contrib, bundled with postgres:18.
# pg_stat_statements requires shared_preload_libraries (set in compose command).
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

# ── aeon_backend ──────────────────────────────────────────────────────────────

psql -v ON_ERROR_STOP=1 \
     --username "$POSTGRES_USER" \
     --dbname   "aeon_backend"   \
<<-SQL
    CREATE EXTENSION IF NOT EXISTS btree_gin;
    CREATE EXTENSION IF NOT EXISTS btree_gist;
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    CREATE EXTENSION IF NOT EXISTS pg_trgm;
    CREATE EXTENSION IF NOT EXISTS plpgsql;
    CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
SQL

# ── aeon_chatbot ──────────────────────────────────────────────────────────────

psql -v ON_ERROR_STOP=1 \
     --username "$POSTGRES_USER" \
     --dbname   "aeon_chatbot"   \
<<-SQL
    CREATE EXTENSION IF NOT EXISTS btree_gin;
    CREATE EXTENSION IF NOT EXISTS btree_gist;
    CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
    CREATE EXTENSION IF NOT EXISTS pgcrypto;
    CREATE EXTENSION IF NOT EXISTS pg_trgm;
    CREATE EXTENSION IF NOT EXISTS plpgsql;
    CREATE EXTENSION IF NOT EXISTS pg_stat_statements;
SQL