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
    'fun_deposit'::text
  ]));

create or replace function public.bank_fun_deposit(p_amount numeric)
returns table(currency text, balance numeric, reference text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_account_id uuid;
  v_currency text;
  v_balance numeric;
  v_reference text;
begin
  if auth.uid() is null then raise exception 'Sign in to your FAST fun-bank account.'; end if;
  if p_amount is null or p_amount <= 0 or p_amount > 1000000 then
    raise exception 'Enter a deposit amount between 0.01 and 1,000,000.';
  end if;
  select a.id, upper(coalesce(nullif(a.currency, ''), nullif(a.currency_code, ''), 'USD'))
    into v_account_id, v_currency
  from public.bank_accounts a where a.user_id = auth.uid() for update;
  if v_account_id is null then raise exception 'Your FAST account could not be found.'; end if;
  v_reference := 'FUN-DEP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12));
  update public.bank_accounts set balance = balance + p_amount
  where id = v_account_id returning public.bank_accounts.balance into v_balance;
  insert into public.bank_activity(account_id, activity_type, amount, description, reference)
  values (v_account_id, 'fun_deposit', p_amount, 'FAST fun-bank deposit', v_reference);
  return query select v_currency, v_balance, v_reference;
end;
$$;
revoke all on function public.bank_fun_deposit(numeric) from public, anon;
grant execute on function public.bank_fun_deposit(numeric) to authenticated;