-- Remove the retired account-number label from newly created customer accounts.
-- Keep the original authentication and administrator-invitation checks.
create or replace function public.bank_create_account()
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_country text;
  v_currency text;
  v_account_id uuid;
  v_admin uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in required';
  end if;

  select p.country
    into v_country
  from public.bank_profiles p
  where p.id = auth.uid();

  if v_country is null then
    raise exception 'Complete your profile first';
  end if;

  select ct.admin_id
    into v_admin
  from public.bank_customer_tenants ct
  where ct.customer_id = auth.uid();

  if v_admin is null then
    raise exception 'A valid administrator invitation code is required';
  end if;

  v_currency := public.bank_currency_for_country(v_country);

  select a.id
    into v_account_id
  from public.bank_accounts a
  where a.user_id = auth.uid()
  limit 1;

  if v_account_id is not null then
    return v_account_id;
  end if;

  insert into public.bank_accounts
    (id, customer_id, country_code, currency_code, balance, account_status,
     created_at, user_id, currency, account_number)
  values
    (gen_random_uuid(), auth.uid(), v_country, v_currency, 0, 'active',
     now(), auth.uid(), v_currency,
     upper(substr(encode(extensions.gen_random_bytes(8), 'hex'), 1, 12)))
  returning id into v_account_id;

  return v_account_id;
end;
$function$;

revoke all on function public.bank_create_account() from public, anon;
grant execute on function public.bank_create_account() to authenticated, service_role;
