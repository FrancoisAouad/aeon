BEGIN;

-- 1. Purge existing records for a fresh state (Cascading handles Prisma's relations)
TRUNCATE 
  "aeon"."Client", 
  "aeon"."Inventory", 
  "aeon"."Release", 
  "aeon"."Product", 
  "aeon"."Environment",
  "aeon"."Resource",
  "aeon"."Alarm" 
RESTART IDENTITY CASCADE;

-- ─────────────────────────────────────────────────────────────────────────────
-- 2. CLIENTS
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
('c-31', 'ClickWise', NOW());

-- ─────────────────────────────────────────────────────────────────────────────
-- 3. INVENTORY
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO "aeon"."Inventory" (
  "id", "sku", "name", "quantity", "category", "unitPrice", "inventoryStatus", "createdAt", "updatedAt"
) VALUES
-- ── Hardware & Compute ──
  (gen_random_uuid(), 'HW-SRV-001', 'Dell PowerEdge R750 Server',     15, 'Hardware', 4500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'HW-SRV-002', 'HPE ProLiant DL380 Gen10',       8,  'Hardware', 4200.00, 'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'HW-RCK-042', 'Server Rack 42U Enclosure',      12, 'Hardware', 1200.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'HW-PDU-001', 'APC Smart-UPS 3000VA',           5,  'Hardware', 850.00,  'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'HW-RAM-064', '64GB DDR4 ECC Memory Module',    50, 'Hardware', 145.00,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'HW-CPU-001', 'Intel Xeon Gold 6230',           0,  'Hardware', 1890.00, 'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'HW-PSU-750', '750W Redundant Power Supply',    25, 'Hardware', 150.00,  'In Stock',     NOW(), NOW()),
-- ── Storage ──
  (gen_random_uuid(), 'ST-SSD-2TB', 'Enterprise SSD 2TB NVMe',        40, 'Storage',  350.50,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'ST-SSD-4TB', 'Enterprise SSD 4TB NVMe',        8,  'Storage',  600.00,  'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'ST-HDD-8TB', 'SATA HDD 8TB 7200RPM',           120,'Storage',  210.00,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'ST-SAN-001', 'NetApp AFF A250 SAN Array',      2,  'Storage',  15000.00,'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'ST-TPE-001', 'LTO-8 Tape Cartridge 12TB',      0,  'Storage',  75.00,   'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'ST-CTRL-01', 'RAID Controller Card 12Gb/s',    15, 'Storage',  450.00,  'In Stock',     NOW(), NOW()),
-- ── Networking ──
  (gen_random_uuid(), 'NW-SWT-024', 'Cisco Catalyst 9300 24-Port',    10, 'Networking',2500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-SWT-048', 'Cisco Catalyst 9300 48-Port',    4,  'Networking',3800.00, 'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'NW-RTR-001', 'Juniper MX204 Edge Router',      1,  'Networking',12000.00,'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'NW-SFP-10G', '10G SFP+ Transceiver Module',    85, 'Networking',25.00,   'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-SFP-40G', '40G QSFP+ Transceiver Module',   30, 'Networking',85.00,   'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-CBL-CAT', 'Network Cable CAT6 10ft',        200,'Networking',5.99,    'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-CBL-FBR', 'Fiber Optic Patch Cable LC/LC',  0,  'Networking',12.50,   'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'NW-WAP-001', 'Ubiquiti UniFi AP Pro',          25, 'Networking',149.00,  'In Stock',     NOW(), NOW()),
-- ── Security ──
  (gen_random_uuid(), 'SC-FW-001', 'Palo Alto PA-3220 Firewall',      3,  'Security', 4500.00,  'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'SC-FW-002', 'Fortinet FortiGate 100F',         5,  'Security', 2800.00,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SC-VPN-001', 'Enterprise VPN Gateway',         2,  'Security', 1200.00,  'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'SC-CAM-001', 'Dome IP Security Camera 4K',     18, 'Security', 250.00,   'In Stock',     NOW(), NOW()),
-- ── Software Licenses & Peripherals ──
  (gen_random_uuid(), 'SW-OS-WIN',  'Windows Server 2022 Datacenter', 50, 'Software', 4500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SW-OS-RHEL', 'RHEL Server Subscription (1Yr)', 100,'Software', 349.00,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SW-DB-ORA',  'Oracle Database Enterprise',     2,  'Software', 15000.00,'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'SW-VMP-001', 'VMware vSphere Enterprise Plus', 40, 'Software', 3500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'PR-MON-027', 'Dell UltraSharp 27" 4K Monitor', 14, 'Peripherals', 550.00, 'In Stock',   NOW(), NOW());

-- ─────────────────────────────────────────────────────────────────────────────
-- 4. PRODUCTS & RELEASES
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
('p-chrono-logs',   'Chrono Log Aggregator',     '8.2.1',     'Released',       NOW()),
('p-vault-sec',     'Aeon Vault (KMS)',          '3.0.1',     'Code Freeze',    NOW()),
('p-nova-lambda',   'Nova Serverless Runtime',   '2.2.0',     'Released',       NOW());

INSERT INTO "aeon"."Release" ("id", "version", "type", "date", "status", "productId") VALUES
(gen_random_uuid(), '3.4.2',    'Patch', 'Mar 15', 'Released',       'p-core-api'),
(gen_random_uuid(), '3.4.0',    'Minor', 'Feb 10', 'Released',       'p-core-api'),
(gen_random_uuid(), '3.3.5',    'Patch', 'Jan 22', 'Released',       'p-core-api'),
(gen_random_uuid(), '3.0.0',    'Major', 'Jan 05', 'Released',       'p-core-api');

-- ─────────────────────────────────────────────────────────────────────────────
-- 5. ENVIRONMENTS (Now aligned with Prisma Schema: includes productId, removes version)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO "aeon"."Environment" ("id", "name", "type", "region", "clientId", "productId", "createdAt", "updatedAt") VALUES
('env-c01-prod', 'Production', 'Kubernetes Cluster', 'us-east-1', 'c-01', 'p-core-api', NOW(), NOW()),
('env-c01-stag', 'Staging', 'Kubernetes Cluster', 'us-east-1', 'c-01', 'p-core-api', NOW(), NOW()),
('env-c02-dev', 'Development', 'Docker Swarm', 'eu-central-1', 'c-02', 'p-zenith-node', NOW(), NOW()),
('env-c02-prod', 'Production', 'Docker Swarm', 'eu-central-1', 'c-02', 'p-zenith-node', NOW(), NOW()),
('env-c03-dr',  'Disaster Recovery', 'Warm Standby', 'us-west-2', 'c-03', 'p-titan-db', NOW(), NOW()),
('env-c03-prod',  'Production', 'EKS Cluster', 'us-west-2', 'c-03', 'p-titan-db', NOW(), NOW());

-- ─────────────────────────────────────────────────────────────────────────────
-- 6. RESOURCES (Now includes taskCount to match Prisma Schema)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO "aeon"."Resource" ("id", "serverName", "type", "compute", "storage", "ipAddress", "uptime", "status", "cost", "taskCount", "metadata", "environmentId", "createdAt")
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
    floor(random() * 500) || ' GB' as storage,
    '10.0.' || floor(random() * 255) || '.' || floor(random() * 255) as ipAddress,
    floor(random() * 99) || '.' || floor(random() * 9) || '%' as uptime,
    CASE floor(random() * 10)
        WHEN 0 THEN 'Critical' WHEN 1 THEN 'Warning' WHEN 2 THEN 'Warning'
        ELSE 'Healthy'
    END as status,
    round((random() * 500 + 50)::numeric, 2) as cost,
    floor(random() * 100)::int as taskCount,
    '{"os": "Linux", "managed": true}'::jsonb as metadata,
    CASE floor(random() * 6)
        WHEN 0 THEN 'env-c01-prod' WHEN 1 THEN 'env-c01-stag'
        WHEN 2 THEN 'env-c02-dev'  WHEN 3 THEN 'env-c02-prod'
        WHEN 4 THEN 'env-c03-dr'   ELSE 'env-c03-prod'
    END as environmentId,
    NOW() as createdAt
FROM generate_series(1, 150);

-- ─────────────────────────────────────────────────────────────────────────────
-- 7. ALARMS (Values strictly matched to Prisma Enum cases)
-- ─────────────────────────────────────────────────────────────────────────────
INSERT INTO "aeon"."Alarm" (
  "id", "alarmName", "metricName", "state", "threshold", "awsAccountId", "clientId", "instance", "status", "severity", "lastUpdated", "createdAt"
) VALUES
-- ── Astra Dynamics (c-01) ──
  (gen_random_uuid(), 'astra-web-cpu-high',              'CPUUtilization',                   'ALARM',             '> 80% for 5 mins',       '123456789012', 'c-01', 'i-0a1b2c3d4e5f6a7b8', 'Enabled',  'CRITICAL', NOW(), NOW()),
  (gen_random_uuid(), 'astra-web-cpu-warning',           'CPUUtilization',                   'OK',                '> 60% for 10 mins',      '123456789012', 'c-01', 'i-0a1b2c3d4e5f6a7b8', 'Enabled',  'WARNING',  NOW(), NOW()),
  (gen_random_uuid(), 'astra-alb-5xx-critical',          '5XXError',                         'ALARM',             '> 5% for 1 min',         '123456789012', 'c-01', 'alb-astra-prod',      'Enabled',  'CRITICAL', NOW(), NOW()),
  (gen_random_uuid(), 'astra-rds-connections-critical',  'DatabaseConnections',              'ALARM',             '> 450 connections',      '123456789012', 'c-01', 'rds-astra-prod',      'Enabled',  'CRITICAL', NOW(), NOW()),
  (gen_random_uuid(), 'astra-cache-evictions',           'Evictions',                        'ALARM',             '> 100 per min',          '123456789012', 'c-01', 'redis-astra-prod',    'Enabled',  'CRITICAL', NOW(), NOW()),
  (gen_random_uuid(), 'astra-lambda-duration-high',      'Duration',                         'ALARM',             '> 10000ms avg',          '123456789012', 'c-01', 'func-astra-auth',     'Enabled',  'WARNING',  NOW(), NOW()),
  (gen_random_uuid(), 'astra-sqs-age-critical',          'ApproximateAgeOfOldestMessage',    'ALARM',             '> 300s',                 '123456789012', 'c-01', 'sqs-astra-jobs',      'Enabled',  'CRITICAL', NOW(), NOW()),

-- ── Zenith Systems (c-02) ──
  (gen_random_uuid(), 'zenith-eks-node-cpu-high',        'node_cpu_utilization',             'ALARM',             '> 85% for 5 mins',       '987654321098', 'c-02', 'eks-zenith-prod',     'Enabled',  'CRITICAL', NOW(), NOW()),
  (gen_random_uuid(), 'zenith-eks-pod-restart',          'kube_pod_container_restarts',      'ALARM',             '> 5 restarts per hour',  '987654321098', 'c-02', 'eks-zenith-prod',     'Enabled',  'CRITICAL', NOW(), NOW()),
  (gen_random_uuid(), 'zenith-rds-cpu-critical',         'CPUUtilization',                   'ALARM',             '> 90% for 5 mins',       '987654321098', 'c-02', 'rds-zenith-prod',     'Enabled',  'CRITICAL', NOW(), NOW()),
  (gen_random_uuid(), 'zenith-rds-iops-high',            'ReadIOPS',                         'ALARM',             '> 3000 IOPS',            '987654321098', 'c-02', 'rds-zenith-prod',     'Enabled',  'WARNING',  NOW(), NOW()),
  (gen_random_uuid(), 'zenith-sqs-dlq-messages',         'ApproximateNumberOfMessagesVisible','ALARM',            '> 1 message',            '987654321098', 'c-02', 'sqs-zenith-dlq',      'Enabled',  'CRITICAL', NOW(), NOW()),
  (gen_random_uuid(), 'zenith-lambda-concurrent-exec',   'ConcurrentExecutions',             'ALARM',             '> 800 concurrent',       '987654321098', 'c-02', 'func-zenith-notify',  'Enabled',  'WARNING',  NOW(), NOW()),
  (gen_random_uuid(), 'zenith-alb-latency-p99',          'TargetResponseTime',               'ALARM',             '> 3s p99 for 5 mins',    '987654321098', 'c-02', 'alb-zenith-prod',     'Enabled',  'CRITICAL', NOW(), NOW()),

-- ── NovaCore Labs (c-03) ──
  (gen_random_uuid(), 'nova-dynamodb-throttles-write',   'WriteThrottleEvents',              'ALARM',             '> 10 per 5 mins',        '334455667788', 'c-03', 'ddb-nova-events',     'Enabled',  'CRITICAL', NOW(), NOW()),
  (gen_random_uuid(), 'nova-sqs-ingest-size',            'ApproximateNumberOfMessagesVisible','ALARM',            '> 5000',                 '334455667788', 'c-03', 'sqs-nova-ingest',     'Enabled',  'CRITICAL', NOW(), NOW()),
  (gen_random_uuid(), 'nova-kinesis-put-latency',        'PutRecord.Latency',                'ALARM',             '> 100ms avg',            '334455667788', 'c-03', 'kds-nova-stream',     'Enabled',  'WARNING',  NOW(), NOW()),
  (gen_random_uuid(), 'nova-api-gw-latency',             'Latency',                          'ALARM',             '> 500ms for 5 mins',     '334455667788', 'c-03', 'api-nova-gateway',    'Enabled',  'WARNING',  NOW(), NOW());

COMMIT;