-- Initialization only for a NEW isolated local development container/cluster.
-- Never run against an existing user/production database.
CREATE DATABASE fitconnect_test;
CREATE ROLE fitconnect_runtime LOGIN PASSWORD 'local_only_change_me' NOSUPERUSER NOCREATEDB NOCREATEROLE;
GRANT CONNECT ON DATABASE fitconnect_local TO fitconnect_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE fitconnect_local IN SCHEMA public GRANT SELECT ON TABLES TO fitconnect_runtime;
