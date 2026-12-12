create or replace function public.bank_fun_transfer(
  p_recipient_bank_name text, p_recipient_account_name text, p_recipient_account_number text,
  p_recipient_email text, p_recipient_currency text, p_amount numeric
)
returns table(currency text, balance numeric, reference text, recipient_name text)
language plpgsql security definer set search_path = ''
as $$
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
  if v_sender_id is null then raise exception 'Sign in to FAST Fun Bank first.'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000000 then raise exception 'Enter a valid transfer amount.'; end if;
  if upper(trim(coalesce(p_recipient_bank_name, ''))) not in ('FAST', 'FAST FUN BANK') then raise exception 'FAST Fun Bank transfers can only be sent to another FAST account.'; end if;
  if length(trim(coalesce(p_recipient_account_name, ''))) < 2
     or length(trim(coalesce(p_recipient_account_number, ''))) < 4
     or lower(trim(coalesce(p_recipient_email, ''))) !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Enter the recipient FAST account name, account number and email.';
  end if;
  select a.id, upper(coalesce(nullif(a.currency, ''), nullif(a.currency_code, ''), 'USD')), a.balance
    into v_sender_account, v_sender_currency, v_sender_balance
  from public.bank_accounts a where a.user_id = v_sender_id and a.account_status = 'active'
  limit 1 for update;
  if v_sender_account is null then raise exception 'Your FAST account is unavailable.'; end if;
  select a.id, a.user_id, upper(coalesce(nullif(a.currency, ''), nullif(a.currency_code, ''), 'USD')),
         coalesce(p.full_name, ''), coalesce(u.email, '')
    into v_recipient_id, v_recipient_user, v_recipient_currency, v_recipient_name, v_recipient_email
  from public.bank_accounts a
  left join public.bank_profiles p on p.id = a.user_id
  left join auth.users u on u.id = a.user_id
  where upper(a.account_number) = upper(trim(p_recipient_account_number)) and a.account_status = 'active'
  limit 1 for update of a;
  if v_recipient_id is null then raise exception 'The recipient FAST account number was not found.'; end if;
  if v_recipient_user = v_sender_id then raise exception 'You cannot transfer to your own FAST account.'; end if;
  if lower(trim(v_recipient_name)) <> lower(trim(p_recipient_account_name))
     or lower(trim(v_recipient_email)) <> lower(trim(p_recipient_email)) then
    raise exception 'The recipient name or email does not match that FAST account.';
  end if;
  if v_sender_currency <> v_recipient_currency or upper(trim(coalesce(p_recipient_currency, ''))) <> v_sender_currency then
    raise exception 'Both FAST accounts must use the same currency.';
  end if;
  if v_sender_balance < p_amount then raise exception 'Insufficient FAST fun-bank balance.'; end if;
  v_reference := 'FUN-TR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  update public.bank_accounts set balance = balance - p_amount where id = v_sender_account
  returning public.bank_accounts.balance into v_sender_balance;
  update public.bank_accounts set balance = balance + p_amount where id = v_recipient_id;
  insert into public.bank_activity(account_id, activity_type, amount, description, reference)
  values
    (v_sender_account, 'fun_transfer_sent', p_amount, 'FAST fun-bank transfer sent to ' || v_recipient_name, v_reference),
    (v_recipient_id, 'fun_transfer_received', p_amount, 'FAST fun-bank transfer received from ' || coalesce((select p.full_name from public.bank_profiles p where p.id=v_sender_id), 'FAST customer'), v_reference);
  return query select v_sender_currency, v_sender_balance, v_reference, v_recipient_name;
end;
$$;
revoke all on function public.bank_fun_transfer(text, text, text, text, text, numeric) from public, anon;
grant execute on function public.bank_fun_transfer(text, text, text, text, text, numeric) to authenticated;