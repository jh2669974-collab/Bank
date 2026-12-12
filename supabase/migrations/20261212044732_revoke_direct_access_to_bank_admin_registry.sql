-- The administrator registry is accessed only through guarded SECURITY DEFINER functions
-- and trusted server-side functions. Do not expose direct table access to browser roles.
revoke all on table public.bank_admins from public, anon, authenticated;
