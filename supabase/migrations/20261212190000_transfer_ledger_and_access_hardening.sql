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
  if v_sender_balance < p_amount then raise exception 'Insufficient available balance.'; end if;

  v_reference := 'TR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  v_sender_reference := v_reference || '-S';
  v_recipient_reference := v_reference || '-R';

  update public.bank_accounts set balance = balance - p_amount where id = v_sender_account
   returning public.bank_accounts.balance into v_sender_balance;
  update public.bank_accounts set balance = balance + p_amount where id = v_recipient_id;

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

revoke all on function public.bank_internal_transfer(text,text,text,text,numeric) from public, anon, authenticated;
revoke all on function public.bank_internal_transfer(text,text,text,text,numeric,uuid) from public, anon;
grant execute on function public.bank_internal_transfer(text,text,text,text,numeric,uuid) to authenticated;

revoke all on public.profiles, public.bank_profiles, public.bank_accounts,
  public.bank_transactions, public.bank_activity from authenticated;
grant select on public.profiles, public.bank_profiles, public.bank_accounts,
  public.bank_transactions, public.bank_activity to authenticated;
grant insert, update on public.bank_profiles to authenticated;
grant update on public.profiles to authenticated;

-- Permit the ledger activity types written by the internal transfer function.
alter table public.bank_activity
  drop constraint if exists bank_activity_activity_type_check;
alter table public.bank_activity
  add constraint bank_activity_activity_type_check
  check (activity_type = any (array[
    'practice_deposit'::text,
    'practice_transfer_sent'::text,
    'practice_transfer_received'::text,
    'admin_credit'::text,
    'transfer_request'::text,
    'refund'::text,
    'deposit'::text,
    'fun_deposit'::text,
    'fun_transfer_sent'::text,
    'fun_transfer_received'::text,
    'fast_deposit'::text,
    'fast_transfer_sent'::text,
    'fast_transfer_received'::text,
    'transfer_sent'::text,
    'transfer_received'::text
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

drop function if exists public.bank_fast_deposit(numeric);
drop function if exists public.bank_practice_deposit(numeric);
drop function if exists public.bank_fun_deposit(numeric);
drop function if exists public.bank_deposit(numeric);
drop function if exists public.bank_admin_deposit(numeric);
-- Remove the legacy transfer RPC so it cannot bypass the new ledger and idempotency checks.
drop function if exists public.bank_fast_transfer(text,text,text,text,text,numeric);
