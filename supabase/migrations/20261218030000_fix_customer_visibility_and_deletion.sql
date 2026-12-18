-- Restore visibility of every customer profile to Head Admin, including profiles that do not yet have an account.
-- Keep regular administrators restricted to their assigned workspace.
create or replace function public.bank_admin_customer_list()
returns table(
  profile_id uuid, account_id uuid, full_name text, email text, country text,
  phone text, currency text, balance numeric, account_number text, avatar_url text
)
language plpgsql stable security definer set search_path = ''
as $function$
begin
  if auth.uid() is null or not public.bank_is_admin() then
    raise exception 'Administrator access required';
  end if;
  if exists(select 1 from public.bank_head_admins h where h.user_id=auth.uid()) then
    return query
    select p.id,a.id,p.full_name::text,u.email::text,p.country::text,p.phone::text,
      coalesce(a.currency,a.currency_code,public.bank_currency_for_country(coalesce(nullif(p.country,''),'US')))::text,
      coalesce(a.balance,0)::numeric,a.account_number::text,p.avatar_url::text
    from public.bank_profiles p
    join auth.users u on u.id=p.id
    left join public.bank_accounts a on coalesce(a.user_id,a.customer_id)=p.id
    where not exists(select 1 from public.bank_admins adm where adm.user_id=p.id)
    order by p.created_at desc;
    return;
  end if;
  return query
  select p.id,a.id,p.full_name::text,u.email::text,p.country::text,p.phone::text,
    public.bank_currency_for_country(coalesce(nullif(p.country,''),nullif(a.country_code,''),'US'))::text,
    a.balance::numeric,a.account_number::text,p.avatar_url::text
  from public.bank_profiles p
  join public.bank_customer_tenants ct on ct.customer_id=p.id and ct.admin_id=auth.uid()
  join public.bank_accounts a on coalesce(a.user_id,a.customer_id)=p.id
  join auth.users u on u.id=p.id
  order by p.created_at desc;
end $function$;

-- Atomically remove customer-facing records while preserving the financial transaction ledger.
create or replace function public.bank_admin_delete_customer(p_admin_id uuid,p_customer_id uuid)
returns void language plpgsql security definer set search_path = ''
as $function$
declare v_account_ids uuid[];
begin
  if coalesce(auth.role(), '') <> 'service_role' then raise exception 'Service role access required.'; end if;
  if p_admin_id is null or p_customer_id is null or p_admin_id=p_customer_id then raise exception 'Invalid administrator or customer account.'; end if;
  if not exists(select 1 from public.bank_head_admins h where h.user_id=p_admin_id)
     and not exists(select 1 from public.bank_customer_tenants ct where ct.customer_id=p_customer_id and ct.admin_id=p_admin_id) then
    raise exception 'Customer is not assigned to this administrator.';
  end if;
  if exists(select 1 from public.bank_head_admins h where h.user_id=p_customer_id) then raise exception 'The protected Head Admin account cannot be deleted.'; end if;
  select coalesce(array_agg(a.id),array[]::uuid[]) into v_account_ids
    from public.bank_accounts a where coalesce(a.user_id,a.customer_id)=p_customer_id;
  update public.bank_transactions set customer_id=null where customer_id=p_customer_id;
  if cardinality(v_account_ids)>0 then update public.bank_transactions set account_id=null where account_id=any(v_account_ids); end if;
  update public.bank_announcements set created_by=null where created_by=p_customer_id;
  delete from public.bank_messages where customer_id=p_customer_id;
  delete from public.bank_transfer_requests where sender_user_id=p_customer_id or sender_account_id=any(v_account_ids);
  delete from public.bank_transfer_idempotency where user_id=p_customer_id;
  delete from public.bank_join_code_attempts where customer_id=p_customer_id;
  delete from public.bank_accounts where id=any(v_account_ids);
  delete from public.bank_profiles where id=p_customer_id;
  delete from public.profiles where id=p_customer_id;
  delete from public.bank_customer_tenants where customer_id=p_customer_id;
end;
$function$;
revoke all on function public.bank_admin_delete_customer(uuid,uuid) from public,anon,authenticated;
grant execute on function public.bank_admin_delete_customer(uuid,uuid) to service_role;
