-- ============================================================
-- Aeon Backend — PostgreSQL Optimization Script
-- Run once against your database
-- ============================================================

-- 1. Extensions
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- 2. Trigram indexes for text search (LIKE '%term%' queries)

-- Alarm
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_alarm_name_trgm
  ON aeon."Alarm" USING gin ("alarmName" gin_trgm_ops);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_alarm_instance_trgm
  ON aeon."Alarm" USING gin ("instance" gin_trgm_ops);

-- Inventory
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_inventory_name_trgm
  ON aeon."Inventory" USING gin ("name" gin_trgm_ops);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_inventory_sku_trgm
  ON aeon."Inventory" USING gin ("sku" gin_trgm_ops);

-- Incident
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_incident_title_trgm
  ON aeon."Incident" USING gin ("title" gin_trgm_ops);

-- Resource
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_resource_servername_trgm
  ON aeon."Resource" USING gin ("serverName" gin_trgm_ops);

-- Client
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_client_name_trgm
  ON aeon."Client" USING gin ("name" gin_trgm_ops);

-- Product
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_product_name_trgm
  ON aeon."Product" USING gin ("name" gin_trgm_ops);

-- Environment
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_environment_name_trgm
  ON aeon."Environment" USING gin ("name" gin_trgm_ops);

-- User
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_username_trgm
  ON aeon."User" USING gin ("username" gin_trgm_ops);

CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_user_email_trgm
  ON aeon."User" USING gin ("email" gin_trgm_ops);

-- 3. Autovacuum tuning for accurate estimated counts
ALTER TABLE aeon."Alarm" SET (autovacuum_analyze_scale_factor = 0.02);
ALTER TABLE aeon."Inventory" SET (autovacuum_analyze_scale_factor = 0.02);
ALTER TABLE aeon."Incident" SET (autovacuum_analyze_scale_factor = 0.02);
ALTER TABLE aeon."Resource" SET (autovacuum_analyze_scale_factor = 0.02);
ALTER TABLE aeon."Client" SET (autovacuum_analyze_scale_factor = 0.02);
ALTER TABLE aeon."Product" SET (autovacuum_analyze_scale_factor = 0.02);
ALTER TABLE aeon."Environment" SET (autovacuum_analyze_scale_factor = 0.02);

-- 4. Refresh statistics
ANALYZE aeon."Alarm";
ANALYZE aeon."Inventory";
ANALYZE aeon."Incident";
ANALYZE aeon."Resource";
ANALYZE aeon."Client";
ANALYZE aeon."Product";
ANALYZE aeon."Environment";
ANALYZE aeon."User";