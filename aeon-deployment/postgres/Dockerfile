FROM postgres:18

# All required extensions (btree_gin, btree_gist, uuid-ossp, pgcrypto,
# pg_trgm, plpgsql, pg_stat_statements) are already in postgresql-contrib
# which is bundled with the official postgres image. No extra packages needed.

COPY --chmod=755 initdb/ /docker-entrypoint-initdb.d/