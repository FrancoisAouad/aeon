BEGIN;

-- 1. 🧹 CLEAN START
-- Truncate tables to prevent ID conflicts and ensure a clean dashboard state
TRUNCATE "aeon"."Incident", "aeon"."Alarm", "aeon"."Inventory", "aeon"."ServiceAvailability" CASCADE;

-- 2. 📊 SERVICE AVAILABILITY (Matches your Prisma Schema + Client Relation)
INSERT INTO "aeon"."ServiceAvailability" ("id", "serviceName", "availability", "periodStart", "periodEnd", "clientId", "createdAt", "updatedAt") VALUES
(gen_random_uuid(), 'API Gateway',           99.985, NOW() - interval '30 days', NOW(), 'c-01', NOW(), NOW()),
(gen_random_uuid(), 'Auth Service',          99.851, NOW() - interval '30 days', NOW(), 'c-01', NOW(), NOW()),
(gen_random_uuid(), 'Database Main',         99.992, NOW() - interval '30 days', NOW(), 'c-02', NOW(), NOW()),
(gen_random_uuid(), 'External Integrations', 99.507, NOW() - interval '30 days', NOW(), 'c-03', NOW(), NOW()),
(gen_random_uuid(), 'Queue Service (SQS)',    99.998, NOW() - interval '30 days', NOW(), 'c-01', NOW(), NOW()),
(gen_random_uuid(), 'Notifications API',     99.910, NOW() - interval '30 days', NOW(), 'c-04', NOW(), NOW()),
(gen_random_uuid(), 'Data Processing',       99.650, NOW() - interval '30 days', NOW(), 'c-02', NOW(), NOW()),
(gen_random_uuid(), 'CDN/Cache',             99.999, NOW() - interval '30 days', NOW(), 'c-01', NOW(), NOW());

-- 3. 🚨 ALARMS (Pie Chart Data)
INSERT INTO "aeon"."Alarm" ("id", "alarmName", "metricName", "state", "threshold", "awsAccountId", "clientId", "instance", "status", "severity", "createdAt", "lastUpdated") VALUES
(gen_random_uuid(), 'core-api-health',     'HealthCheck',          'OK',                '1',              '123456789', 'c-01', 'api-prod',    'Enabled', 'INFO',     NOW(), NOW()),
(gen_random_uuid(), 'db-cpu-heavy',        'CPUUtilization',       'ALARM',             '> 90%',          '123456789', 'c-01', 'db-prod',     'Enabled', 'CRITICAL', NOW(), NOW()),
(gen_random_uuid(), 's3-leak-warn',        'BucketPolicyChange',   'ALARM',             'Any',            '123456789', 'c-03', 's3-nova',     'Enabled', 'WARNING',  NOW(), NOW()),
(gen_random_uuid(), 'maint-window-01',     'SystemUpdate',         'MAINTENANCE',       'N/A',            '123456789', 'c-04', 'patch-node',  'Enabled', 'INFO',     NOW(), NOW()),
(gen_random_uuid(), 'stale-sensor-data',   'Heartbeat',            'INSUFFICIENT_DATA', 'N/A',            '123456789', 'c-05', 'sensor-09',   'Enabled', 'WARNING',  NOW(), NOW());

-- 4. 📈 INCIDENTS (Trend Line Chart & KPI Counters)
INSERT INTO "aeon"."Incident" ("id", "title", "description", "severity", "status", "type", "clientId", "environmentId", "createdAt", "updatedAt") VALUES
(gen_random_uuid(), 'Memory Leak',      'Node alpha crash',      'CRITICAL', 'CLOSED',       'CRITICAL', 'c-01', 'env-core-01-prd', NOW() - interval '21 days', NOW()),
(gen_random_uuid(), 'Cert Expiry',      'SSL renewal needed',    'WARNING',  'CLOSED',       'WARNING',  'c-02', 'env-auth-04-prd', NOW() - interval '20 days', NOW()),
(gen_random_uuid(), 'Database Deadlock', 'Contention on table',  'CRITICAL', 'OPEN',         'CRITICAL', 'c-01', 'env-core-01-prd', NOW() - interval '2 days',  NOW()),
(gen_random_uuid(), 'Log Buffer Full',  'Elasticsearch lag',     'WARNING',  'ACKNOWLEDGED', 'WARNING',  'c-03', 'env-core-03-prd', NOW() - interval '1 day',   NOW());

-- 5. 📦 INVENTORY (Cloud Spend / Asset Value KPI)
INSERT INTO "aeon"."Inventory" ("id", "sku", "name", "quantity", "category", "unitPrice", "inventoryStatus", "createdAt", "updatedAt") VALUES
(gen_random_uuid(), 'HW-SRV-001', 'Gen11 Compute Node',      10, 'Hardware',    5500.00, 'In Stock', NOW(), NOW()),
(gen_random_uuid(), 'SW-OS-WIN',  'Windows Server 2022',      4, 'Software',    4200.00, 'In Stock', NOW(), NOW()),
(gen_random_uuid(), 'PR-MON-027', 'Dell 27" 4K Monitor',     10, 'Peripherals',  650.00, 'In Stock', NOW(), NOW());

COMMIT;