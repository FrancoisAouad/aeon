-- ─────────────────────────────────────────────────────────────────────────────
-- AEON V2: MASSIVE NEUTRAL ENTERPRISE SEED (120+ RECORDS)
-- ─────────────────────────────────────────────────────────────────────────────

TRUNCATE "aeon"."Client" RESTART IDENTITY CASCADE;

-- 1. CLIENTS (40 Records)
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

-- 2. ENVIRONMENTS (At least 1 per client, total ~50)
-- Using a mix of Prod, UAT, Staging, and Dev
INSERT INTO "aeon"."Environment" ("id", "name", "type", "release", "upgradeDate", "region", "clientId", "updatedAt")
SELECT 
    'env-' || id as id,
    CASE WHEN (random() > 0.4) THEN 'Production' ELSE 'Staging' END as name,
    CASE WHEN (random() > 0.5) THEN 'EKS Cluster' ELSE 'EC2 Stack' END as type,
    'v' || floor(random() * 5 + 1) || '.' || floor(random() * 10) || '.' || floor(random() * 10) as release,
    '2026-03-' || floor(random() * 28 + 1)::text as upgradeDate,
    CASE floor(random() * 4) 
        WHEN 0 THEN 'us-east-1' WHEN 1 THEN 'eu-central-1' 
        WHEN 2 THEN 'ap-southeast-2' ELSE 'me-south-1' 
    END as region,
    id as clientId,
    NOW() as updatedAt
FROM "aeon"."Client";

-- Adding secondary environments for top clients
INSERT INTO "aeon"."Environment" ("id", "name", "type", "release", "upgradeDate", "region", "clientId", "updatedAt") VALUES
('env-c01-uat', 'UAT', 'Lambda/API Gateway', 'v5.2.1', '2026-03-20', 'us-east-1', 'c-01', NOW()),
('env-c02-dev', 'Development', 'Docker Swarm', 'v1.0.4', '2026-03-25', 'eu-central-1', 'c-02', NOW()),
('env-c03-dr',  'Disaster Recovery', 'Warm Standby', 'v4.8.0', '2026-02-15', 'us-west-2', 'c-03', NOW());

-- 3. RESOURCES (3 per environment average, total ~150)
-- Generates a variety of Healthy, Warning, and Critical statuses
INSERT INTO "aeon"."Resource" ("id", "serverName", "type", "compute", "storage", "ipAddress", "uptime", "status", "cost", "metadata", "environmentId")
SELECT 
    gen_random_uuid() as id,
    'Srv-' || floor(random() * 1000)::text as serverName,
    CASE floor(random() * 5) 
        WHEN 0 THEN 'EC2' WHEN 1 THEN 'RDS' WHEN 2 THEN 'S3' 
        WHEN 3 THEN 'ElastiCache' ELSE 'ALB' 
    END as type,
    CASE floor(random() * 3) 
        WHEN 0 THEN 't3.medium' WHEN 1 THEN 'm5.large' ELSE 'c5.2xlarge' 
    END as compute,
    floor(random() * 500 + 50)::text || ' GB GP3' as storage,
    '10.0.' || floor(random() * 255) || '.' || floor(random() * 255) as ipAddress,
    floor(random() * 300 + 1)::text || ' days' as uptime,
    CASE 
        WHEN (random() > 0.85) THEN 'Critical' 
        WHEN (random() > 0.70) THEN 'Warning' 
        ELSE 'Healthy' 
    END as status,
    (random() * 500 + 10)::float as cost,
    '{"ManagedBy": "Aeon-Bot", "AutoScaling": true}'::json as metadata,
    id as environmentId
FROM "aeon"."Environment"
CROSS JOIN generate_series(1, 3); -- Creates 3 resources per environment