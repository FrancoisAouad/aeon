-- ─────────────────────────────────────────────────────────────────────────────
-- Inventory seed data — 50 records
-- Schema: aeon
-- ─────────────────────────────────────────────────────────────────────────────

INSERT INTO "aeon"."Inventory" (
  "id",
  "sku",
  "name",
  "quantity",
  "category",
  "unitPrice",
  "inventoryStatus",
  "createdAt",
  "updatedAt"
) VALUES

-- ── Hardware & Compute ───────────────────────────────────────────────────────
  (gen_random_uuid(), 'HW-SRV-001', 'Dell PowerEdge R750 Server',     15, 'Hardware', 4500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'HW-SRV-002', 'HPE ProLiant DL380 Gen10',       8,  'Hardware', 4200.00, 'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'HW-RCK-042', 'Server Rack 42U Enclosure',      12, 'Hardware', 1200.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'HW-PDU-001', 'APC Smart-UPS 3000VA',           5,  'Hardware', 850.00,  'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'HW-RAM-064', '64GB DDR4 ECC Memory Module',    50, 'Hardware', 145.00,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'HW-CPU-001', 'Intel Xeon Gold 6230',           0,  'Hardware', 1890.00, 'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'HW-PSU-750', '750W Redundant Power Supply',    25, 'Hardware', 150.00,  'In Stock',     NOW(), NOW()),

-- ── Storage ──────────────────────────────────────────────────────────────────
  (gen_random_uuid(), 'ST-SSD-2TB', 'Enterprise SSD 2TB NVMe',        40, 'Storage',  350.50,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'ST-SSD-4TB', 'Enterprise SSD 4TB NVMe',        8,  'Storage',  600.00,  'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'ST-HDD-8TB', 'SATA HDD 8TB 7200RPM',           120,'Storage',  210.00,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'ST-SAN-001', 'NetApp AFF A250 SAN Array',      2,  'Storage',  15000.00,'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'ST-TPE-001', 'LTO-8 Tape Cartridge 12TB',      0,  'Storage',  75.00,   'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'ST-CTRL-01', 'RAID Controller Card 12Gb/s',    15, 'Storage',  450.00,  'In Stock',     NOW(), NOW()),

-- ── Networking ───────────────────────────────────────────────────────────────
  (gen_random_uuid(), 'NW-SWT-024', 'Cisco Catalyst 9300 24-Port',    10, 'Networking',2500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-SWT-048', 'Cisco Catalyst 9300 48-Port',    4,  'Networking',3800.00, 'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'NW-RTR-001', 'Juniper MX204 Edge Router',      1,  'Networking',12000.00,'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'NW-SFP-10G', '10G SFP+ Transceiver Module',    85, 'Networking',25.00,   'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-SFP-40G', '40G QSFP+ Transceiver Module',   30, 'Networking',85.00,   'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-CBL-CAT', 'Network Cable CAT6 10ft',        200,'Networking',5.99,    'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-CBL-FBR', 'Fiber Optic Patch Cable LC/LC',  0,  'Networking',12.50,   'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'NW-WAP-001', 'Ubiquiti UniFi AP Pro',          25, 'Networking',149.00,  'In Stock',     NOW(), NOW()),

-- ── Security & Firewalls ─────────────────────────────────────────────────────
  (gen_random_uuid(), 'SC-FW-001',  'Palo Alto PA-3220 Firewall',     3,  'Security', 4500.00, 'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'SC-FW-002',  'Fortinet FortiGate 100F',        7,  'Security', 2200.00, 'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'SC-TKN-001', 'YubiKey 5 NFC Hardware Token',   150,'Security', 45.00,   'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SC-CAM-001', 'Dome IP Security Camera 4K',     18, 'Security', 250.00,  'In Stock',     NOW(), NOW()),

-- ── Software Licenses ────────────────────────────────────────────────────────
  (gen_random_uuid(), 'SW-OS-WIN',  'Windows Server 2022 Datacenter', 50, 'Software', 4500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SW-OS-RHEL', 'RHEL Server Subscription (1Yr)', 100,'Software', 349.00,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SW-DB-ORA',  'Oracle Database Enterprise',     2,  'Software', 15000.00,'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'SW-VMP-001', 'VMware vSphere Enterprise Plus', 40, 'Software', 3500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SW-IDE-001', 'JetBrains All Products Pack',    25, 'Software', 249.00,  'In Stock',     NOW(), NOW()),

-- ── Peripherals & Office ─────────────────────────────────────────────────────
  (gen_random_uuid(), 'PR-MON-027', 'Dell UltraSharp 27" 4K Monitor', 14, 'Peripherals', 550.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'PR-KBD-001', 'Logitech MX Keys Wireless',      0,  'Peripherals', 99.00,  'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'PR-MSE-001', 'Logitech MX Master 3S',          6,  'Peripherals', 99.00,  'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'PR-DKS-001', 'ThinkPad Universal USB-C Dock',  20, 'Peripherals', 180.00, 'In Stock',     NOW(), NOW())

-- Conflict resolution based on the SKU (the @unique field in your Prisma schema)
ON CONFLICT ("sku") DO NOTHING;-- ─────────────────────────────────────────────────────────────────────────────
-- Inventory seed data — 50 records
-- Schema: aeon
-- ─────────────────────────────────────────────────────────────────────────────

INSERT INTO "aeon"."Inventory" (
  "id",
  "sku",
  "name",
  "quantity",
  "category",
  "unitPrice",
  "inventoryStatus",
  "createdAt",
  "updatedAt"
) VALUES

-- ── Hardware & Compute ───────────────────────────────────────────────────────
  (gen_random_uuid(), 'HW-SRV-001', 'Dell PowerEdge R750 Server',     15, 'Hardware', 4500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'HW-SRV-002', 'HPE ProLiant DL380 Gen10',       8,  'Hardware', 4200.00, 'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'HW-RCK-042', 'Server Rack 42U Enclosure',      12, 'Hardware', 1200.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'HW-PDU-001', 'APC Smart-UPS 3000VA',           5,  'Hardware', 850.00,  'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'HW-RAM-064', '64GB DDR4 ECC Memory Module',    50, 'Hardware', 145.00,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'HW-CPU-001', 'Intel Xeon Gold 6230',           0,  'Hardware', 1890.00, 'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'HW-PSU-750', '750W Redundant Power Supply',    25, 'Hardware', 150.00,  'In Stock',     NOW(), NOW()),

-- ── Storage ──────────────────────────────────────────────────────────────────
  (gen_random_uuid(), 'ST-SSD-2TB', 'Enterprise SSD 2TB NVMe',        40, 'Storage',  350.50,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'ST-SSD-4TB', 'Enterprise SSD 4TB NVMe',        8,  'Storage',  600.00,  'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'ST-HDD-8TB', 'SATA HDD 8TB 7200RPM',           120,'Storage',  210.00,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'ST-SAN-001', 'NetApp AFF A250 SAN Array',      2,  'Storage',  15000.00,'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'ST-TPE-001', 'LTO-8 Tape Cartridge 12TB',      0,  'Storage',  75.00,   'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'ST-CTRL-01', 'RAID Controller Card 12Gb/s',    15, 'Storage',  450.00,  'In Stock',     NOW(), NOW()),

-- ── Networking ───────────────────────────────────────────────────────────────
  (gen_random_uuid(), 'NW-SWT-024', 'Cisco Catalyst 9300 24-Port',    10, 'Networking',2500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-SWT-048', 'Cisco Catalyst 9300 48-Port',    4,  'Networking',3800.00, 'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'NW-RTR-001', 'Juniper MX204 Edge Router',      1,  'Networking',12000.00,'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'NW-SFP-10G', '10G SFP+ Transceiver Module',    85, 'Networking',25.00,   'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-SFP-40G', '40G QSFP+ Transceiver Module',   30, 'Networking',85.00,   'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-CBL-CAT', 'Network Cable CAT6 10ft',        200,'Networking',5.99,    'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'NW-CBL-FBR', 'Fiber Optic Patch Cable LC/LC',  0,  'Networking',12.50,   'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'NW-WAP-001', 'Ubiquiti UniFi AP Pro',          25, 'Networking',149.00,  'In Stock',     NOW(), NOW()),

-- ── Security & Firewalls ─────────────────────────────────────────────────────
  (gen_random_uuid(), 'SC-FW-001',  'Palo Alto PA-3220 Firewall',     3,  'Security', 4500.00, 'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'SC-FW-002',  'Fortinet FortiGate 100F',        7,  'Security', 2200.00, 'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'SC-TKN-001', 'YubiKey 5 NFC Hardware Token',   150,'Security', 45.00,   'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SC-CAM-001', 'Dome IP Security Camera 4K',     18, 'Security', 250.00,  'In Stock',     NOW(), NOW()),

-- ── Software Licenses ────────────────────────────────────────────────────────
  (gen_random_uuid(), 'SW-OS-WIN',  'Windows Server 2022 Datacenter', 50, 'Software', 4500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SW-OS-RHEL', 'RHEL Server Subscription (1Yr)', 100,'Software', 349.00,  'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SW-DB-ORA',  'Oracle Database Enterprise',     2,  'Software', 15000.00,'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'SW-VMP-001', 'VMware vSphere Enterprise Plus', 40, 'Software', 3500.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'SW-IDE-001', 'JetBrains All Products Pack',    25, 'Software', 249.00,  'In Stock',     NOW(), NOW()),

-- ── Peripherals & Office ─────────────────────────────────────────────────────
  (gen_random_uuid(), 'PR-MON-027', 'Dell UltraSharp 27" 4K Monitor', 14, 'Peripherals', 550.00, 'In Stock',     NOW(), NOW()),
  (gen_random_uuid(), 'PR-KBD-001', 'Logitech MX Keys Wireless',      0,  'Peripherals', 99.00,  'Out of Stock', NOW(), NOW()),
  (gen_random_uuid(), 'PR-MSE-001', 'Logitech MX Master 3S',          6,  'Peripherals', 99.00,  'Low Stock',    NOW(), NOW()),
  (gen_random_uuid(), 'PR-DKS-001', 'ThinkPad Universal USB-C Dock',  20, 'Peripherals', 180.00, 'In Stock',     NOW(), NOW())

ON CONFLICT ("sku") DO NOTHING;