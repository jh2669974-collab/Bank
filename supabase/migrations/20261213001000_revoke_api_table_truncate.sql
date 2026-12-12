-- Remove table-wide truncate capability from API roles.
-- TRUNCATE bypasses row-level security, so it must never be granted to
-- ordinary signed-in or anonymous API users.
revoke truncate on all tables in schema public from public, anon, authenticated;

-- Keep future tables created by the migration owner from inheriting this grant.
alter default privileges for role postgres in schema public
  revoke truncate on tables from public, anon, authenticated;
