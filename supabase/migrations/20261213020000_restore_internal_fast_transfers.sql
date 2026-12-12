-- Restore account-to-account FAST transfers with idempotency and a shared ledger.
-- The request-only RPC is retired; no customer account records are deleted.

create or replace function public.bank_internal_transfer(
  p_recipient_bank_name text,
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
  v_recipient_country text;
  v_expected_bank text;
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
  if length(trim(coalesce(p_recipient_bank_name, ''))) < 2 then raise exception 'Enter the recipient bank name.'; end if;
  if length(trim(coalesce(p_recipient_account_name, ''))) < 2
     or length(trim(coalesce(p_recipient_account_number, ''))) < 4
     or lower(trim(coalesce(p_recipient_email, ''))) !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Enter the recipient account name, account number and email.';
  end if;

  v_fingerprint := md5(concat_ws('|', lower(trim(p_recipient_bank_name)), lower(trim(p_recipient_account_name)), upper(trim(p_recipient_account_number)), lower(trim(p_recipient_email)), upper(trim(p_recipient_currency)), p_amount::text));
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

  select a.id, coalesce(a.user_id,a.customer_id), upper(coalesce(nullif(a.currency, ''), nullif(a.currency_code, ''), 'USD')), upper(coalesce(a.country_code,'')),
         coalesce(p.full_name, ''), coalesce(u.email, ''), coalesce(a.account_number, '')
    into v_recipient_id, v_recipient_user, v_recipient_currency, v_recipient_country, v_recipient_name, v_recipient_email, v_recipient_account_number
  from public.bank_accounts a
  left join public.bank_profiles p on p.id = coalesce(a.user_id,a.customer_id)
  left join auth.users u on u.id = coalesce(a.user_id,a.customer_id)
  where upper(a.account_number) = upper(trim(p_recipient_account_number)) and a.account_status = 'active'
  limit 1;
  if v_recipient_id is null then raise exception 'The recipient account number was not found.'; end if;
  v_expected_bank := case v_recipient_country
    when 'US' then 'Chase'
    when 'KR' then 'KB Kookmin Bank'
    when 'JP' then 'MUFG Bank'
    when 'TH' then 'Kasikornbank'
    when 'EU' then 'Revolut'
    when 'MX' then 'BBVA'
    when 'GB' then 'HSBC'
    else null
  end;
  if v_expected_bank is null or lower(trim(p_recipient_bank_name)) <> lower(v_expected_bank) then
    raise exception 'The recipient bank name does not match the selected account.';
  end if;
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
    (v_sender_account, 'transfer_sent', p_amount, 'Transfer sent to ' || v_recipient_name || ' (' || trim(p_recipient_bank_name) || ')', v_reference),
    (v_recipient_id, 'transfer_received', p_amount, 'Transfer received from ' || coalesce(v_sender_name, 'Account holder'), v_reference);

  insert into public.bank_transactions
    (account_id, customer_id, transaction_type, amount, currency_code, description, recipient_name, recipient_account, status, reference)
  values
    (v_sender_account, v_sender_id, 'transfer_sent', p_amount, v_sender_currency,
     'Transfer sent to ' || v_recipient_name || ' (' || trim(p_recipient_bank_name) || ')', v_recipient_name, v_recipient_account_number, 'successful', v_sender_reference),
    (v_recipient_id, v_recipient_user, 'transfer_received', p_amount, v_recipient_currency,
     'Transfer received from ' || coalesce(v_sender_name, 'Account holder'), v_sender_name, v_sender_account_number, 'successful', v_recipient_reference);

  insert into public.bank_transfer_idempotency(user_id, request_id, reference, currency, balance, recipient_name, request_fingerprint)
  values (v_sender_id, p_request_id, v_reference, v_sender_currency, v_sender_balance, v_recipient_name, v_fingerprint);

  return query select v_sender_currency, v_sender_balance, v_reference, v_recipient_name;
end;
$function$;


revoke all on function public.bank_internal_transfer(text,text,text,text,text,numeric,uuid) from public, anon;
grant execute on function public.bank_internal_transfer(text,text,text,text,text,numeric,uuid) to authenticated;
drop function if exists public.bank_create_transfer_request(text,text,text,text,text,numeric);
