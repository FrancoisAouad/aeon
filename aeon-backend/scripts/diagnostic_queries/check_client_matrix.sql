-- ─────────────────────────────────────────────────────────────────────────────
-- DIAGNOSTIC QUERY: AEON INFRASTRUCTURE MATRIX
-- Run these queries individually or together to analyze data distribution
-- ─────────────────────────────────────────────────────────────────────────────

-- 📌 QUERY 1: THE PRODUCT SUMMARY 
-- Shows which products have clients and how many environments they manage. 
-- If "Client Count" is 0, this product will show an empty matrix on the frontend!
SELECT 
    p."name" AS "Product Name",
    p."status" AS "Product Status",
    COUNT(DISTINCT e."clientId") AS "Client Count",
    COUNT(DISTINCT e."id") AS "Environment Count"
FROM "aeon"."Product" p
LEFT JOIN "aeon"."Environment" e ON p."id" = e."productId"
GROUP BY p."id", p."name", p."status"
ORDER BY "Client Count" DESC, p."name" ASC;


-- 📌 QUERY 2: THE DETAILED MATRIX MAPPING
-- Shows exactly WHICH client is using WHICH product and in WHICH environment.
-- Use this to verify the rows you are seeing on your frontend.
SELECT 
    p."name" AS "Product",
    c."name" AS "Client",
    e."name" AS "Environment Name",
    e."type" AS "Infrastructure",
    e."region" AS "AWS Region"
FROM "aeon"."Environment" e
JOIN "aeon"."Product" p ON e."productId" = p."id"
JOIN "aeon"."Client" c ON e."clientId" = c."id"
ORDER BY p."name" ASC, c."name" ASC;


-- 📌 QUERY 3: PRODUCT RELEASE CHECK
-- Verifies the release pipeline for each product.
SELECT 
    p."name" AS "Product Name",
    r."version" AS "Version",
    r."type" AS "Release Type",
    r."status" AS "Status",
    r."date" AS "Release Date"
FROM "aeon"."Product" p
LEFT JOIN "aeon"."Release" r ON p."id" = r."productId"
ORDER BY p."name" ASC, r."version" DESC;