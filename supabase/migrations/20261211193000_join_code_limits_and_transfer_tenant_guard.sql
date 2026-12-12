-- Rate-limit invitation-code guesses and require assigned workspace membership for transfers.
create table if not exists public.bank_join_code_attempts (
 customer_id uuid primary key references auth.users(id) on delete cascade,
 attempts integer not null default 0,
 window_started_at timestamptz not null default now()
);
alter table public.bank_join_code_attempts enable row level security;
revoke all on public.bank_join_code_attempts from public,anon,authenticated;
create or replace function public.bank_join_with_code(p_code text)
returns uuid language plpgsql volatile security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_admin uuid; v_attempts integer;
begin
 if v_uid is null then raise exception 'Sign in is required'; end if;
 if exists(select 1 from public.bank_customer_tenants where customer_id=v_uid) then raise exception 'This customer account is already linked to an administrator'; end if;
 insert into public.bank_join_code_attempts(customer_id,attempts,window_started_at) values(v_uid,1,now())
 on conflict(customer_id) do update set
 attempts=case when public.bank_join_code_attempts.window_started_at<now()-interval '1 hour' then 1 else public.bank_join_code_attempts.attempts+1 end,
 window_started_at=case when public.bank_join_code_attempts.window_started_at<now()-interval '1 hour' then now() else public.bank_join_code_attempts.window_started_at end
 returning attempts into v_attempts;
 if v_attempts>10 or p_code is null or p_code !~ '^[0-9]{6}$' then return null; end if;
 select admin_id into v_admin from public.bank_admin_tenants where join_code=p_code;
 if v_admin is null then return null; end if;
 insert into public.bank_customer_tenants(customer_id,admin_id) values(v_uid,v_admin);
 return v_admin;
end $$;
grant execute on function public.bank_join_with_code(text) to authenticated;

create or replace function public.bank_submit_transfer_request(p_recipient_bank_name text,p_recipient_account_name text,p_recipient_account_number text,p_recipient_email text,p_recipient_currency text,p_amount numeric)
returns uuid language plpgsql security definer set search_path='public','extensions','pg_temp'
as $$
declare v_account public.bank_accounts%rowtype; v_request_id uuid; v_email text; v_currency text; v_reference text;
begin
 if auth.uid() is null then raise exception 'Sign in required.'; end if;
 if not exists(select 1 from public.bank_customer_tenants where customer_id=auth.uid()) then raise exception 'A valid administrator invitation code is required.'; end if;
 if p_amount is null or p_amount<=0 then raise exception 'Enter a valid amount.'; end if;
 v_email:=lower(trim(coalesce(p_recipient_email,''))); v_currency:=upper(trim(coalesce(p_recipient_currency,'')));
 if length(trim(coalesce(p_recipient_bank_name,'')))<2 or length(trim(coalesce(p_recipient_account_name,'')))<2 or length(trim(coalesce(p_recipient_account_number,'')))<4 or v_email !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise exception 'Enter the recipient bank, account name, account number and a valid email.'; end if;
 if v_currency not in ('USD','KRW','JPY','THB','EUR','MXN','GBP') then raise exception 'Choose a supported recipient currency.'; end if;
 select * into v_account from public.bank_accounts where user_id=auth.uid() limit 1;
 if not found then raise exception 'FAST account not found.'; end if;
 v_reference:='TR-'||upper(substr(encode(gen_random_bytes(8),'hex'),1,12));
 insert into public.bank_transfer_requests(sender_user_id,sender_account_id,recipient_bank_name,recipient_account_name,recipient_account_number,recipient_email,amount,currency,recipient_currency,status)
 values(auth.uid(),v_account.id,trim(p_recipient_bank_name),trim(p_recipient_account_name),trim(p_recipient_account_number),v_email,p_amount,v_account.currency,v_currency,'pending') returning id into v_request_id;
 insert into public.bank_activity(account_id,activity_type,amount,description,reference)
 values(v_account.id,'transfer_request',p_amount,'FAST pending practice transfer request to '||trim(p_recipient_bank_name)||' · '||trim(p_recipient_account_name)||' · '||trim(p_recipient_account_number)||' · recipient currency '||v_currency,v_reference);
 return v_request_id;
end $$;
revoke execute on function public.bank_practice_deposit(numeric) from public,anon,authenticated;
revoke execute on function public.bank_admin_deposit(numeric) from public,anon,authenticated;
grant execute on function public.bank_submit_transfer_request(text,text,text,text,text,numeric) to authenticated;
