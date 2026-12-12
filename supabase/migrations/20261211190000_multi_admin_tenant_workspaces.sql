-- Multi-administrator tenancy for FAST account-record practice portal.
-- Each administrator owns a private customer roster through bank_customer_tenants.
create table if not exists public.bank_admin_tenants (
  admin_id uuid primary key references auth.users(id) on delete cascade,
  join_code text not null unique check (join_code ~ '^[0-9]{6}$'),
  created_at timestamptz not null default now()
);
create table if not exists public.bank_customer_tenants (
  customer_id uuid primary key references auth.users(id) on delete cascade,
  admin_id uuid not null references public.bank_admin_tenants(admin_id) on delete cascade,
  created_at timestamptz not null default now()
);
create index if not exists bank_customer_tenants_admin_idx on public.bank_customer_tenants(admin_id, created_at desc);
alter table public.bank_admin_tenants enable row level security;
alter table public.bank_customer_tenants enable row level security;
revoke all on public.bank_admin_tenants, public.bank_customer_tenants from public, anon, authenticated;

create or replace function public.bank_new_join_code()
returns text language plpgsql volatile security definer set search_path=''
as $$
declare v_code text; v_try integer:=0;
begin
  loop
    v_try:=v_try+1;
    v_code:=lpad((floor(random()*1000000)::integer)::text,6,'0');
    exit when not exists(select 1 from public.bank_admin_tenants t where t.join_code=v_code);
    if v_try>100 then raise exception 'Could not generate a unique customer code'; end if;
  end loop;
  return v_code;
end $$;

create or replace function public.bank_register_admin()
returns text language plpgsql volatile security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_code text;
begin
  if v_uid is null then raise exception 'Sign in is required'; end if;
  insert into public.bank_admins(user_id) values(v_uid) on conflict(user_id) do nothing;
  select join_code into v_code from public.bank_admin_tenants where admin_id=v_uid;
  if v_code is null then
    v_code:=public.bank_new_join_code();
    insert into public.bank_admin_tenants(admin_id,join_code) values(v_uid,v_code);
  end if;
  return v_code;
end $$;

create or replace function public.bank_admin_join_code()
returns text language plpgsql volatile security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_code text;
begin
  if v_uid is null or not exists(select 1 from public.bank_admins a where a.user_id=v_uid) then
    raise exception 'Administrator access required';
  end if;
  select join_code into v_code from public.bank_admin_tenants where admin_id=v_uid;
  if v_code is null then
    v_code:=public.bank_new_join_code();
    insert into public.bank_admin_tenants(admin_id,join_code) values(v_uid,v_code);
  end if;
  return v_code;
end $$;

create or replace function public.bank_rotate_join_code()
returns text language plpgsql volatile security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_code text;
begin
  if v_uid is null or not exists(select 1 from public.bank_admins a where a.user_id=v_uid) then
    raise exception 'Administrator access required';
  end if;
  v_code:=public.bank_new_join_code();
  update public.bank_admin_tenants set join_code=v_code where admin_id=v_uid;
  if not found then insert into public.bank_admin_tenants(admin_id,join_code) values(v_uid,v_code); end if;
  return v_code;
end $$;

create or replace function public.bank_join_with_code(p_code text)
returns uuid language plpgsql volatile security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_admin uuid;
begin
  if v_uid is null then raise exception 'Sign in is required'; end if;
  if p_code is null or p_code !~ '^[0-9]{6}$' then raise exception 'Enter a valid six-digit administrator code'; end if;
  if exists(select 1 from public.bank_customer_tenants where customer_id=v_uid) then
    raise exception 'This customer account is already linked to an administrator';
  end if;
  select admin_id into v_admin from public.bank_admin_tenants where join_code=p_code;
  if v_admin is null then raise exception 'The administrator code is not valid'; end if;
  insert into public.bank_customer_tenants(customer_id,admin_id) values(v_uid,v_admin);
  return v_admin;
end $$;

create or replace function public.bank_admin_customer_list()
returns table(profile_id uuid, account_id uuid, full_name text, email text, country text, phone text, currency text, balance numeric, account_number text, avatar_url text)
language plpgsql stable security definer set search_path=''
as $$
begin
  if auth.uid() is null or not public.bank_is_admin() then raise exception 'Administrator access required'; end if;
  return query
  select p.id,a.id,p.full_name::text,u.email::text,p.country::text,p.phone::text,
    public.bank_currency_for_country(coalesce(nullif(p.country,''),nullif(a.country_code,''),'US'))::text,
    a.balance::numeric,a.account_number::text,p.avatar_url::text
  from public.bank_profiles p
  join public.bank_customer_tenants ct on ct.customer_id=p.id and ct.admin_id=auth.uid()
  join public.bank_accounts a on a.user_id=p.id
  join auth.users u on u.id=p.id
  order by p.created_at desc;
end $$;

create or replace function public.bank_admin_credit(p_account_id uuid,p_amount numeric,p_reference text default null)
returns table(currency text,balance numeric,reference text)
language plpgsql security definer set search_path=''
as $$
declare v_currency text; v_country text; v_balance numeric; v_reference text; v_customer uuid;
begin
  if auth.uid() is null or not public.bank_is_admin() then raise exception 'Administrator access required'; end if;
  if p_amount is null or p_amount<=0 or p_amount>100000000000 then raise exception 'Invalid account-record credit amount'; end if;
  select a.user_id into v_customer from public.bank_accounts a where a.id=p_account_id;
  if v_customer is null or not exists(select 1 from public.bank_customer_tenants ct where ct.customer_id=v_customer and ct.admin_id=auth.uid()) then
    raise exception 'Account not found in your administrator workspace';
  end if;
  select upper(coalesce(nullif(p.country,''),nullif(a.country_code,''),'US')) into v_country
  from public.bank_accounts a left join public.bank_profiles p on p.id=a.user_id where a.id=p_account_id for update of a;
  v_currency:=public.bank_currency_for_country(v_country);
  v_reference:=coalesce(nullif(trim(p_reference),''),'FAST-'||upper(substr(encode(extensions.gen_random_bytes(8),'hex'),1,12)));
  update public.bank_accounts set country_code=v_country,currency=v_currency,currency_code=v_currency,balance=balance+p_amount where id=p_account_id returning public.bank_accounts.balance into v_balance;
  insert into public.bank_activity(account_id,activity_type,amount,description,reference)
  values(p_account_id,'admin_credit',p_amount,'FAST practice account-record credit',v_reference);
  return query select v_currency,v_balance,v_reference;
end $$;

create or replace function public.bank_admin_customer_transfer_list(p_customer_id uuid)
returns table(request_id uuid,recipient_bank_name text,recipient_account_name text,recipient_account_number text,recipient_email text,amount numeric,currency text,recipient_currency text,status text,created_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
begin
  if auth.uid() is null or not public.bank_is_admin() then raise exception 'Administrator access required'; end if;
  if p_customer_id is null or not exists(select 1 from public.bank_customer_tenants ct where ct.customer_id=p_customer_id and ct.admin_id=auth.uid()) then raise exception 'Customer not found in your administrator workspace'; end if;
  return query select r.id,r.recipient_bank_name::text,r.recipient_account_name::text,r.recipient_account_number::text,r.recipient_email::text,r.amount::numeric,r.currency::text,r.recipient_currency::text,r.status::text,r.created_at
  from public.bank_transfer_requests r where r.sender_user_id=p_customer_id order by r.created_at desc limit 100;
end $$;

create or replace function public.bank_admin_transfer_list()
returns table(request_id uuid,sender_name text,sender_email text,sender_country text,recipient_bank_name text,recipient_account_name text,recipient_account_number text,recipient_email text,amount numeric,currency text,recipient_currency text,status text,created_at timestamptz)
language plpgsql security definer set search_path=''
as $$
begin
  if auth.uid() is null or not public.bank_is_admin() then raise exception 'Administrator access required'; end if;
  return query select r.id,coalesce(p.full_name::text,'Customer'),coalesce(u.email::text,''),coalesce(p.country::text,''),r.recipient_bank_name::text,r.recipient_account_name::text,r.recipient_account_number::text,r.recipient_email::text,r.amount::numeric,r.currency::text,r.recipient_currency::text,r.status::text,r.created_at
  from public.bank_transfer_requests r join public.bank_customer_tenants ct on ct.customer_id=r.sender_user_id and ct.admin_id=auth.uid()
  left join public.bank_profiles p on p.id=r.sender_user_id left join auth.users u on u.id=r.sender_user_id
  order by r.created_at desc limit 200;
end $$;

create or replace function public.bank_admin_message_list()
returns table(message_id uuid,sender_id uuid,full_name text,email text,country text,subject text,message text,status text,created_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
begin
  if auth.uid() is null or not public.bank_is_admin() then raise exception 'Administrator access required'; end if;
  return query select m.id,m.customer_id,coalesce(nullif(p.full_name,''),'Customer'),u.email::text,coalesce(nullif(m.country,''),p.country),m.subject,m.message,case when m.is_read then 'read' else 'new' end,m.created_at
  from public.bank_messages m join public.bank_customer_tenants ct on ct.customer_id=m.customer_id and ct.admin_id=auth.uid()
  join auth.users u on u.id=m.customer_id left join public.bank_profiles p on p.id=m.customer_id order by m.created_at desc;
end $$;

create or replace function public.bank_admin_mark_message_read(p_message_id uuid)
returns void language plpgsql security definer set search_path=''
as $$
begin
  if auth.uid() is null or not public.bank_is_admin() then raise exception 'Administrator access required'; end if;
  update public.bank_messages m set is_read=true where m.id=p_message_id
    and exists(select 1 from public.bank_customer_tenants ct where ct.customer_id=m.customer_id and ct.admin_id=auth.uid());
  if not found then raise exception 'Message not found in your administrator workspace'; end if;
end $$;

create or replace function public.bank_create_account()
returns uuid language plpgsql security definer set search_path='public','auth','extensions','pg_temp'
as $$
declare v_country text; v_currency text; v_account_id uuid; v_admin uuid;
begin
  if auth.uid() is null then raise exception 'Sign in required'; end if;
  select country into v_country from public.bank_profiles where id=auth.uid();
  if v_country is null then raise exception 'Complete your FAST profile first'; end if;
  select admin_id into v_admin from public.bank_customer_tenants where customer_id=auth.uid();
  if v_admin is null then raise exception 'A valid administrator invitation code is required'; end if;
  v_currency:=public.bank_currency_for_country(v_country);
  select id into v_account_id from public.bank_accounts where user_id=auth.uid() limit 1;
  if v_account_id is not null then return v_account_id; end if;
  insert into public.bank_accounts(id,customer_id,country_code,currency_code,balance,account_status,created_at,user_id,currency,account_number)
  values(gen_random_uuid(),auth.uid(),v_country,v_currency,0,'active',now(),auth.uid(),v_currency,'FAST-'||upper(substr(encode(gen_random_bytes(8),'hex'),1,12)))
  returning id into v_account_id;
  return v_account_id;
end $$;

revoke all on function public.bank_new_join_code() from public,anon,authenticated;
revoke all on function public.bank_register_admin() from public,anon;
revoke all on function public.bank_admin_join_code() from public,anon;
revoke all on function public.bank_rotate_join_code() from public,anon;
revoke all on function public.bank_join_with_code(text) from public,anon;
grant execute on function public.bank_register_admin() to authenticated;
grant execute on function public.bank_admin_join_code() to authenticated;
grant execute on function public.bank_rotate_join_code() to authenticated;
grant execute on function public.bank_join_with_code(text) to authenticated;
grant execute on function public.bank_admin_customer_list() to authenticated;
grant execute on function public.bank_admin_credit(uuid,numeric,text) to authenticated;
grant execute on function public.bank_admin_customer_transfer_list(uuid) to authenticated;
grant execute on function public.bank_admin_transfer_list() to authenticated;
grant execute on function public.bank_admin_message_list() to authenticated;
grant execute on function public.bank_admin_mark_message_read(uuid) to authenticated;
grant execute on function public.bank_create_account() to authenticated;

-- Preserve the existing administrator, but give that workspace its own private join code.
insert into public.bank_admin_tenants(admin_id,join_code)
select a.user_id,lpad((floor(random()*1000000)::integer)::text,6,'0')
from public.bank_admins a
on conflict(admin_id) do nothing;
