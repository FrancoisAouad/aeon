DO $$
DECLARE
    -- IDs from your previous seeds
    client_id TEXT := 'c-01';
    env_id TEXT := 'env-core-01-prd';
    
    i INT;
    -- Counters
    alarms_count INT := 0;
    resources_count INT := 0;
    incidents_count INT := 0;
    inventory_count INT := 0;
    availability_count INT := 0;
    
    -- Selection Arrays
    resource_types TEXT[] := ARRAY['ECS', 'RDS', 'Lambda', 'EC2', 'S3', 'DynamoDB', 'EKS', 'Sagemaker'];
    current_type TEXT;
    inc_types TEXT[] := ARRAY['CRITICAL', 'WARNING'];
    current_inc_type TEXT;
    alarm_states TEXT[] := ARRAY['ALARM', 'OK', 'INSUFFICIENT_DATA', 'MAINTENANCE', 'DISABLED'];
    current_state TEXT;
    service_names TEXT[] := ARRAY['API Gateway', 'Auth Service', 'Database Main', 'External Integrations', 'Queue Service (SQS)', 'Notifications API', 'Data Processing', 'CDN/Cache'];
BEGIN
    -- 0. 🧹 Optional: Clean start to avoid ID conflicts
    -- TRUNCATE "aeon"."Incident", "aeon"."Alarm", "aeon"."Inventory", "aeon"."ServiceAvailability", "aeon"."Resource" CASCADE;

    -- 1. Generate ALARMS (1,000 rows)
    FOR i IN 1..50000 LOOP
        IF i <= 380 THEN current_state := 'OK';
        ELSIF i <= 505 THEN current_state := 'ALARM';
        ELSIF i <= 580 THEN current_state := 'INSUFFICIENT_DATA';
        ELSIF i <= 615 THEN current_state := 'MAINTENANCE';
        ELSIF i <= 630 THEN current_state := 'DISABLED';
        ELSE current_state := 'OK';
        END IF;

        INSERT INTO "aeon"."Alarm" (
            "id", "alarmName", "metricName", "state", "threshold", 
            "awsAccountId", "clientId", "instance", "status", "severity", "createdAt", "lastUpdated"
        ) VALUES (
            gen_random_uuid(), 
            'stress-alarm-' || i || '-' || substring(gen_random_uuid()::text, 1, 8), 
            'Metric-' || i, 
            current_state::"aeon"."AlarmState", 
            '> ' || (random() * 100)::int || '%', 
            '123456789', 
            client_id, 
            'inst-' || i, 
            'Enabled', 
            CASE WHEN current_state = 'ALARM' THEN 'CRITICAL'::"aeon"."Severity" ELSE 'INFO'::"aeon"."Severity" END,
            NOW() - (random() * interval '30 days'),
            NOW()
        );
        alarms_count := alarms_count + 1;
    END LOOP;

    -- 2. Generate RESOURCES (2,000 rows)
    FOR i IN 1..50000 LOOP
        current_type := resource_types[floor(random() * array_length(resource_types, 1) + 1)];
        
        INSERT INTO "aeon"."Resource" (
            "id", "serverName", "type", "compute", "storage", "ipAddress", 
            "uptime", "status", "cost", "taskCount", "environmentId"
        ) VALUES (
            gen_random_uuid(),
            current_type || '-node-' || i,
            current_type,
            'vCPU-' || floor(random() * 8 + 1),
            floor(random() * 500) || 'GB',
            '10.0.' || floor(random() * 255) || '.' || floor(random() * 255),
            floor(random() * 365) || ' days',
            'Healthy',
            (random() * 500 + 10)::int,
            (random() * 100)::int,
            env_id
        );
        resources_count := resources_count + 1;
    END LOOP;

    -- 3. Generate INCIDENTS (2,000 rows)
    FOR i IN 1..50000 LOOP
        current_inc_type := inc_types[floor(random() * 2 + 1)];
        
        INSERT INTO "aeon"."Incident" (
            "id", "title", "description", "severity", "status", "type", 
            "clientId", "environmentId", "createdAt", "updatedAt"
        ) VALUES (
            gen_random_uuid(),
            'Stress Event ' || i,
            'Automated stress test incident.',
            current_inc_type::"aeon"."Severity",
            'CLOSED',
            current_inc_type::"aeon"."IncidentType",
            client_id,
            env_id,
            NOW() - (random() * interval '84 days'),
            NOW()
        );
        incidents_count := incidents_count + 1;
    END LOOP;

    -- 4. Generate INVENTORY (500 rows)
    FOR i IN 1..50000 LOOP
        INSERT INTO "aeon"."Inventory" (
            "id", "sku", "name", "quantity", "category", "unitPrice", "inventoryStatus", "createdAt", "updatedAt"
        ) VALUES (
            gen_random_uuid(),
            'SKU-' || i || '-' || substring(gen_random_uuid()::text, 1, 4),
            'Asset-' || i,
            floor(random() * 50 + 1),
            (ARRAY['Hardware', 'Software', 'Peripherals'])[floor(random() * 3 + 1)],
            (random() * 2000 + 50),
            'In Stock',
            NOW() - (random() * interval '60 days'),
            NOW()
        );
        inventory_count := inventory_count + 1;
    END LOOP;

    -- 5. Generate SERVICE AVAILABILITY (100 rows)
    FOR i IN 1..50000 LOOP
        INSERT INTO "aeon"."ServiceAvailability" (
            "id", "serviceName", "availability", "periodStart", "periodEnd", "clientId", "createdAt", "updatedAt"
        ) VALUES (
            gen_random_uuid(),
            service_names[floor(random() * array_length(service_names, 1) + 1)] || ' ' || i,
            (95 + (random() * 5)),
            NOW() - interval '30 days',
            NOW(),
            client_id,
            NOW(),
            NOW()
        );
        availability_count := availability_count + 1;
    END LOOP;

    RAISE NOTICE 'Generation Complete:
    - Alarms: % rows
    - Resources: % rows
    - Incidents: % rows
    - Inventory: % rows
    - Availability: % rows
    - Total: % rows', 
    alarms_count, resources_count, incidents_count, inventory_count, availability_count,
    (alarms_count + resources_count + incidents_count + inventory_count + availability_count);

END $$;