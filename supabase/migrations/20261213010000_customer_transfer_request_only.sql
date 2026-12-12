-- Replace customer-to-customer money movement with a non-monetary transfer request.
-- Customer balances are not debited or credited by this workflow.

drop function if exists public.bank_internal_transfer(text,text,text,text,numeric,uuid);
drop function if exists public.bank_internal_transfer(text,text,text,text,numeric);

create or replace function public.bank_create_transfer_request(
  p_recipient_bank_name text,
  p_recipient_account_name text,
  p_recipient_account_number text,
  p_recipient_email text,
  p_recipient_currency text,
  p_amount numeric
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_account_id uuid;
  v_currency text;
  v_request_id uuid;
begin
  if v_user_id is null then
    raise exception 'Sign in to continue.';
  end if;
  if length(trim(coalesce(p_recipient_bank_name,''))) < 2
     or length(trim(coalesce(p_recipient_account_name,''))) < 2
     or length(trim(coalesce(p_recipient_account_number,''))) < 4
     or lower(trim(coalesce(p_recipient_email,''))) !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Enter the recipient bank, account name, account number and email.';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000000 then
    raise exception 'Enter a valid request amount.';
  end if;
  if upper(trim(coalesce(p_recipient_currency,''))) not in ('USD','KRW','JPY','THB','EUR','MXN','GBP') then
    raise exception 'Choose a supported recipient currency.';
  end if;

  select a.id, upper(coalesce(nullif(a.currency,''),nullif(a.currency_code,''),'USD'))
    into v_account_id, v_currency
  from public.bank_accounts a
  where coalesce(a.user_id,a.customer_id)=v_user_id
    and a.account_status='active'
  order by a.created_at
  limit 1;

  if v_account_id is null then
    raise exception 'Your account is unavailable.';
  end if;

  insert into public.bank_transfer_requests(
    sender_user_id,sender_account_id,recipient_bank_name,recipient_account_name,
    recipient_account_number,recipient_email,amount,currency,recipient_currency,status
  ) values (
    v_user_id,v_account_id,trim(p_recipient_bank_name),trim(p_recipient_account_name),
    trim(p_recipient_account_number),lower(trim(p_recipient_email)),p_amount,
    v_currency,upper(trim(p_recipient_currency)),'pending'
  ) returning id into v_request_id;

  return v_request_id;
end;
$function$;

revoke all on function public.bank_create_transfer_request(text,text,text,text,text,numeric) from public, anon;
grant execute on function public.bank_create_transfer_request(text,text,text,text,text,numeric) to authenticated;
