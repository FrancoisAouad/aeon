-- docker exec -it <container_id> psql -U aeon -d aeon

CREATE ROLE aeon WITH LOGIN PASSWORD 'aeon2026';
CREATE SCHEMA aeon;
ALTER SCHEMA aeon OWNER TO aeon;
GRANT ALL PRIVILEGES ON DATABASE aeon TO aeon;