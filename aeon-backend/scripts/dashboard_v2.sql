BEGIN;

-- 1. 🧹 CLEAN START
TRUNCATE 
  "aeon"."Incident", 
  "aeon"."Alarm", 
  "aeon"."Resource", 
  "aeon"."ServiceAvailability" 
RESTART IDENTITY CASCADE;

-- 2. 📊 SERVICE AVAILABILITY (Exact values from SERVICE_AVAILABILITY_DATA)
INSERT INTO "aeon"."ServiceAvailability" ("id", "serviceName", "availability", "periodStart", "periodEnd", "clientId", "updatedAt") VALUES
(gen_random_uuid(), 'API Gateway',           99.985, NOW() - interval '30 days', NOW(), 'c-01', NOW()),
(gen_random_uuid(), 'Auth Service',          99.851, NOW() - interval '30 days', NOW(), 'c-01', NOW()),
(gen_random_uuid(), 'Database Main',         99.992, NOW() - interval '30 days', NOW(), 'c-01', NOW()),
(gen_random_uuid(), 'External Integrations', 99.507, NOW() - interval '30 days', NOW(), 'c-01', NOW()),
(gen_random_uuid(), 'Queue Service (SQS)',    99.998, NOW() - interval '30 days', NOW(), 'c-01', NOW()),
(gen_random_uuid(), 'Notifications API',     99.910, NOW() - interval '30 days', NOW(), 'c-01', NOW()),
(gen_random_uuid(), 'Data Processing',       99.650, NOW() - interval '30 days', NOW(), 'c-01', NOW()),
(gen_random_uuid(), 'CDN/Cache',             99.999, NOW() - interval '30 days', NOW(), 'c-01', NOW());

-- 3. 🚨 ALARM DISTRIBUTION (Matching ALARM_DISTRIBUTION_DATA counts)
-- We use generate_series to insert the exact number of rows required for the API group-by counts
INSERT INTO "aeon"."Alarm" ("id", "alarmName", "metricName", "state", "threshold", "awsAccountId", "clientId", "instance", "status", "severity", "createdAt", "lastUpdated")
SELECT gen_random_uuid(), 'alarm-ok-' || i, 'Health', 'OK', '1', '12345', 'c-01', 'inst', 'Enabled', 'INFO', NOW(), NOW() FROM generate_series(1, 380) s(i);

INSERT INTO "aeon"."Alarm" ("id", "alarmName", "metricName", "state", "threshold", "awsAccountId", "clientId", "instance", "status", "severity", "createdAt", "lastUpdated")
SELECT gen_random_uuid(), 'alarm-crit-' || i, 'CPU', 'ALARM', '90', '12345', 'c-01', 'inst', 'Enabled', 'CRITICAL', NOW(), NOW() FROM generate_series(1, 125) s(i);

INSERT INTO "aeon"."Alarm" ("id", "alarmName", "metricName", "state", "threshold", "awsAccountId", "clientId", "instance", "status", "severity", "createdAt", "lastUpdated")
SELECT gen_random_uuid(), 'alarm-insuf-' || i, 'Data', 'INSUFFICIENT_DATA', 'N/A', '12345', 'c-01', 'inst', 'Enabled', 'WARNING', NOW(), NOW() FROM generate_series(1, 75) s(i);

INSERT INTO "aeon"."Alarm" ("id", "alarmName", "metricName", "state", "threshold", "awsAccountId", "clientId", "instance", "status", "severity", "createdAt", "lastUpdated")
SELECT gen_random_uuid(), 'alarm-maint-' || i, 'Update', 'MAINTENANCE', 'N/A', '12345', 'c-01', 'inst', 'Enabled', 'INFO', NOW(), NOW() FROM generate_series(1, 35) s(i);

INSERT INTO "aeon"."Alarm" ("id", "alarmName", "metricName", "state", "threshold", "awsAccountId", "clientId", "instance", "status", "severity", "createdAt", "lastUpdated")
SELECT gen_random_uuid(), 'alarm-dis-' || i, 'Manual', 'DISABLED', 'N/A', '12345', 'c-01', 'inst', 'Enabled', 'INFO', NOW(), NOW() FROM generate_series(1, 15) s(i);

-- 4. 📦 RESOURCE USAGE (Matching RESOURCE_USAGE_DATA cost/tasks)
-- We insert 1 row per type, setting the sum values directly so the API returns the exact object
INSERT INTO "aeon"."Resource" ("id", "serverName", "type", "compute", "storage", "ipAddress", "uptime", "status", "cost", "taskCount", "environmentId") VALUES
(gen_random_uuid(), 'ECS-Cluster', 'ECS', 'N/A', 'N/A', '0.0.0.0', '1d', 'Healthy', 4000, 160, 'env-core-01-prd'),
(gen_random_uuid(), 'RDS-Cluster', 'RDS', 'N/A', 'N/A', '0.0.0.0', '1d', 'Healthy', 6500, 145, 'env-core-01-prd'),
(gen_random_uuid(), 'Lambda-Pool', 'Lambda', 'N/A', 'N/A', '0.0.0.0', '1d', 'Healthy', 1500, 290, 'env-core-01-prd'),
(gen_random_uuid(), 'EC2-Pool',    'EC2', 'N/A', 'N/A', '0.0.0.0', '1d', 'Healthy', 7800, 175, 'env-core-01-prd'),
(gen_random_uuid(), 'S3-Buckets',  'S3', 'N/A', 'N/A', '0.0.0.0', '1d', 'Healthy', 800,  50,  'env-core-01-prd'),
(gen_random_uuid(), 'DDB-Tables',  'DynamoDB', 'N/A', 'N/A', '0.0.0.0', '1d', 'Healthy', 2100, 95,  'env-core-01-prd'),
(gen_random_uuid(), 'EKS-Control', 'EKS', 'N/A', 'N/A', '0.0.0.0', '1d', 'Healthy', 9500, 110, 'env-core-01-prd'),
(gen_random_uuid(), 'SM-Models',   'Sagemaker', 'N/A', 'N/A', '0.0.0.0', '1d', 'Healthy', 12000, 20, 'env-core-01-prd');

-- 5. 📈 INCIDENT TRENDS (Matching INCIDENT_TREND_DATA - 12 Weeks)
-- Logic: Inserts 'y' number of incidents per week 'x'
DO $$
DECLARE
    weeks_val INT[] := ARRAY[45, 82, 56, 120, 75, 95, 68, 110, 40, 70, 88, 62]; -- Criticals
    warns_val INT[] := ARRAY[80, 120, 110, 150, 105, 135, 98, 160, 85, 100, 118, 92]; -- Warnings
    i INT;
BEGIN
    FOR i IN 1..12 LOOP
        -- Insert Criticals for Week i
        INSERT INTO "aeon"."Incident" ("id", "title", "severity", "status", "type", "clientId", "environmentId", "createdAt", "updatedAt")
        SELECT gen_random_uuid(), 'Crit W' || i, 'CRITICAL', 'CLOSED', 'CRITICAL', 'c-01', 'env-core-01-prd', NOW() - (interval '1 week' * (12 - i)), NOW()
        FROM generate_series(1, weeks_val[i]);
        
        -- Insert Warnings for Week i
        INSERT INTO "aeon"."Incident" ("id", "title", "severity", "status", "type", "clientId", "environmentId", "createdAt", "updatedAt")
        SELECT gen_random_uuid(), 'Warn W' || i, 'WARNING', 'CLOSED', 'WARNING', 'c-01', 'env-core-01-prd', NOW() - (interval '1 week' * (12 - i)), NOW()
        FROM generate_series(1, warns_val[i]);
    END LOOP;
END $$;

COMMIT;