-- Protected Head Administrator and administrator access controls.
create table if not exists public.bank_head_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.bank_admin_access_controls (
  admin_id uuid primary key references auth.users(id) on delete cascade,
  access_locked boolean not null default false,
  free_access boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.bank_head_admins enable row level security;
alter table public.bank_admin_access_controls enable row level security;
revoke all on public.bank_head_admins, public.bank_admin_access_controls from public, anon, authenticated;
grant all on public.bank_head_admins, public.bank_admin_access_controls to service_role;

-- Bootstrap the already-existing Head Administrator account; no client can self-assign this role.
insert into public.bank_head_admins(user_id)
values ('8b09baf0-144b-4b96-8acd-356915b2ce5e')
on conflict(user_id) do nothing;

drop function if exists public.bank_admin_access_status();
create function public.bank_admin_access_status()
returns table(is_admin boolean, is_active boolean, expires_at timestamptz, is_head_admin boolean, access_locked boolean, free_access boolean)
language sql stable security definer set search_path = ''
as $function$
  select
    exists(select 1 from public.bank_admins a where a.user_id = auth.uid()),
    (
      exists(select 1 from public.bank_head_admins h where h.user_id = auth.uid())
      or (
        coalesce((select c.access_locked from public.bank_admin_access_controls c where c.admin_id = auth.uid()), false) = false
        and (
          coalesce((select c.free_access from public.bank_admin_access_controls c where c.admin_id = auth.uid()), false)
          or exists(select 1 from public.bank_admin_subscriptions s where s.admin_id = auth.uid() and s.expires_at > now())
        )
      )
    ) and exists(select 1 from public.bank_admins a where a.user_id = auth.uid()),
    (select s.expires_at from public.bank_admin_subscriptions s where s.admin_id = auth.uid()),
    exists(select 1 from public.bank_head_admins h where h.user_id = auth.uid()),
    coalesce((select c.access_locked from public.bank_admin_access_controls c where c.admin_id = auth.uid()), false),
    coalesce((select c.free_access from public.bank_admin_access_controls c where c.admin_id = auth.uid()), false);
$function$;
revoke all on function public.bank_admin_access_status() from public, anon;
grant execute on function public.bank_admin_access_status() to authenticated;

create or replace function public.bank_is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $function$
  select exists(select 1 from public.bank_admins a where a.user_id = auth.uid())
    and (
      exists(select 1 from public.bank_head_admins h where h.user_id = auth.uid())
      or (
        coalesce((select c.access_locked from public.bank_admin_access_controls c where c.admin_id = auth.uid()), false) = false
        and (
          coalesce((select c.free_access from public.bank_admin_access_controls c where c.admin_id = auth.uid()), false)
          or exists(select 1 from public.bank_admin_subscriptions s where s.admin_id = auth.uid() and s.expires_at > now())
        )
      )
    );
$function$;
revoke all on function public.bank_is_admin() from public, anon;
grant execute on function public.bank_is_admin() to authenticated, service_role;

-- A verified paid renewal clears a lock and grants exactly seven days from provider paid_at.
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
  if p_paid_at is null or p_paid_at > now() + interval '5 minutes' or p_paid_at < now() - interval '30 days' then
    raise exception 'The provider payment timestamp is invalid.';
  end if;
  select * into v_payment from public.bank_admin_subscription_payments where reference = p_reference for update;
  if not found then raise exception 'Payment reference was not found.'; end if;
  if v_payment.amount_kobo <> 750000 or v_payment.currency <> 'NGN' then
    raise exception 'The payment amount or currency is invalid.';
  end if;
  if v_payment.status = 'success' then
    select expires_at into v_expiry from public.bank_admin_subscriptions where admin_id = v_payment.admin_id;
    return v_expiry;
  end if;
  if v_payment.status <> 'pending' then raise exception 'This payment is not pending.'; end if;
  update public.bank_admin_subscription_payments
    set status='success', provider_transaction_id=p_provider_transaction_id, paid_at=p_paid_at
    where id=v_payment.id;
  insert into public.bank_admin_subscriptions(admin_id,expires_at,updated_at)
    values(v_payment.admin_id,p_paid_at + interval '7 days',now())
    on conflict(admin_id) do update set expires_at=excluded.expires_at,updated_at=now()
    returning expires_at into v_expiry;
  insert into public.bank_admin_access_controls(admin_id,access_locked,free_access,updated_at)
    values(v_payment.admin_id,false,false,now())
    on conflict(admin_id) do update set access_locked=false,free_access=false,updated_at=now();
  return v_expiry;
end;
$function$;
revoke all on function public.bank_apply_verified_admin_payment(text,text,timestamptz) from public, anon, authenticated;
grant execute on function public.bank_apply_verified_admin_payment(text,text,timestamptz) to service_role;

-- Retain the one-hour join-code guessing limit while checking administrator access.
create or replace function public.bank_join_with_code(p_code text)
returns uuid
language plpgsql volatile security definer set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_admin uuid;
  v_attempts integer;
begin
  if v_uid is null then raise exception 'Sign in is required'; end if;
  if exists(select 1 from public.bank_customer_tenants where customer_id = v_uid) then
    raise exception 'This customer account is already linked to an administrator';
  end if;

  insert into public.bank_join_code_attempts(customer_id,attempts,window_started_at)
  values(v_uid,1,now())
  on conflict(customer_id) do update set
    attempts=case
      when public.bank_join_code_attempts.window_started_at < now()-interval '1 hour' then 1
      else public.bank_join_code_attempts.attempts+1
    end,
    window_started_at=case
      when public.bank_join_code_attempts.window_started_at < now()-interval '1 hour' then now()
      else public.bank_join_code_attempts.window_started_at
    end
  returning attempts into v_attempts;

  -- Return normally for invalid attempts so the counter update is committed.
  if v_attempts > 10 then return null; end if;
  if p_code is null or p_code !~ '^[0-9]{6}$' then return null; end if;

  select t.admin_id into v_admin
  from public.bank_admin_tenants t
  join public.bank_admins a on a.user_id=t.admin_id
  left join public.bank_admin_subscriptions s on s.admin_id=t.admin_id
  left join public.bank_admin_access_controls c on c.admin_id=t.admin_id
  left join public.bank_head_admins h on h.user_id=t.admin_id
  where t.join_code=p_code
    and (
      h.user_id is not null
      or (
        coalesce(c.access_locked,false)=false
        and (coalesce(c.free_access,false) or s.expires_at>now())
      )
    );

  if v_admin is null then return null; end if;
  insert into public.bank_customer_tenants(customer_id,admin_id) values(v_uid,v_admin);
  return v_admin;
end;
$function$;
revoke all on function public.bank_join_with_code(text) from public, anon;
grant execute on function public.bank_join_with_code(text) to authenticated;


-- Locked or expired administrators must not retrieve or rotate customer join codes.
-- Head Administrators remain active through bank_is_admin().
create or replace function public.bank_admin_join_code()
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_code text;
begin
  if v_uid is null or not public.bank_is_admin() then
    raise exception 'Active administrator access required.';
  end if;

  select t.join_code into v_code
  from public.bank_admin_tenants t
  where t.admin_id = v_uid;

  if v_code is null then
    v_code := public.bank_new_join_code();
    insert into public.bank_admin_tenants(admin_id, join_code)
    values(v_uid, v_code);
  end if;

  return v_code;
end;
$function$;
revoke all on function public.bank_admin_join_code() from public, anon;
grant execute on function public.bank_admin_join_code() to authenticated;

create or replace function public.bank_rotate_join_code()
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_code text;
begin
  if v_uid is null or not public.bank_is_admin() then
    raise exception 'Active administrator access required.';
  end if;

  v_code := public.bank_new_join_code();
  update public.bank_admin_tenants
    set join_code = v_code
    where admin_id = v_uid;

  if not found then
    insert into public.bank_admin_tenants(admin_id, join_code)
    values(v_uid, v_code);
  end if;

  return v_code;
end;
$function$;
revoke all on function public.bank_rotate_join_code() from public, anon;
grant execute on function public.bank_rotate_join_code() to authenticated;
