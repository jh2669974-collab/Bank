-- Delete one customer within the administrator's own workspace.
-- The endpoint blocks sign-in first; this function performs all relational
-- cleanup in a single PostgreSQL transaction and is callable only by service_role.

create or replace function public.bank_admin_delete_customer(
  p_admin_id uuid,
  p_customer_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_account_ids uuid[];
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'Service role access required.';
  end if;
  if p_admin_id is null or p_customer_id is null or p_admin_id = p_customer_id then
    raise exception 'Invalid administrator or customer account.';
  end if;
  if not exists (
    select 1 from public.bank_customer_tenants ct
    where ct.customer_id = p_customer_id
      and ct.admin_id = p_admin_id
  ) then
    raise exception 'Customer is not assigned to this administrator.';
  end if;

  select coalesce(array_agg(a.id), array[]::uuid[])
    into v_account_ids
  from public.bank_accounts a
  where coalesce(a.user_id, a.customer_id) = p_customer_id;

  -- Remove dependent ledger and request rows before account records.
  delete from public.bank_transactions t
  where t.customer_id = p_customer_id
     or t.account_id = any(v_account_ids);

  delete from public.bank_transfer_requests r
  where r.sender_user_id = p_customer_id
     or r.sender_account_id = any(v_account_ids);

  delete from public.bank_messages m
  where m.customer_id = p_customer_id;

  delete from public.bank_activity a
  where a.account_id = any(v_account_ids);

  delete from public.bank_transfer_idempotency i
  where i.user_id = p_customer_id;

  delete from public.bank_join_code_attempts j
  where j.customer_id = p_customer_id;

  delete from public.bank_accounts a
  where a.id = any(v_account_ids);

  delete from public.bank_profiles p
  where p.id = p_customer_id;

  delete from public.profiles p
  where p.id = p_customer_id;

  delete from public.bank_customer_tenants ct
  where ct.customer_id = p_customer_id
    and ct.admin_id = p_admin_id;
end;
$function$;

revoke all on function public.bank_admin_delete_customer(uuid,uuid) from public, anon, authenticated;
grant execute on function public.bank_admin_delete_customer(uuid,uuid) to service_role;
