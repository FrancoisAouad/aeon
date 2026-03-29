-- ─────────────────────────────────────────────────────────────────────────────
-- Aeon Ecosystem - Extended Production Dataset
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Purge existing records for a fresh state
TRUNCATE "aeon"."Release", "aeon"."Product" RESTART IDENTITY CASCADE;

-- 2. Insert Diverse Infrastructure Products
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

-- 3. Insert Deep Release History (SemVer compliant)
INSERT INTO "aeon"."Release" ("id", "version", "type", "date", "status", "productId") VALUES
-- Aeon Core API (p-core-api)
(gen_random_uuid(), '3.4.2',    'Patch', 'Mar 15', 'Released',       'p-core-api'),
(gen_random_uuid(), '3.4.0',    'Minor', 'Feb 10', 'Released',       'p-core-api'),
(gen_random_uuid(), '3.3.5',    'Patch', 'Jan 22', 'Released',       'p-core-api'),
(gen_random_uuid(), '3.0.0',    'Major', 'Jan 05', 'Released',       'p-core-api'),

-- Identity Manager (p-auth-srv)
(gen_random_uuid(), '2.1.0-rc1','Patch', 'Mar 28', 'Code Freeze',    'p-auth-srv'),
(gen_random_uuid(), '2.0.5',    'Patch', 'Feb 20', 'Released',       'p-auth-srv'),
(gen_random_uuid(), '2.0.0',    'Major', 'Dec 15', 'Released',       'p-auth-srv'),

-- Solaire Console (p-solaire-ui)
(gen_random_uuid(), '1.16.0-dev','Minor','Today',  'In Development', 'p-solaire-ui'),
(gen_random_uuid(), '1.15.4',    'Patch','Mar 01', 'Released',       'p-solaire-ui'),
(gen_random_uuid(), '1.15.0',    'Minor','Jan 30', 'Released',       'p-solaire-ui'),

-- Zenith Edge (p-zenith-node)
(gen_random_uuid(), '0.9.8-rc',  'Patch','Mar 20', 'In Development', 'p-zenith-node'),
(gen_random_uuid(), '0.9.5',     'Patch','Feb 12', 'Released',       'p-zenith-node'),
(gen_random_uuid(), '0.9.0',     'Minor','Jan 15', 'Released',       'p-zenith-node'),

-- Nebula Mesh (p-nebula-mesh)
(gen_random_uuid(), '4.2.1',     'Patch', 'Mar 12', 'Released',       'p-nebula-mesh'),
(gen_random_uuid(), '4.2.0',     'Minor', 'Feb 28', 'Released',       'p-nebula-mesh'),
(gen_random_uuid(), '4.1.5',     'Patch', 'Jan 20', 'Released',       'p-nebula-mesh'),
(gen_random_uuid(), '4.0.0',     'Major', 'Dec 15', 'Released',       'p-nebula-mesh'),

-- Titan Global (p-titan-db)
(gen_random_uuid(), '6.0.2',     'Patch', 'Mar 25', 'Released',       'p-titan-db'),
(gen_random_uuid(), '6.0.0',     'Major', 'Mar 01', 'Released',       'p-titan-db'),
(gen_random_uuid(), '5.8.4',     'Patch', 'Feb 05', 'Released',       'p-titan-db'),

-- Void Shield (p-void-shield)
(gen_random_uuid(), '12.3.1',    'Patch', 'Mar 10', 'Released',       'p-void-shield'),
(gen_random_uuid(), '12.3.0',    'Minor', 'Feb 15', 'Released',       'p-void-shield'),
(gen_random_uuid(), '12.0.0',    'Major', 'Jan 20', 'Released',       'p-void-shield'),

-- Pulse Observability (p-pulse-obs)
(gen_random_uuid(), '2.4.0',     'Minor', 'Mar 22', 'Released',       'p-pulse-obs'),
(gen_random_uuid(), '2.3.1',     'Patch', 'Feb 01', 'Released',       'p-pulse-obs'),

-- Flux CDN (p-flux-cdn)
(gen_random_uuid(), '1.0.5-beta','Patch', 'Today',  'In Development', 'p-flux-cdn'),
(gen_random_uuid(), '1.0.0',     'Major', 'Feb 10', 'Released',       'p-flux-cdn'),

-- Chrono Logs (p-chrono-logs)
(gen_random_uuid(), '8.2.1',     'Patch', 'Mar 18', 'Released',       'p-chrono-logs'),
(gen_random_uuid(), '8.2.0',     'Minor', 'Feb 22', 'Released',       'p-chrono-logs'),
(gen_random_uuid(), '8.0.0',     'Major', 'Dec 01', 'Released',       'p-chrono-logs'),

-- Aeon Vault (p-vault-sec)
(gen_random_uuid(), '3.0.1-rc2', 'Patch', 'Mar 29', 'Code Freeze',    'p-vault-sec'),
(gen_random_uuid(), '3.0.0',     'Major', 'Mar 05', 'Released',       'p-vault-sec'),

-- Nova Serverless (p-nova-lambda)
(gen_random_uuid(), '2.2.0',     'Minor', 'Mar 14', 'Released',       'p-nova-lambda'),
(gen_random_uuid(), '2.1.8',     'Patch', 'Feb 18', 'Released',       'p-nova-lambda'),
(gen_random_uuid(), '2.0.0',     'Major', 'Jan 10', 'Released',       'p-nova-lambda');