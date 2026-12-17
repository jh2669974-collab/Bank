-- Restore only the authenticated execution needed for self-service administrator registration.
-- bank_register_admin() derives the new administrator ID from auth.uid(), so callers
-- cannot register another user's account. The join-code generator remains service-only.
revoke all on function public.bank_register_admin() from public, anon;
grant execute on function public.bank_register_admin() to authenticated;
