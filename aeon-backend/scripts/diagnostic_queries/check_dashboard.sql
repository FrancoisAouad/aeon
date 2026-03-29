-- 1. Check Alarm Distribution (Pie Chart Data)
-- This verifies if the 1,000 stress rows + previous seeds exist
SELECT 
    "state", 
    COUNT(*) as total_count,
    ROUND((COUNT(*)::numeric / SUM(COUNT(*)) OVER ()) * 100, 2) as percentage
FROM "aeon"."Alarm"
GROUP BY "state"
ORDER BY total_count DESC;

-- 2. Check Resource Usage (Resource Bar Chart Data)
-- Verifies the 1,000 resources and their total aggregated cost/tasks
SELECT 
    "type", 
    COUNT(*) as resource_count,
    SUM("taskCount") as total_tasks,
    SUM("cost") as total_estimated_cost
FROM "aeon"."Resource"
GROUP BY "type"
ORDER BY total_estimated_cost DESC;

-- 3. Check Incident Trends (Line/Volume Chart Data)
-- Groups by Severity and Type to ensure the Enum casting worked
SELECT 
    "type", 
    "severity",
    "status",
    COUNT(*) as total_incidents
FROM "aeon"."Incident"
GROUP BY "type", "severity", "status"
ORDER BY "type";

-- 4. Verify Time Distribution (Trend Line Consistency)
-- Ensures the "random interval" logic spread data across weeks/months
SELECT 
    DATE_TRUNC('week', "createdAt") as week_starting,
    "type",
    COUNT(*) as count_per_week
FROM "aeon"."Incident"
GROUP BY 1, 2
ORDER BY 1 DESC;

-- 5. Global Table Counters (The "Is the data actually there?" check)
SELECT 'Alarms' as table_name, COUNT(*) FROM "aeon"."Alarm"
UNION ALL
SELECT 'Resources', COUNT(*) FROM "aeon"."Resource"
UNION ALL
SELECT 'Incidents', COUNT(*) FROM "aeon"."Incident"
UNION ALL
SELECT 'ServiceAvailability', COUNT(*) FROM "aeon"."ServiceAvailability"
UNION ALL
SELECT 'Inventory', COUNT(*) FROM "aeon"."Inventory";