-- BANK internal transfer requests. These records do not move or debit funds.
create table if not exists public.bank_transfer_requests (
  id uuid primary key default gen_random_uuid(),
  sender_user_id uuid not null references auth.users(id) on delete cascade,
  sender_account_id uuid not null references public.bank_accounts(id) on delete cascade,
  recipient_bank_name text not null,
  recipient_account_name text not null,
  recipient_account_number text not null,
  recipient_email text not null,
  amount numeric(20,2) not null check (amount > 0),
  currency text not null,
  status text not null default 'pending' check (status in ('pending','reviewed','cancelled')),
  created_at timestamptz not null default now()
);

create index if not exists bank_transfer_requests_sender_created_idx
  on public.bank_transfer_requests(sender_user_id, created_at desc);

alter table public.bank_transfer_requests enable row level security;

drop policy if exists "Customers read own BANK transfer requests" on public.bank_transfer_requests;
create policy "Customers read own BANK transfer requests"
  on public.bank_transfer_requests for select
  to authenticated
  using (sender_user_id = auth.uid());

drop policy if exists "BANK admins read all transfer requests" on public.bank_transfer_requests;
create policy "BANK admins read all transfer requests"
  on public.bank_transfer_requests for select
  to authenticated
  using (public.bank_is_admin());

create or replace function public.bank_submit_transfer_request(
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
set search_path = public, pg_temp
as $$
declare
  v_account public.bank_accounts%rowtype;
  v_request_id uuid;
  v_email text;
begin
  if auth.uid() is null then raise exception 'Sign in required.'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Enter a valid amount.'; end if;

  v_email := lower(trim(coalesce(p_recipient_email,'')));
  if length(trim(coalesce(p_recipient_bank_name,''))) < 2
     or length(trim(coalesce(p_recipient_account_name,''))) < 2
     or length(trim(coalesce(p_recipient_account_number,''))) < 4
     or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
    raise exception 'Enter the recipient bank, account name, account number and a valid email.';
  end if;

  select * into v_account
  from public.bank_accounts
  where user_id = auth.uid()
  limit 1;
  if not found then raise exception 'BANK account not found.'; end if;
  if upper(trim(coalesce(p_recipient_currency,''))) <> upper(v_account.currency) then
    raise exception 'Transfers require the same currency.';
  end if;

  insert into public.bank_transfer_requests (
    sender_user_id,sender_account_id,recipient_bank_name,recipient_account_name,
    recipient_account_number,recipient_email,amount,currency,status
  ) values (
    auth.uid(),v_account.id,trim(p_recipient_bank_name),trim(p_recipient_account_name),
    trim(p_recipient_account_number),v_email,p_amount,v_account.currency,'pending'
  ) returning id into v_request_id;

  insert into public.bank_activity(account_id,activity_type,amount,description)
  values (
    v_account.id,'transfer_request',p_amount,
    'Pending internal transfer request to ' || trim(p_recipient_bank_name) ||
    ' · ' || trim(p_recipient_account_name) || ' · ' || trim(p_recipient_account_number)
  );

  return v_request_id;
end;
$$;

revoke all on function public.bank_submit_transfer_request(text,text,text,text,text,numeric) from public, anon;
grant execute on function public.bank_submit_transfer_request(text,text,text,text,text,numeric) to authenticated;

-- Prevent use of the former transfer RPC from the browser.
revoke all on function public.bank_practice_transfer(numeric,text) from public, anon, authenticated;


create or replace function public.bank_admin_transfer_list()
returns table (
  request_id uuid,
  sender_name text,
  sender_email text,
  sender_country text,
  recipient_bank_name text,
  recipient_account_name text,
  recipient_account_number text,
  recipient_email text,
  amount numeric,
  currency text,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = public, pg_temp
as $transfer_admin$
begin
  if auth.uid() is null or not public.bank_is_admin() then
    raise exception 'Administrator access required.';
  end if;
  return query
  select r.id, coalesce(p.full_name,'Customer'), coalesce(u.email,''),
         coalesce(p.country,''), r.recipient_bank_name, r.recipient_account_name,
         r.recipient_account_number, r.recipient_email, r.amount, r.currency,
         r.status, r.created_at
  from public.bank_transfer_requests r
  left join public.bank_profiles p on p.id = r.sender_user_id
  left join auth.users u on u.id = r.sender_user_id
  order by r.created_at desc
  limit 200;
end;
$transfer_admin$;

revoke all on function public.bank_admin_transfer_list() from public, anon;
grant execute on function public.bank_admin_transfer_list() to authenticated;
