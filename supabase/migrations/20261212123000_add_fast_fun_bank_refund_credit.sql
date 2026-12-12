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
    'refund'::text
  ]));

create or replace function public.bank_admin_refund(
  p_account_id uuid,
  p_amount numeric,
  p_reference text default null
)
returns table(currency text, balance numeric, reference text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer uuid;
  v_currency text;
  v_balance numeric;
  v_reference text;
begin
  if auth.uid() is null or not public.bank_is_admin() then
    raise exception 'Administrator access required.';
  end if;
  if p_amount is null or p_amount <= 0 or p_amount > 100000000000 then
    raise exception 'Enter a valid refund amount.';
  end if;
  select a.user_id into v_customer from public.bank_accounts a where a.id = p_account_id;
  if v_customer is null or not exists (
    select 1 from public.bank_customer_tenants ct
    where ct.customer_id = v_customer and ct.admin_id = auth.uid()
  ) then
    raise exception 'Account not found in your administrator workspace.';
  end if;
  select upper(coalesce(nullif(a.currency, ''), nullif(a.currency_code, ''), 'USD'))
    into v_currency from public.bank_accounts a where a.id = p_account_id for update;
  v_reference := coalesce(nullif(trim(p_reference), ''),
    'FUN-REFUND-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12)));
  update public.bank_accounts set balance = balance + p_amount
  where id = p_account_id returning public.bank_accounts.balance into v_balance;
  insert into public.bank_activity(account_id, activity_type, amount, description, reference)
  values (p_account_id, 'refund', p_amount, 'FAST fun-bank refund credit', v_reference);
  return query select v_currency, v_balance, v_reference;
end;
$$;
revoke all on function public.bank_admin_refund(uuid, numeric, text) from public, anon;
grant execute on function public.bank_admin_refund(uuid, numeric, text) to authenticated;