-- Tighten customer invitation-code guessing to five attempts per 15-minute window.
-- Attempts are keyed to the signed-in customer and cleared after successful linking.
create or replace function public.bank_join_with_code(p_code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_uid uuid := auth.uid();
  v_admin uuid;
  v_attempts integer;
begin
  if v_uid is null then
    raise exception 'Sign in is required';
  end if;
  if p_code is null or p_code !~ '^[0-9]{6}$' then
    raise exception 'Enter a valid six-digit administrator code';
  end if;
  if exists (select 1 from public.bank_customer_tenants where customer_id = v_uid) then
    raise exception 'This customer account is already linked to an administrator';
  end if;
  insert into public.bank_join_code_attempts(customer_id, attempts, window_started_at)
  values (v_uid, 1, now())
  on conflict (customer_id) do update
    set attempts = case
      when public.bank_join_code_attempts.window_started_at < now() - interval '15 minutes' then 1
      else public.bank_join_code_attempts.attempts + 1
    end,
    window_started_at = case
      when public.bank_join_code_attempts.window_started_at < now() - interval '15 minutes' then now()
      else public.bank_join_code_attempts.window_started_at
    end
  returning attempts into v_attempts;
  if v_attempts > 5 then
    raise exception 'Too many code attempts. Please wait 15 minutes and try again.';
  end if;
  select admin_id into v_admin
  from public.bank_admin_tenants
  where join_code = p_code;
  if v_admin is null then
    raise exception 'The administrator code is not valid';
  end if;
  insert into public.bank_customer_tenants(customer_id, admin_id)
  values (v_uid, v_admin);
  delete from public.bank_join_code_attempts where customer_id = v_uid;
  return v_admin;
end
$function$;
