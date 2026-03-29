DO $$
DECLARE
    -- IDs from your previous seeds
    client_id TEXT := 'c-01';
    env_id TEXT := 'env-core-01-prd';
    
    i INT;
    -- Counters for the dynamic notice
    alarms_count INT := 0;
    resources_count INT := 0;
    incidents_count INT := 0;
    
    -- Arrays for random selection
    resource_types TEXT[] := ARRAY['ECS', 'RDS', 'Lambda', 'EC2', 'S3', 'DynamoDB', 'EKS', 'Sagemaker'];
    current_type TEXT;
    
    inc_types TEXT[] := ARRAY['CRITICAL', 'WARNING'];
    current_inc_type TEXT;
    
    alarm_states TEXT[] := ARRAY['ALARM', 'OK', 'INSUFFICIENT_DATA', 'MAINTENANCE', 'DISABLED'];
    current_state TEXT;
BEGIN
    -- 1. Generate ALARMS
    FOR i IN 1..1000 LOOP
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
            'stress-alarm-' || i || '-' || gen_random_uuid(), 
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

    -- 2. Generate RESOURCES
    FOR i IN 1..2000 LOOP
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

    -- 3. Generate INCIDENTS
    FOR i IN 1..2000 LOOP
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

    RAISE NOTICE 'Generation Complete:
    - Alarms: % rows
    - Resources: % rows
    - Incidents: % rows
    - Total: % rows', 
    alarms_count, 
    resources_count, 
    incidents_count, 
    (alarms_count + resources_count + incidents_count);
COMMIT;
END $$;