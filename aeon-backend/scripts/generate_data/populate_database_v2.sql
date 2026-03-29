BEGIN;

-- 1. Purge existing records for a fresh state (Cascading handles Prisma's relations)
TRUNCATE 
  "aeon"."Client", 
  "aeon"."Inventory", 
  "aeon"."Release", 
  "aeon"."Product", 
  "aeon"."Environment",
  "aeon"."Resource",
  "aeon"."Alarm",
  "aeon"."Incident"
RESTART IDENTITY CASCADE;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. PRODUCTS & RELEASES (Unchanged)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO "aeon"."Product" ("id", "name", "version", "status", "updatedAt") VALUES
('p-core-api',      'Aeon Core API Gateway',     '3.4.2',     'Released',       NOW()),
('p-auth-srv',      'Identity & Access Manager', '2.1.0-rc',  'Code Freeze',    NOW()),
('p-solaire-ui',    'Solaire Management Console','1.15.4',    'In Development', NOW()),
('p-zenith-node',   'Zenith Edge Compute Node',  '0.9.8-rc',  'In Development', NOW()),
('p-nebula-mesh',   'Nebula Service Mesh',       '4.2.1',     'Released',       NOW()),
('p-titan-db',      'Titan Global Datastore',    '6.0.2',     'Released',       NOW()),
('p-void-shield',   'Void WAF & DDoS Shield',    '12.3.1',    'Released',       NOW()),
('p-pulse-obs',     'Pulse Observability Hub',   '2.4.0',     'Released',       NOW()),
('p-flux-cdn',      'Flux Content Delivery',     '1.0.5',     'In Development', NOW()),
('p-chrono-logs',   'Chrono Audit Logging',      '8.2.1',     'Released',       NOW());

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. CLIENTS (Keeping all 40, but will only map specific ones)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO "aeon"."Client" ("id", "name", "updatedAt") VALUES
('c-01', 'Astra Dynamics', NOW()), ('c-02', 'Zenith Systems', NOW()), ('c-03', 'NovaCore Labs', NOW()), 
('c-04', 'Quantum Forge', NOW()), ('c-05', 'EchoLogic', NOW()), ('c-06', 'Nexus Point', NOW()), 
('c-07', 'CyberForge', NOW()), ('c-08', 'PixelPerfect', NOW()), ('c-09', 'DataNexus', NOW()), 
('c-10', 'CloudCrafter', NOW()), ('c-11', 'InnoVision', NOW()), ('c-12', 'MetaMorph', NOW()), 
('c-13', 'AstroLabs', NOW()), ('c-14', 'Veridian IT', NOW()), ('c-15', 'Kyro Digital', NOW()), 
('c-16', 'Synaptix', NOW()), ('c-17', 'Lumina Group', NOW()), ('c-18', 'OptiGen', NOW()), 
('c-19', 'Zephyr Tech', NOW()), ('c-20', 'Elevia Global', NOW()), ('c-21', 'Arcana Data', NOW()), 
('c-22', 'Chronos Soft', NOW()), ('c-23', 'Altius Cloud', NOW()), ('c-24', 'Fluxion', NOW()), 
('c-25', 'Cygnus Security', NOW()), ('c-26', 'Torquon', NOW()), ('c-27', 'Fathomix', NOW()), 
('c-28', 'SwiftGrid', NOW()), ('c-29', 'ByteFlow', NOW()), ('c-30', 'Looply', NOW()), 
('c-31', 'ClickWise', NOW()), ('c-32', 'PlugSpark', NOW()), ('c-33', 'PixelPulse', NOW()), 
('c-34', 'DashKit', NOW()), ('c-35', 'SyncSphere', NOW()), ('c-36', 'MindFlow', NOW()), 
('c-37', 'VibeVolt', NOW()), ('c-38', 'DataDart', NOW()), ('c-39', 'GlidePath', NOW()), 
('c-40', 'OrbitNow', NOW());

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. ENVIRONMENTS (Deterministic Explicit Mapping)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO "aeon"."Environment" ("id", "name", "type", "release", "upgradeDate", "region", "clientId", "productId", "updatedAt") VALUES
-- EDGE CASE 1: Mixed Health (p-core-api)
('env-core-01-prd', 'Production', 'EKS Cluster',      '3.4.2', '2026-03-15', 'us-east-1',    'c-01', 'p-core-api', NOW()),
('env-core-01-uat', 'Staging',    'EC2 Auto-Scaling', '3.4.2', '2026-03-20', 'us-east-1',    'c-01', 'p-core-api', NOW()),
('env-core-02-prd', 'Production', 'EKS Cluster',      '3.4.2', '2026-03-10', 'eu-central-1', 'c-02', 'p-core-api', NOW()),
('env-core-03-prd', 'Mainnet',    'Fargate Stack',    '3.4.2', '2026-02-28', 'ap-south-1',   'c-03', 'p-core-api', NOW()),

-- EDGE CASE 2: Perfect Health (p-auth-srv)
('env-auth-04-prd', 'Production', 'Lambda / API GW',  '2.1.0', '2026-03-01', 'us-west-2',    'c-04', 'p-auth-srv', NOW()),
('env-auth-05-prd', 'Production', 'Lambda / API GW',  '2.1.0', '2026-03-01', 'eu-west-1',    'c-05', 'p-auth-srv', NOW()),

-- EDGE CASE 3: On Fire / Critical (p-titan-db)
('env-titan-06-prd', 'Primary DB', 'RDS Aurora',       '6.0.2', '2026-01-15', 'us-east-1',    'c-06', 'p-titan-db', NOW()),

-- EDGE CASE 4: Empty Environment (p-solaire-ui)
('env-sol-01-dev',  'Development', 'S3 / CloudFront',  '1.15.4','2026-03-25', 'global',       'c-01', 'p-solaire-ui', NOW());

-- Note: p-flux-cdn is intentionally skipped to test the "Empty Product" UI state.

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. RESOURCES (Fixed Statuses and Metadata)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO "aeon"."Resource" ("id", "serverName", "type", "compute", "storage", "ipAddress", "uptime", "status", "cost", "taskCount", "metadata", "environmentId") VALUES

-- c-01 (Astra Dynamics) -> p-core-api -> Production (1 Critical, 1 Healthy)
(gen_random_uuid(), 'API-Node-Alpha', 'EC2', 'c5.xlarge', '100 GB GP3', '10.0.1.10', '45 days', 'Healthy', 120.50, 450, '{"Kernel": "5.15.0"}', 'env-core-01-prd'),
(gen_random_uuid(), 'API-Node-Beta',  'EC2', 'c5.xlarge', '100 GB GP3', '10.0.1.11', '1 hour',  'Critical',120.50, 450, '{"Error": "OOM Killed"}', 'env-core-01-prd'),

-- c-01 (Astra Dynamics) -> p-core-api -> Staging (All Healthy)
(gen_random_uuid(), 'UAT-API-01', 'EC2', 't3.medium', '50 GB GP2',  '10.0.5.55', '12 days', 'Healthy', 45.00,  12,  '{"AutoScaling": true}', 'env-core-01-uat'),

-- c-02 (Zenith Systems) -> p-core-api -> Production (All Warning)
(gen_random_uuid(), 'Zen-Cache-01', 'ElastiCache', 'cache.r5.l', 'N/A', '172.16.0.5', '180 days', 'Warning', 340.00, 0, '{"Evictions": "High"}', 'env-core-02-prd'),
(gen_random_uuid(), 'Zen-Cache-02', 'ElastiCache', 'cache.r5.l', 'N/A', '172.16.0.6', '180 days', 'Warning', 340.00, 0, '{"Memory": "88%"}', 'env-core-02-prd'),

-- c-03 (NovaCore Labs) -> p-core-api -> Production (All Healthy)
(gen_random_uuid(), 'Nova-Fargate-A', 'ECS Task', '2 vCPU', 'Ephemeral', '10.10.1.5', '5 days', 'Healthy', 25.00, 1500, '{"Image": "v3.4.2"}', 'env-core-03-prd'),
(gen_random_uuid(), 'Nova-Fargate-B', 'ECS Task', '2 vCPU', 'Ephemeral', '10.10.1.6', '5 days', 'Healthy', 25.00, 1500, '{"Image": "v3.4.2"}', 'env-core-03-prd'),

-- c-04 & c-05 -> p-auth-srv -> Perfect Health Test
(gen_random_uuid(), 'Auth-Gateway', 'API GW', 'Serverless', 'N/A', 'api.quantum.io', '365 days', 'Healthy', 15.50, 8900, '{"WAF": "Enabled"}', 'env-auth-04-prd'),
(gen_random_uuid(), 'Auth-Gateway', 'API GW', 'Serverless', 'N/A', 'api.echologic.io','365 days', 'Healthy', 12.00, 4200, '{"WAF": "Enabled"}', 'env-auth-05-prd'),

-- c-06 (Nexus Point) -> p-titan-db -> All Critical Test
(gen_random_uuid(), 'DB-Writer-01', 'RDS Aurora', 'db.r6g.4xl', '5TB', 'rds.nexus.local', '2 mins', 'Critical', 850.00, 0, '{"Status": "Rebooting"}', 'env-titan-06-prd'),
(gen_random_uuid(), 'DB-Reader-01', 'RDS Aurora', 'db.r6g.4xl', '5TB', 'rds.nexus.local', '2 mins', 'Critical', 850.00, 0, '{"Status": "Disconnected"}', 'env-titan-06-prd');

-- Note: env-sol-01-dev intentionally gets NO resources inserted.

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. ALARMS & INCIDENTS (Explicitly mapped to the Critical/Warning resources)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO "aeon"."Alarm" ("id", "alarmName", "metricName", "state", "threshold", "awsAccountId", "clientId", "instance", "status", "severity", "createdAt", "lastUpdated") VALUES
(gen_random_uuid(), 'Astra-CPU-OOM',   'CPUUtilization', 'ALARM', '> 95% for 1 min', '111222333', 'c-01', 'API-Node-Beta', 'Enabled', 'CRITICAL', NOW(), NOW()),
(gen_random_uuid(), 'Zenith-Redis-Mem', 'FreeableMemory', 'ALARM', '< 100MB', '444555666', 'c-02', 'Zen-Cache-01', 'Enabled', 'WARNING', NOW(), NOW()),
(gen_random_uuid(), 'Nexus-DB-Crash',   'DatabaseConnections', 'ALARM', '0 for 5 mins', '777888999', 'c-06', 'DB-Writer-01', 'Enabled', 'CRITICAL', NOW(), NOW());

-- THE FIX: Added "updatedAt" to the column list and NOW() to the values
INSERT INTO "aeon"."Incident" ("id", "title", "description", "severity", "status", "type", "clientId", "environmentId", "createdAt", "updatedAt") VALUES
(gen_random_uuid(), 'API Node Beta Crash', 'OOM Killer terminated the primary API process.', 'CRITICAL', 'OPEN', 'CRITICAL', 'c-01', 'env-core-01-prd', NOW(), NOW()),
(gen_random_uuid(), 'High Cache Evictions', 'Redis cluster is running out of memory and evicting keys.', 'WARNING', 'ACKNOWLEDGED', 'WARNING', 'c-02', 'env-core-02-prd', NOW(), NOW()),
(gen_random_uuid(), 'Complete DB Outage', 'Primary database cluster is unreachable.', 'CRITICAL', 'OPEN', 'CRITICAL', 'c-06', 'env-titan-06-prd', NOW(), NOW());

COMMIT;

-- Insert the missing release histories for the products
INSERT INTO "aeon"."Release" ("id", "version", "type", "date", "status", "productId") VALUES
-- Aeon Core API Gateway (p-core-api)
(gen_random_uuid(), '3.4.2', 'Patch', 'Mar 15, 2026', 'Released', 'p-core-api'),
(gen_random_uuid(), '3.4.0', 'Minor', 'Feb 10, 2026', 'Released', 'p-core-api'),

-- Identity & Access Manager (p-auth-srv)
(gen_random_uuid(), '2.1.0-rc', 'Release Candidate', 'Mar 28, 2026', 'Code Freeze', 'p-auth-srv'),
(gen_random_uuid(), '2.0.5', 'Patch', 'Jan 15, 2026', 'Released', 'p-auth-srv'),

-- Solaire Management Console (p-solaire-ui)
(gen_random_uuid(), '1.15.4','Patch', 'Today',  'In Development', 'p-solaire-ui'),
(gen_random_uuid(), '1.15.0','Minor', 'Mar 01, 2026', 'Released', 'p-solaire-ui'),

-- Zenith Edge Compute Node (p-zenith-node)
(gen_random_uuid(), '0.9.8-rc', 'Beta', 'Today', 'In Development', 'p-zenith-node'),

-- Nebula Service Mesh (p-nebula-mesh)
(gen_random_uuid(), '4.2.1', 'Patch', 'Mar 01, 2026', 'Released', 'p-nebula-mesh'),

-- Titan Global Datastore (p-titan-db)
(gen_random_uuid(), '6.0.2', 'Patch', 'Jan 12, 2026', 'Released', 'p-titan-db'),
(gen_random_uuid(), '6.0.0', 'Major', 'Nov 05, 2025', 'Released', 'p-titan-db'),

-- Void WAF & DDoS Shield (p-void-shield)
(gen_random_uuid(), '12.3.1','Patch', 'Mar 10, 2026', 'Released', 'p-void-shield'),

-- Pulse Observability Hub (p-pulse-obs)
(gen_random_uuid(), '2.4.0', 'Minor', 'Mar 22, 2026', 'Released', 'p-pulse-obs'),

-- Flux Content Delivery (p-flux-cdn)
(gen_random_uuid(), '1.0.5', 'Patch', 'Today', 'In Development', 'p-flux-cdn'),
(gen_random_uuid(), '1.0.0', 'Major', 'Feb 10, 2026', 'Released', 'p-flux-cdn'),

-- Chrono Audit Logging (p-chrono-logs)
(gen_random_uuid(), '8.2.1', 'Patch', 'Mar 18, 2026', 'Released', 'p-chrono-logs');

COMMIT;