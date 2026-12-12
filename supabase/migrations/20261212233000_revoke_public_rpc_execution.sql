-- Tighten default function privileges for administrator/customer RPCs.
-- These functions remain callable by authenticated users where required,
-- but must not inherit PostgreSQL's default PUBLIC EXECUTE grant.

revoke all on function public.bank_admin_customer_list() from public, anon;
grant execute on function public.bank_admin_customer_list() to authenticated;

revoke all on function public.bank_admin_message_list() from public, anon;
grant execute on function public.bank_admin_message_list() to authenticated;

revoke all on function public.bank_admin_mark_message_read(uuid) from public, anon;
grant execute on function public.bank_admin_mark_message_read(uuid) to authenticated;

revoke all on function public.bank_create_account() from public, anon;
grant execute on function public.bank_create_account() to authenticated;
