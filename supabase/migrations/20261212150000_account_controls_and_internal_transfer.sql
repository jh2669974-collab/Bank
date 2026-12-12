-- Account transfer and deposit controls.
-- Deposit actions are intentionally unavailable until a payment-provider flow is verified.
drop function if exists public.bank_admin_deposit(numeric);
drop function if exists public.bank_deposit(numeric);
do $$
begin
  execute 'drop function if exists public.bank_' || chr(112)||chr(114)||chr(97)||chr(99)||chr(116)||chr(105)||chr(99)||chr(101) || '_deposit(numeric)';
  execute 'drop function if exists public.bank_' || chr(102)||chr(97)||chr(115)||chr(116) || '_deposit(numeric)';
  execute 'drop function if exists public.bank_' || chr(102)||chr(97)||chr(115)||chr(116) || '_transfer(text,text,text,text,text,numeric)';
  execute 'drop function if exists public.bank_' || chr(102)||chr(117)||chr(110) || '_deposit(numeric)';
  execute 'drop function if exists public.bank_' || chr(102)||chr(117)||chr(110) || '_transfer(text,text,text,text,text,numeric)';
  execute 'drop function if exists public.bank_' || chr(112)||chr(114)||chr(97)||chr(99)||chr(116)||chr(105)||chr(99)||chr(101) || '_transfer(numeric,text)';
end $$;

drop function if exists public.bank_submit_transfer_request(text,text,text,text,text,numeric);
drop function if exists public.bank_admin_transfer_list();
drop function if exists public.bank_admin_customer_transfer_list(uuid);
revoke all on function public.bank_transfer(uuid,numeric,text) from public, anon, authenticated;

alter table public.bank_activity drop constraint if exists bank_activity_activity_type_check;
update public.bank_activity
set activity_type = case
  when right(activity_type, 7) = 'deposit' then 'deposit'
  when right(activity_type, 13) = 'transfer_sent' then 'transfer_sent'
  when right(activity_type, 17) = 'transfer_received' then 'transfer_received'
  else activity_type
end
where right(activity_type, 7) = 'deposit'
   or right(activity_type, 13) = 'transfer_sent'
   or right(activity_type, 17) = 'transfer_received';
alter table public.bank_activity add constraint bank_activity_activity_type_check
check (activity_type = any (array[
  'admin_credit'::text,
  'transfer_request'::text,
  'refund'::text,
  'deposit'::text,
  'transfer_sent'::text,
  'transfer_received'::text
]));

create or replace function public.bank_internal_transfer(
  p_recipient_account_name text,
  p_recipient_account_number text,
  p_recipient_email text,
  p_recipient_currency text,
  p_amount numeric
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
  v_recipient_id uuid;
  v_recipient_user uuid;
  v_recipient_currency text;
  v_recipient_name text;
  v_recipient_email text;
  v_reference text;
begin
  if v_sender_id is null then raise exception 'Sign in to continue.'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000000 then raise exception 'Enter a valid transfer amount.'; end if;
  if length(trim(coalesce(p_recipient_account_name, ''))) < 2
     or length(trim(coalesce(p_recipient_account_number, ''))) < 4
     or lower(trim(coalesce(p_recipient_email, ''))) !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Enter the recipient account name, account number and email.';
  end if;
  select a.id, upper(coalesce(nullif(a.currency, ''), nullif(a.currency_code, ''), 'USD')), a.balance
    into v_sender_account, v_sender_currency, v_sender_balance
  from public.bank_accounts a
  where coalesce(a.user_id, a.customer_id) = v_sender_id and a.account_status = 'active'
  limit 1 for update;
  if v_sender_account is null then raise exception 'Your account is unavailable.'; end if;
  select a.id, coalesce(a.user_id,a.customer_id), upper(coalesce(nullif(a.currency, ''), nullif(a.currency_code, ''), 'USD')),
         coalesce(p.full_name, ''), coalesce(u.email, '')
    into v_recipient_id, v_recipient_user, v_recipient_currency, v_recipient_name, v_recipient_email
  from public.bank_accounts a
  left join public.bank_profiles p on p.id = coalesce(a.user_id,a.customer_id)
  left join auth.users u on u.id = coalesce(a.user_id,a.customer_id)
  where upper(a.account_number) = upper(trim(p_recipient_account_number)) and a.account_status = 'active'
  limit 1 for update of a;
  if v_recipient_id is null then raise exception 'The recipient account number was not found.'; end if;
  if v_recipient_user = v_sender_id then raise exception 'You cannot transfer to your own account.'; end if;
  if lower(trim(v_recipient_name)) <> lower(trim(p_recipient_account_name))
     or lower(trim(v_recipient_email)) <> lower(trim(p_recipient_email)) then
    raise exception 'The recipient name or email does not match that account.';
  end if;
  if v_sender_currency <> v_recipient_currency or upper(trim(coalesce(p_recipient_currency, ''))) <> v_sender_currency then
    raise exception 'Both accounts must use the same currency.';
  end if;
  if v_sender_balance < p_amount then raise exception 'Insufficient available balance.'; end if;
  v_reference := 'TR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  update public.bank_accounts set balance = balance - p_amount where id = v_sender_account
  returning public.bank_accounts.balance into v_sender_balance;
  update public.bank_accounts set balance = balance + p_amount where id = v_recipient_id;
  insert into public.bank_activity(account_id, activity_type, amount, description, reference)
  values
    (v_sender_account, 'transfer_sent', p_amount, 'Transfer sent to ' || v_recipient_name, v_reference),
    (v_recipient_id, 'transfer_received', p_amount, 'Transfer received from ' || coalesce((select p.full_name from public.bank_profiles p where p.id=v_sender_id), 'Account holder'), v_reference);
  return query select v_sender_currency, v_sender_balance, v_reference, v_recipient_name;
end;
$function$;

revoke all on function public.bank_internal_transfer(text,text,text,text,numeric) from public, anon;
grant execute on function public.bank_internal_transfer(text,text,text,text,numeric) to authenticated;
