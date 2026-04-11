-- ==============================================================================
-- AEON BACKEND: MASTER POSTGRESQL EXTENSION SCRIPT
-- Run this entire script to initialize your SaaS database extensions.
-- The "IF NOT EXISTS" clause makes this safe to run multiple times.
-- ==============================================================================

-- 1. BASE LANGUAGES & PROFILING (Currently Active)
CREATE EXTENSION IF NOT EXISTS plpgsql;
CREATE EXTENSION IF NOT EXISTS pg_stat_statements;

-- 2. TEXT SEARCH (Currently Active)
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 3. SECURITY & UUIDs (Run these today)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 4. ADVANCED INDEXING (Run these today for your 400k+ row tables)
CREATE EXTENSION IF NOT EXISTS btree_gin;
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ==============================================================================
-- ⚠️ ENTERPRISE EXTENSIONS 
-- These require updating your Docker image/config before they will work. 
-- Uncomment and run these ONLY AFTER your Docker infrastructure is updated.
-- ==============================================================================

-- 5. AUTOMATED DATABASE CRON JOBS (Requires pg_cron in shared_preload_libraries)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- 6. MASSIVE TABLE PARTITIONING (Requires pg_partman compiled in Docker)
CREATE EXTENSION IF NOT EXISTS pg_partman;