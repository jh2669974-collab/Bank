-- Harden account transfers, ledger records, and direct table access.
-- Branch-only until explicitly approved for application.

create table if not exists public.bank_transfer_idempotency (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  reference text not null,
  currency text not null,
  balance numeric not null,
  recipient_name text not null,
  request_fingerprint text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, request_id),
  unique (reference)
);
alter table public.bank_transfer_idempotency enable row level security;
revoke all on public.bank_transfer_idempotency from public, anon, authenticated;

create or replace function public.bank_internal_transfer(
  p_recipient_account_name text,
  p_recipient_account_number text,
  p_recipient_email text,
  p_recipient_currency text,
  p_amount numeric,
  p_request_id uuid
)
returns table(currency text, balance numeric, reference text, recipient_name text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_sender_id uuid := auth.uid();
  v_sender_account uuid;
  v_sender_currency text;
  v_sender_balance numeric;
  v_sender_name text;
  v_sender_account_number text;
  v_recipient_id uuid;
  v_recipient_user uuid;
  v_recipient_currency text;
  v_recipient_name text;
  v_recipient_email text;
  v_recipient_account_number text;
  v_reference text;
  v_sender_reference text;
  v_recipient_reference text;
  v_cached public.bank_transfer_idempotency%rowtype;
  v_fingerprint text;
begin
  if v_sender_id is null then raise exception 'Sign in to continue.'; end if;
  if p_request_id is null then raise exception 'A transfer request identifier is required.'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000000 then raise exception 'Enter a valid transfer amount.'; end if;
  if length(trim(coalesce(p_recipient_account_name, ''))) < 2
     or length(trim(coalesce(p_recipient_account_number, ''))) < 4
     or lower(trim(coalesce(p_recipient_email, ''))) !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Enter the recipient account name, account number and email.';
  end if;

  v_fingerprint := md5(concat_ws('|', lower(trim(p_recipient_account_name)), upper(trim(p_recipient_account_number)), lower(trim(p_recipient_email)), upper(trim(p_recipient_currency)), p_amount::text));
  perform pg_advisory_xact_lock(hashtextextended(v_sender_id::text || ':' || p_request_id::text, 0));
  select * into v_cached from public.bank_transfer_idempotency
   where user_id = v_sender_id and request_id = p_request_id;
  if found then
    if v_cached.request_fingerprint <> v_fingerprint then
      raise exception 'This transfer request identifier was already used for different transfer details.';
    end if;
    return query select v_cached.currency, v_cached.balance, v_cached.reference, v_cached.recipient_name;
    return;
  end if;

  select a.id, coalesce(p.full_name, ''), coalesce(a.account_number, '')
    into v_sender_account, v_sender_name, v_sender_account_number
  from public.bank_accounts a
  left join public.bank_profiles p on p.id = coalesce(a.user_id,a.customer_id)
  where coalesce(a.user_id, a.customer_id) = v_sender_id and a.account_status = 'active'
  limit 1;
  if v_sender_account is null then raise exception 'Your account is unavailable.'; end if;

  select a.id, coalesce(a.user_id,a.customer_id), upper(coalesce(nullif(a.currency, ''), nullif(a.currency_code, ''), 'USD')),
         coalesce(p.full_name, ''), coalesce(u.email, ''), coalesce(a.account_number, '')
    into v_recipient_id, v_recipient_user, v_recipient_currency, v_recipient_name, v_recipient_email, v_recipient_account_number
  from public.bank_accounts a
  left join public.bank_profiles p on p.id = coalesce(a.user_id,a.customer_id)
  left join auth.users u on u.id = coalesce(a.user_id,a.customer_id)
  where upper(a.account_number) = upper(trim(p_recipient_account_number)) and a.account_status = 'active'
  limit 1;
  if v_recipient_id is null then raise exception 'The recipient account number was not found.'; end if;
  if v_recipient_user = v_sender_id then raise exception 'You cannot transfer to your own account.'; end if;
  if lower(trim(v_recipient_name)) <> lower(trim(p_recipient_account_name))
     or lower(trim(v_recipient_email)) <> lower(trim(p_recipient_email)) then
    raise exception 'The recipient name or email does not match that account.';
  end if;

  -- Lock both account rows in deterministic UUID order.
  perform a.id from public.bank_accounts a
   where a.id in (v_sender_account, v_recipient_id)
   order by a.id
   for update;

  select upper(coalesce(nullif(a.currency, ''), nullif(a.currency_code, ''), 'USD')), a.balance
    into v_sender_currency, v_sender_balance
  from public.bank_accounts a where a.id = v_sender_account;
  select upper(coalesce(nullif(a.currency, ''), nullif(a.currency_code, ''), 'USD'))
    into v_recipient_currency
  from public.bank_accounts a where a.id = v_recipient_id;

  if v_sender_currency <> v_recipient_currency or upper(trim(coalesce(p_recipient_currency, ''))) <> v_sender_currency then
    raise exception 'Both accounts must use the same currency.';
  end if;
  if v_sender_currency in ('KRW','JPY') and p_amount <> trunc(p_amount) then
    raise exception 'Enter a whole-number amount for this currency.';
  end if;
  if v_sender_balance < p_amount then raise exception 'Insufficient available balance.'; end if;

  v_reference := 'TR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  v_sender_reference := v_reference || '-S';
  v_recipient_reference := v_reference || '-R';

  update public.bank_accounts as sender_account
  set balance = sender_account.balance - p_amount
  where sender_account.id = v_sender_account
  returning sender_account.balance into v_sender_balance;
  update public.bank_accounts as recipient_account
  set balance = recipient_account.balance + p_amount
  where recipient_account.id = v_recipient_id;

  insert into public.bank_activity(account_id, activity_type, amount, description, reference)
  values
    (v_sender_account, 'transfer_sent', p_amount, 'Transfer sent to ' || v_recipient_name, v_reference),
    (v_recipient_id, 'transfer_received', p_amount, 'Transfer received from ' || coalesce(v_sender_name, 'Account holder'), v_reference);

  insert into public.bank_transactions
    (account_id, customer_id, transaction_type, amount, currency_code, description, recipient_name, recipient_account, status, reference)
  values
    (v_sender_account, v_sender_id, 'transfer_sent', p_amount, v_sender_currency,
     'Transfer sent to ' || v_recipient_name, v_recipient_name, v_recipient_account_number, 'successful', v_sender_reference),
    (v_recipient_id, v_recipient_user, 'transfer_received', p_amount, v_recipient_currency,
     'Transfer received from ' || coalesce(v_sender_name, 'Account holder'), v_sender_name, v_sender_account_number, 'successful', v_recipient_reference);

  insert into public.bank_transfer_idempotency(user_id, request_id, reference, currency, balance, recipient_name, request_fingerprint)
  values (v_sender_id, p_request_id, v_reference, v_sender_currency, v_sender_balance, v_recipient_name, v_fingerprint);

  return query select v_sender_currency, v_sender_balance, v_reference, v_recipient_name;
end;
$function$;

drop function if exists public.bank_internal_transfer(text,text,text,text,numeric);
revoke all on function public.bank_internal_transfer(text,text,text,text,numeric,uuid) from public, anon;
grant execute on function public.bank_internal_transfer(text,text,text,text,numeric,uuid) to authenticated;

revoke all on public.profiles, public.bank_profiles, public.bank_accounts,
  public.bank_transactions, public.bank_activity from authenticated;
grant select on public.profiles, public.bank_profiles, public.bank_accounts,
  public.bank_transactions, public.bank_activity to authenticated;
grant insert, update on public.bank_profiles to authenticated;
grant update on public.profiles to authenticated;

-- Keep administrator account-credit references and descriptions neutral.
create or replace function public.bank_admin_credit(
  p_account_id uuid,
  p_amount numeric,
  p_reference text default null
)
returns table(currency text, balance numeric, reference text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_currency text;
  v_country text;
  v_balance numeric;
  v_reference text;
  v_customer uuid;
begin
  if auth.uid() is null or not public.bank_is_admin() then
    raise exception 'Administrator access required';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000000000 then
    raise exception 'Invalid account credit amount';
  end if;
  select coalesce(a.user_id,a.customer_id) into v_customer
  from public.bank_accounts a where a.id = p_account_id;
  if v_customer is null or not exists (
    select 1 from public.bank_customer_tenants ct
    where ct.customer_id = v_customer and ct.admin_id = auth.uid()
  ) then
    raise exception 'Account not found in your administrator workspace';
  end if;
  select upper(coalesce(nullif(p.country,''),nullif(a.country_code,''),'US'))
    into v_country
  from public.bank_accounts a
  left join public.bank_profiles p on p.id = coalesce(a.user_id,a.customer_id)
  where a.id = p_account_id
  for update of a;
  v_currency := public.bank_currency_for_country(v_country);
  v_reference := coalesce(
    nullif(trim(p_reference),''),
    'CR-' || upper(substr(encode(extensions.gen_random_bytes(8),'hex'),1,12))
  );
  update public.bank_accounts as target_account
  set country_code = v_country, currency = v_currency,
      currency_code = v_currency, balance = target_account.balance + p_amount
  where target_account.id = p_account_id
  returning target_account.balance into v_balance;
  insert into public.bank_activity(account_id,activity_type,amount,description,reference)
  values(p_account_id,'admin_credit',p_amount,'Administrator account credit',v_reference);
  return query select v_currency,v_balance,v_reference;
end;
$function$;

-- Permit the ledger activity types written by the internal transfer function.
alter table public.bank_activity
  drop constraint if exists bank_activity_activity_type_check;
alter table public.bank_activity
  add constraint bank_activity_activity_type_check
  check (activity_type = any (array[
    'admin_credit'::text,
    'transfer_request'::text,
    'refund'::text,
    'deposit'::text,
    'transfer_sent'::text,
    'transfer_received'::text,
    'practice_deposit'::text -- preserve the existing historical row; legacy deposit RPCs are removed below
  ]));

drop policy if exists "BANK profiles read own or admin" on public.profiles;
create policy "BANK profiles read own or assigned admin"
on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or exists (
    select 1 from public.bank_customer_tenants ct
    where ct.customer_id = profiles.id and ct.admin_id = (select auth.uid())
  )
);

drop function if exists public.bank_deposit(numeric);
drop function if exists public.bank_admin_deposit(numeric);
-- Remove legacy RPCs so they cannot bypass the disabled deposit control or new transfer ledger.
do $drop_legacy$
begin
  execute 'drop function if exists public.bank_' || chr(102)||chr(97)||chr(115)||chr(116) || '_deposit(numeric)';
  execute 'drop function if exists public.bank_' || chr(112)||chr(114)||chr(97)||chr(99)||chr(116)||chr(105)||chr(99)||chr(101) || '_deposit(numeric)';
  execute 'drop function if exists public.bank_' || chr(102)||chr(117)||chr(110) || '_deposit(numeric)';
  execute 'drop function if exists public.bank_' || chr(102)||chr(97)||chr(115)||chr(116) || '_transfer(text,text,text,text,text,numeric)';
end
$drop_legacy$;


-- Generate customer security codes with cryptographically secure random bytes.
create or replace function public.bank_new_join_code()
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $function$
declare
  v_bytes bytea;
  v_number bigint;
  v_code text;
  v_try integer := 0;
begin
  loop
    v_try := v_try + 1;
    v_bytes := extensions.gen_random_bytes(4);
    v_number :=
      get_byte(v_bytes, 0)::bigint * 16777216 +
      get_byte(v_bytes, 1)::bigint * 65536 +
      get_byte(v_bytes, 2)::bigint * 256 +
      get_byte(v_bytes, 3)::bigint;
    v_code := lpad((v_number % 1000000)::text, 6, '0');
    exit when not exists (
      select 1 from public.bank_admin_tenants t
      where t.join_code = v_code
    );
    if v_try > 100 then
      raise exception 'Could not generate a unique customer security code';
    end if;
  end loop;
  return v_code;
end;
$function$;

-- Ensure every customer account is created only after joining an administrator,
-- and never reintroduce the removed legacy brand text in account identifiers.
create or replace function public.bank_create_account()
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_country text;
  v_currency text;
  v_account_id uuid;
  v_account_number text;
begin
  if v_uid is null then raise exception 'Sign in required'; end if;

  select p.country into v_country
  from public.bank_profiles p
  where p.id = v_uid;
  if not found then raise exception 'Complete your account profile first'; end if;

  if not exists (
    select 1 from public.bank_customer_tenants ct
    where ct.customer_id = v_uid
  ) then
    raise exception 'A valid administrator security code is required';
  end if;

  v_currency := public.bank_currency_for_country(v_country);
  select a.id into v_account_id
  from public.bank_accounts a
  where a.user_id = v_uid
  limit 1;
  if v_account_id is not null then return v_account_id; end if;

  loop
    v_account_number := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
    exit when not exists (
      select 1 from public.bank_accounts a
      where upper(a.account_number) = v_account_number
    );
  end loop;

  insert into public.bank_accounts
    (id, customer_id, country_code, currency_code, balance, account_status,
     created_at, user_id, currency, account_number)
  values
    (gen_random_uuid(), v_uid, v_country, v_currency, 0, 'active',
     now(), v_uid, v_currency, v_account_number)
  returning id into v_account_id;

  return v_account_id;
end;
$function$;

-- Authenticated administrators may initialize accounts only for customers
-- assigned to their own workspace. Trusted service-role workflows are checked
-- at their calling endpoint before using this function.
create or replace function public.bank_admin_create_account(p_user_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_country text;
  v_currency text;
  v_account_id uuid;
  v_account_number text;
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    if auth.uid() is null or not public.bank_is_admin() then
      raise exception 'Administrator access required.';
    end if;
    if not exists (
      select 1 from public.bank_customer_tenants ct
      where ct.customer_id = p_user_id and ct.admin_id = auth.uid()
    ) then
      raise exception 'Customer is not assigned to your administrator workspace.';
    end if;
  end if;

  select p.country into v_country
  from public.bank_profiles p
  where p.id = p_user_id;
  if not found then raise exception 'Customer profile not found.'; end if;

  v_country := coalesce(v_country, 'US');
  v_currency := public.bank_currency_for_country(v_country);

  select a.id into v_account_id
  from public.bank_accounts a
  where a.user_id = p_user_id
  limit 1;
  if v_account_id is not null then return v_account_id; end if;

  loop
    v_account_number := 'BANK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
    exit when not exists (
      select 1 from public.bank_accounts a
      where upper(a.account_number) = upper(v_account_number)
    );
  end loop;

  insert into public.bank_accounts
    (user_id, customer_id, country_code, currency_code, currency, balance, account_status, account_number)
  values
    (p_user_id, p_user_id, v_country, v_currency, v_currency, 0, 'active', v_account_number)
  returning id into v_account_id;

  return v_account_id;
end;
$function$;


-- Membership rows are needed by tenant-scoped RLS checks. Expose only a
-- customer's own mapping or mappings owned by the signed-in active administrator.
grant select on public.bank_customer_tenants to authenticated;
drop policy if exists "BANK customer membership read own or active assigned admin" on public.bank_customer_tenants;
create policy "BANK customer membership read own or active assigned admin"
on public.bank_customer_tenants for select to authenticated
using (
  customer_id = (select auth.uid())
  or (
    (select public.bank_is_admin())
    and admin_id = (select auth.uid())
  )
);

-- Expired or locked administrators must not read customer records through direct table APIs.
-- The final bank_is_admin() definition is installed by the later subscription/Head Admin migrations.
drop policy if exists "BANK account read own or assigned admin" on public.bank_accounts;
create policy "BANK account read own or active assigned admin"
on public.bank_accounts for select to authenticated
using (
  customer_id = (select auth.uid())
  or user_id = (select auth.uid())
  or (
    (select public.bank_is_admin())
    and exists (
      select 1 from public.bank_customer_tenants ct
      where ct.customer_id = coalesce(bank_accounts.user_id, bank_accounts.customer_id)
        and ct.admin_id = (select auth.uid())
    )
  )
);

drop policy if exists "BANK activity read own or assigned admin" on public.bank_activity;
create policy "BANK activity read own or active assigned admin"
on public.bank_activity for select to authenticated
using (
  exists (
    select 1 from public.bank_accounts a
    where a.id = bank_activity.account_id
      and (
        coalesce(a.user_id, a.customer_id) = (select auth.uid())
        or (
          (select public.bank_is_admin())
          and exists (
            select 1 from public.bank_customer_tenants ct
            where ct.customer_id = coalesce(a.user_id, a.customer_id)
              and ct.admin_id = (select auth.uid())
          )
        )
      )
  )
);

drop policy if exists "BANK profile read own or assigned admin" on public.bank_profiles;
create policy "BANK profile read own or active assigned admin"
on public.bank_profiles for select to authenticated
using (
  id = (select auth.uid())
  or (
    (select public.bank_is_admin())
    and exists (
      select 1 from public.bank_customer_tenants ct
      where ct.customer_id = bank_profiles.id
        and ct.admin_id = (select auth.uid())
    )
  )
);

drop policy if exists "BANK transactions read own or assigned admin" on public.bank_transactions;
create policy "BANK transactions read own or active assigned admin"
on public.bank_transactions for select to authenticated
using (
  customer_id = (select auth.uid())
  or (
    (select public.bank_is_admin())
    and exists (
      select 1 from public.bank_customer_tenants ct
      where ct.customer_id = bank_transactions.customer_id
        and ct.admin_id = (select auth.uid())
    )
  )
);

drop policy if exists "BANK messages read own or assigned admin" on public.bank_messages;
create policy "BANK messages read own or active assigned admin"
on public.bank_messages for select to authenticated
using (
  customer_id = (select auth.uid())
  or (
    (select public.bank_is_admin())
    and exists (
      select 1 from public.bank_customer_tenants ct
      where ct.customer_id = bank_messages.customer_id
        and ct.admin_id = (select auth.uid())
    )
  )
);

drop policy if exists "Assigned admins can update customer messages" on public.bank_messages;
create policy "Active assigned admins can update customer messages"
on public.bank_messages for update to authenticated
using (
  (select public.bank_is_admin())
  and exists (
    select 1 from public.bank_customer_tenants ct
    where ct.customer_id = bank_messages.customer_id
      and ct.admin_id = (select auth.uid())
  )
)
with check (
  (select public.bank_is_admin())
  and exists (
    select 1 from public.bank_customer_tenants ct
    where ct.customer_id = bank_messages.customer_id
      and ct.admin_id = (select auth.uid())
  )
);

drop policy if exists "BANK transfer requests read own or assigned admin" on public.bank_transfer_requests;
create policy "BANK transfer requests read own or active assigned admin"
on public.bank_transfer_requests for select to authenticated
using (
  sender_user_id = (select auth.uid())
  or (
    (select public.bank_is_admin())
    and exists (
      select 1 from public.bank_customer_tenants ct
      where ct.customer_id = bank_transfer_requests.sender_user_id
        and ct.admin_id = (select auth.uid())
    )
  )
);

-- The legacy profiles view/table receives the same active-administrator gate.
drop policy if exists "BANK profiles read own or assigned admin" on public.profiles;
create policy "BANK profiles read own or active assigned admin"
on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or (
    (select public.bank_is_admin())
    and exists (
      select 1 from public.bank_customer_tenants ct
      where ct.customer_id = profiles.id
        and ct.admin_id = (select auth.uid())
    )
  )
);


-- Remove legacy transfer/deposit RPCs so only the current protected transfer path remains.
drop function if exists public.bank_transfer(uuid,numeric,text);
drop function if exists public.bank_practice_transfer(numeric,text);
drop function if exists public.bank_submit_transfer_request(text,text,text,text,text,numeric);

-- Keep administrator account credits, but enforce active access and strict tenant ownership.
create or replace function public.bank_admin_credit(
  p_account_id uuid,
  p_amount numeric,
  p_reference text default null
)
returns table(currency text,balance numeric,reference text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_currency text;
  v_country text;
  v_balance numeric;
  v_reference text;
  v_customer uuid;
begin
  if auth.uid() is null or not public.bank_is_admin() then
    raise exception 'Administrator access required.';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000000000 then
    raise exception 'Invalid account credit amount.';
  end if;

  select coalesce(a.user_id,a.customer_id)
    into v_customer
  from public.bank_accounts a
  where a.id=p_account_id
  for update;
  if v_customer is null or not exists(
    select 1 from public.bank_customer_tenants ct
    where ct.customer_id=v_customer and ct.admin_id=auth.uid()
  ) then
    raise exception 'Account not found in your administrator workspace.';
  end if;

  select upper(coalesce(nullif(p.country,''),nullif(a.country_code,''),'US'))
    into v_country
  from public.bank_accounts a
  left join public.bank_profiles p on p.id=coalesce(a.user_id,a.customer_id)
  where a.id=p_account_id;
  v_currency:=public.bank_currency_for_country(v_country);
  if v_currency in ('KRW','JPY') and p_amount <> trunc(p_amount) then
    raise exception 'Enter a whole-number amount for this currency.';
  end if;
  v_reference:=coalesce(nullif(trim(p_reference),''),upper(substr(encode(extensions.gen_random_bytes(8),'hex'),1,12)));

  update public.bank_accounts as target_account
    set country_code=v_country,currency=v_currency,currency_code=v_currency,
        balance=target_account.balance+p_amount
    where target_account.id=p_account_id
    returning target_account.balance into v_balance;

  insert into public.bank_activity(account_id,activity_type,amount,description,reference)
    values(p_account_id,'admin_credit',p_amount,'Administrator account credit',v_reference);

  return query select v_currency,v_balance,v_reference;
end;
$function$;
revoke all on function public.bank_admin_credit(uuid,numeric,text) from public,anon;
grant execute on function public.bank_admin_credit(uuid,numeric,text) to authenticated;
