-- BANK: admin-created customer account support.
-- This creates an internal account record only; it does not connect to payment rails.
create or replace function public.bank_admin_create_account(p_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_country text;
  v_currency text;
  v_account_id uuid;
  v_account_number text;
begin
  if coalesce(auth.role(), '') <> 'service_role'
     and (auth.uid() is null or not public.bank_is_admin()) then
    raise exception 'Administrator access required.';
  end if;

  select country into v_country
  from public.bank_profiles
  where id = p_user_id;

  if not found then
    raise exception 'Customer profile not found.';
  end if;

  v_country := coalesce(v_country, 'US');
  v_currency := case v_country
    when 'KR' then 'KRW'
    when 'JP' then 'JPY'
    when 'TH' then 'THB'
    when 'EU' then 'EUR'
    when 'MX' then 'MXN'
    when 'GB' then 'GBP'
    else 'USD'
  end;

  select id into v_account_id
  from public.bank_accounts
  where user_id = p_user_id
  limit 1;

  if v_account_id is not null then
    return v_account_id;
  end if;

  v_account_number := 'BANK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));

  insert into public.bank_accounts
    (user_id, customer_id, country_code, currency_code, currency, balance, account_status, account_number)
  values
    (p_user_id, p_user_id, v_country, v_currency, v_currency, 0, 'active', v_account_number)
  returning id into v_account_id;

  return v_account_id;
end;
$$;

revoke all on function public.bank_admin_create_account(uuid) from public;
grant execute on function public.bank_admin_create_account(uuid) to service_role;

-- Customer self-deposit is disabled. Administrators retain a separately guarded
-- adjustment path for their own internal BANK account.
revoke all on function public.bank_practice_deposit(numeric) from public, anon, authenticated;

create or replace function public.bank_admin_deposit(p_amount numeric)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $bank_admin$
begin
  if auth.uid() is null or not public.bank_is_admin() then
    raise exception 'Administrator access required.';
  end if;
  perform public.bank_practice_deposit(p_amount);
end;
$bank_admin$;

revoke all on function public.bank_admin_deposit(numeric) from public, anon;
grant execute on function public.bank_admin_deposit(numeric) to authenticated;
