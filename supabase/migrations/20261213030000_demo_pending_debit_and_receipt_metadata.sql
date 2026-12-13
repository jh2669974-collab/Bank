-- Add atomic DEMO debits and sender-aware credited receipts.
alter table public.bank_transfer_requests
  add column if not exists request_id uuid,
  add column if not exists reference text,
  add column if not exists reason text;
create unique index if not exists bank_transfer_requests_sender_request_uidx
  on public.bank_transfer_requests(sender_user_id,request_id) where request_id is not null;
create unique index if not exists bank_transfer_requests_reference_uidx
  on public.bank_transfer_requests(reference) where reference is not null;

alter table public.bank_transactions
  add column if not exists sender_name text,
  add column if not exists recipient_bank text,
  add column if not exists reason text;

create or replace function public.bank_create_demo_transfer_request(
  p_recipient_bank_name text,
  p_recipient_account_name text,
  p_recipient_account_number text,
  p_recipient_email text,
  p_recipient_currency text,
  p_amount numeric,
  p_request_id uuid,
  p_reason text
)
returns table(currency text,balance numeric,reference text,recipient_name text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_account_id uuid;
  v_currency text;
  v_balance numeric;
  v_reference text;
  v_recipient_name text := trim(coalesce(p_recipient_account_name,''));
  v_fingerprint text;
  v_cached public.bank_transfer_idempotency%rowtype;
begin
  if v_user_id is null then raise exception 'Sign in to continue.'; end if;
  if p_request_id is null then raise exception 'A DEMO request identifier is required.'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000000 then raise exception 'Enter a valid amount.'; end if;
  if length(trim(coalesce(p_recipient_bank_name,''))) < 2
     or length(v_recipient_name) < 2
     or length(trim(coalesce(p_recipient_account_number,''))) < 4
     or lower(trim(coalesce(p_recipient_email,''))) !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Enter valid recipient details.';
  end if;
  if upper(trim(coalesce(p_recipient_currency,''))) not in ('USD','KRW','JPY','THB','EUR','MXN','GBP') then
    raise exception 'Choose a supported currency.';
  end if;
  if length(trim(coalesce(p_reason,'')))=0 or length(p_reason)>5000 then
    raise exception 'A published DEMO reason is required.';
  end if;

  v_fingerprint:=md5(concat_ws('|',lower(trim(p_recipient_bank_name)),lower(v_recipient_name),
    upper(trim(p_recipient_account_number)),lower(trim(p_recipient_email)),
    upper(trim(p_recipient_currency)),p_amount::text,trim(p_reason)));
  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text||':'||p_request_id::text,0));
  select * into v_cached from public.bank_transfer_idempotency
   where user_id=v_user_id and request_id=p_request_id;
  if found then
    if v_cached.request_fingerprint<>v_fingerprint then
      raise exception 'This DEMO request identifier was already used for different details.';
    end if;
    return query select v_cached.currency,v_cached.balance,v_cached.reference,v_cached.recipient_name;
    return;
  end if;

  select a.id,upper(coalesce(nullif(a.currency,''),nullif(a.currency_code,''),'USD')),a.balance
    into v_account_id,v_currency,v_balance
  from public.bank_accounts a
  where coalesce(a.user_id,a.customer_id)=v_user_id and a.account_status='active'
  order by a.created_at limit 1 for update;
  if v_account_id is null then raise exception 'Your account is unavailable.'; end if;
  if upper(trim(p_recipient_currency))<>v_currency then
    raise exception 'The recipient currency must match your account currency for this DEMO request.';
  end if;
  if v_currency in ('KRW','JPY') and p_amount<>trunc(p_amount) then
    raise exception 'Enter a whole-number amount for this currency.';
  end if;
  if v_balance<p_amount then raise exception 'Insufficient available balance.'; end if;

  v_reference:='FAST-PEND-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,16));
  update public.bank_accounts target_account
    set balance=target_account.balance-p_amount
    where target_account.id=v_account_id
    returning target_account.balance into v_balance;

  insert into public.bank_transfer_requests(
    sender_user_id,sender_account_id,recipient_bank_name,recipient_account_name,
    recipient_account_number,recipient_email,amount,currency,recipient_currency,status,
    request_id,reference,reason
  ) values (
    v_user_id,v_account_id,trim(p_recipient_bank_name),v_recipient_name,
    trim(p_recipient_account_number),lower(trim(p_recipient_email)),p_amount,
    v_currency,v_currency,'pending',p_request_id,v_reference,trim(p_reason)
  );

  insert into public.bank_activity(account_id,activity_type,amount,description,reference)
    values(v_account_id,'transfer_sent',p_amount,
      'DEMO pending debit to '||v_recipient_name,v_reference);

  insert into public.bank_transactions(
    account_id,customer_id,transaction_type,amount,currency_code,description,
    recipient_name,recipient_account,status,reference,recipient_bank,reason
  ) values (
    v_account_id,v_user_id,'transfer_sent',p_amount,v_currency,
    'DEMO pending debit to '||v_recipient_name,v_recipient_name,
    trim(p_recipient_account_number),'pending',v_reference,
    trim(p_recipient_bank_name),trim(p_reason)
  );

  insert into public.bank_transfer_idempotency(
    user_id,request_id,reference,currency,balance,recipient_name,request_fingerprint
  ) values(v_user_id,p_request_id,v_reference,v_currency,v_balance,v_recipient_name,v_fingerprint);

  return query select v_currency,v_balance,v_reference,v_recipient_name;
end;
$function$;
revoke all on function public.bank_create_demo_transfer_request(text,text,text,text,text,numeric,uuid,text) from public,anon;
grant execute on function public.bank_create_demo_transfer_request(text,text,text,text,text,numeric,uuid,text) to authenticated;

create or replace function public.bank_admin_credit_with_sender(
  p_account_id uuid,p_amount numeric,p_reference text,p_sender_name text
)
returns table(currency text,balance numeric,reference text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_credit record;
  v_customer uuid;
  v_sender text:=trim(coalesce(p_sender_name,''));
begin
  if auth.uid() is null or not public.bank_is_admin() then
    raise exception 'Administrator access required.';
  end if;
  if length(v_sender)<2 or length(v_sender)>160 then
    raise exception 'Enter a valid sender name.';
  end if;
  select * into v_credit from public.bank_admin_credit(p_account_id,p_amount,p_reference);
  select coalesce(a.user_id,a.customer_id) into v_customer
    from public.bank_accounts a where a.id=p_account_id;
  insert into public.bank_transactions(
    account_id,customer_id,transaction_type,amount,currency_code,description,
    recipient_name,status,reference,sender_name
  ) values (
    p_account_id,v_customer,'credit_received',p_amount,v_credit.currency,
    'DEMO credit received from '||v_sender,v_sender,'completed',v_credit.reference,v_sender
  );
  return query select v_credit.currency,v_credit.balance,v_credit.reference;
end;
$function$;

revoke all on function public.bank_admin_credit_with_sender(uuid,numeric,text,text) from public,anon;
grant execute on function public.bank_admin_credit_with_sender(uuid,numeric,text,text) to authenticated;
