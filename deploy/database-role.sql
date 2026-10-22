\set ON_ERROR_STOP on
\set ECHO none
\if :{?runtime_password}
\else
 \getenv runtime_password POSTGRES_RUNTIME_PASSWORD
\endif
SELECT :'runtime_password' ~ '^[0-9a-fA-F]{64,}$' AS valid_runtime_password \gset
\if :valid_runtime_password
\else
 \quit 2
\endif
-- Provision once; subsequent grants never silently rotate an existing password.
SELECT format('CREATE ROLE edupath_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS PASSWORD %L', :'runtime_password')
 WHERE NOT EXISTS(SELECT 1 FROM pg_roles WHERE rolname='edupath_runtime') \gexec
ALTER ROLE edupath_runtime NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
SELECT format('REVOKE %I FROM edupath_runtime', r.rolname)
 FROM pg_auth_members m JOIN pg_roles r ON r.oid=m.roleid JOIN pg_roles member ON member.oid=m.member
 WHERE member.rolname='edupath_runtime' \gexec
SELECT format('GRANT CONNECT ON DATABASE %I TO edupath_runtime',current_database()) \gexec
GRANT USAGE ON SCHEMA public TO edupath_runtime;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO edupath_runtime;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO edupath_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE edupath IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO edupath_runtime;
ALTER DEFAULT PRIVILEGES FOR ROLE edupath IN SCHEMA public GRANT USAGE,SELECT ON SEQUENCES TO edupath_runtime;
REVOKE ALL ON schema_migrations FROM edupath_runtime;
REVOKE UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON audit_logs FROM edupath_runtime;
REVOKE CREATE ON SCHEMA public FROM edupath_runtime;
