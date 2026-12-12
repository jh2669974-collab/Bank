-- Weekly paid administrator access through Paystack.
-- Amount is NGN 7,500 (750,000 kobo) for seven days.
create table if not exists public.bank_admin_subscriptions (
  admin_id uuid primary key references auth.users(id) on delete cascade,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);
create table if not exists public.bank_admin_subscription_payments (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references auth.users(id) on delete cascade,
  reference text not null unique,
  amount_kobo bigint not null check (amount_kobo = 750000),
  currency text not null default 'NGN' check (currency = 'NGN'),
  status text not null default 'pending' check (status in ('pending','success','failed')),
  provider_transaction_id text unique,
  authorization_url text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists bank_admin_subscription_payments_admin_created_idx
  on public.bank_admin_subscription_payments(admin_id, created_at desc);
alter table public.bank_admin_subscriptions enable row level security;
alter table public.bank_admin_subscription_payments enable row level security;
revoke all on public.bank_admin_subscriptions, public.bank_admin_subscription_payments from public, anon, authenticated;
grant all on public.bank_admin_subscriptions, public.bank_admin_subscription_payments to service_role;

create or replace function public.bank_admin_access_status()
returns table(is_admin boolean, is_active boolean, expires_at timestamptz)
language sql stable security definer set search_path = ''
as $function$
  select
    exists(select 1 from public.bank_admins a where a.user_id = auth.uid()),
    exists(
      select 1 from public.bank_admins a
      join public.bank_admin_subscriptions s on s.admin_id = a.user_id
      where a.user_id = auth.uid() and s.expires_at > now()
    ),
    (select s.expires_at from public.bank_admin_subscriptions s where s.admin_id = auth.uid());
$function$;
revoke all on function public.bank_admin_access_status() from public, anon;
grant execute on function public.bank_admin_access_status() to authenticated;

create or replace function public.bank_is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $function$
  select exists(
    select 1 from public.bank_admins a
    join public.bank_admin_subscriptions s on s.admin_id = a.user_id
    where a.user_id = auth.uid() and s.expires_at > now()
  );
$function$;
revoke all on function public.bank_is_admin() from public, anon;
grant execute on function public.bank_is_admin() to authenticated, service_role;

-- Only the trusted server (service_role) can activate an already provider-verified payment.
create or replace function public.bank_apply_verified_admin_payment(
  p_reference text,
  p_provider_transaction_id text,
  p_paid_at timestamptz default now()
)
returns timestamptz
language plpgsql security definer set search_path = ''
as $function$
declare
  v_payment public.bank_admin_subscription_payments%rowtype;
  v_expiry timestamptz;
begin
  if nullif(trim(p_reference), '') is null or nullif(trim(p_provider_transaction_id), '') is null then
    raise exception 'Payment reference and provider transaction ID are required.';
  end if;
  select * into v_payment
  from public.bank_admin_subscription_payments
  where reference = p_reference
  for update;
  if not found then raise exception 'Payment reference was not found.'; end if;
  if v_payment.amount_kobo <> 750000 or v_payment.currency <> 'NGN' then
    raise exception 'The payment amount or currency is invalid.';
  end if;
  if v_payment.status = 'success' then
    select expires_at into v_expiry from public.bank_admin_subscriptions where admin_id = v_payment.admin_id;
    return v_expiry;
  end if;
  if v_payment.status <> 'pending' then raise exception 'This payment is not pending.'; end if;

  if p_paid_at is null or p_paid_at > now() + interval '5 minutes' or p_paid_at < now() - interval '30 days' then
    raise exception 'The provider payment timestamp is invalid.';
  end if;

  update public.bank_admin_subscription_payments
  set status = 'success', provider_transaction_id = p_provider_transaction_id, paid_at = p_paid_at
  where id = v_payment.id;

  insert into public.bank_admin_subscriptions(admin_id, expires_at, updated_at)
  values(v_payment.admin_id, p_paid_at + interval '7 days', now())
  on conflict(admin_id) do update
    set expires_at = excluded.expires_at,
        updated_at = now()
  returning expires_at into v_expiry;
  return v_expiry;
end;
$function$;
revoke all on function public.bank_apply_verified_admin_payment(text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.bank_apply_verified_admin_payment(text,text,timestamptz) to service_role;

-- Expired administrators cannot use admin RPCs or generate usable customer codes.
create or replace function public.bank_admin_join_code()
returns text language plpgsql volatile security definer set search_path = ''
as $function$
declare v_uid uuid := auth.uid(); v_code text;
begin
  if v_uid is null or not public.bank_is_admin() then raise exception 'Administrator access required. Renew your access to continue.'; end if;
  select join_code into v_code from public.bank_admin_tenants where admin_id = v_uid;
  if v_code is null then
    v_code := public.bank_new_join_code();
    insert into public.bank_admin_tenants(admin_id, join_code) values(v_uid, v_code);
  end if;
  return v_code;
end;
$function$;
create or replace function public.bank_rotate_join_code()
returns text language plpgsql volatile security definer set search_path = ''
as $function$
declare v_uid uuid := auth.uid(); v_code text;
begin
  if v_uid is null or not public.bank_is_admin() then raise exception 'Administrator access required. Renew your access to continue.'; end if;
  v_code := public.bank_new_join_code();
  update public.bank_admin_tenants set join_code = v_code where admin_id = v_uid;
  if not found then insert into public.bank_admin_tenants(admin_id, join_code) values(v_uid, v_code); end if;
  return v_code;
end;
$function$;

create or replace function public.bank_join_with_code(p_code text)
returns uuid language plpgsql volatile security definer set search_path = ''
as $function$
declare v_uid uuid := auth.uid(); v_admin uuid;
begin
  if v_uid is null then raise exception 'Sign in is required'; end if;
  if p_code is null or p_code !~ '^[0-9]{6}$' then raise exception 'Enter a valid six-digit administrator code'; end if;
  if exists(select 1 from public.bank_customer_tenants where customer_id = v_uid) then
    raise exception 'This customer account is already linked to an administrator';
  end if;
  select t.admin_id into v_admin
  from public.bank_admin_tenants t
  join public.bank_admin_subscriptions s on s.admin_id = t.admin_id and s.expires_at > now()
  where t.join_code = p_code;
  if v_admin is null then raise exception 'The administrator code is invalid or the administrator access has expired.'; end if;
  insert into public.bank_customer_tenants(customer_id, admin_id) values(v_uid, v_admin);
  return v_admin;
end;
$function$;
revoke all on function public.bank_admin_join_code() from public, anon;
revoke all on function public.bank_rotate_join_code() from public, anon;
revoke all on function public.bank_join_with_code(text) from public, anon;
grant execute on function public.bank_admin_join_code() to authenticated;
grant execute on function public.bank_rotate_join_code() to authenticated;
grant execute on function public.bank_join_with_code(text) to authenticated;

-- Per-customer administrator transfer history from the completed transfer ledger.
create or replace function public.bank_admin_customer_transfer_history(p_customer_id uuid)
returns table(
  transaction_id uuid,
  transaction_type text,
  amount numeric,
  currency text,
  description text,
  recipient_name text,
  recipient_account text,
  status text,
  reference text,
  created_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $function$
begin
  if auth.uid() is null or not public.bank_is_admin() then
    raise exception 'Administrator access required. Renew your access to continue.';
  end if;
  if p_customer_id is null or not exists(
    select 1 from public.bank_customer_tenants ct
    where ct.customer_id = p_customer_id and ct.admin_id = auth.uid()
  ) then raise exception 'Customer not found in your administrator workspace.'; end if;
  return query
  select t.id, t.transaction_type::text, t.amount::numeric, t.currency_code::text,
         t.description::text, t.recipient_name::text, t.recipient_account::text,
         t.status::text, t.reference::text, t.created_at
  from public.bank_transactions t
  where t.customer_id = p_customer_id
    and t.transaction_type in ('transfer_sent','transfer_received')
  order by t.created_at desc
  limit 100;
end;
$function$;
revoke all on function public.bank_admin_customer_transfer_history(uuid) from public, anon;
grant execute on function public.bank_admin_customer_transfer_history(uuid) to authenticated;
