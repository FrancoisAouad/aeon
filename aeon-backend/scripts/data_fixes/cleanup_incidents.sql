DO $$
DECLARE
    total_before INT;
    total_after INT;
BEGIN
    SELECT COUNT(*) INTO total_before FROM "aeon"."Incident";

    DELETE FROM "aeon"."Incident" 
    WHERE 
        "description" = 'Automated stress test incident.'
        OR "title" LIKE 'Stress Event %'
        OR ("title" ~ '^Crit W[0-9]+' AND "description" IS NULL);

    SELECT COUNT(*) INTO total_after FROM "aeon"."Incident";

    RAISE NOTICE '
    -------------------------------------------
    SAFE INCIDENT CLEANUP SUMMARY:
    -------------------------------------------
    Total Records Before: %
    Noise Records Removed: %
    Original Records Saved: %
    -------------------------------------------', 
    total_before, (total_before - total_after), total_after;
END $$;