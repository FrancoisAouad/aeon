DO $$
DECLARE
    total_before INT;
    total_after INT;
    records_deleted INT;
BEGIN
    SELECT COUNT(*) INTO total_before FROM "aeon"."ServiceAvailability";

    DELETE FROM "aeon"."ServiceAvailability"
    WHERE "serviceName" ~ '\s\d+$';

    SELECT COUNT(*) INTO total_after FROM "aeon"."ServiceAvailability";
    
    records_deleted := total_before - total_after;

    RAISE NOTICE '
    -------------------------------------------
    SERVICE AVAILABILITY CLEANUP SUMMARY:
    -------------------------------------------
    Total Records Before: %
    Corrupted Records Removed: %
    Clean Records Remaining: %
    -------------------------------------------', 
    total_before, records_deleted, total_after;

END $$;