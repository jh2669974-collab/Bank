-- Keep customer login lockout short and scoped to a fixed 12-second cooldown after the sixth failed attempt.
create or replace function public.fast_password_login_rate_limit(p_ip_digest text, p_success boolean default false)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare v_count integer;
begin
  if p_success then
    delete from private.fast_password_login_attempts where ip_digest = p_ip_digest;
    return true;
  end if;
  insert into private.fast_password_login_attempts(ip_digest, attempt_count, window_started_at)
  values (p_ip_digest, 1, now())
  on conflict (ip_digest) do update
    set attempt_count = case
      when private.fast_password_login_attempts.attempt_count > 5
        and private.fast_password_login_attempts.window_started_at >= now() - interval '12 seconds'
        then private.fast_password_login_attempts.attempt_count
      when private.fast_password_login_attempts.window_started_at < now() - interval '12 seconds'
        then 1
      else private.fast_password_login_attempts.attempt_count + 1
    end,
    window_started_at = case
      when private.fast_password_login_attempts.attempt_count > 5
        and private.fast_password_login_attempts.window_started_at >= now() - interval '12 seconds'
        then private.fast_password_login_attempts.window_started_at
      when private.fast_password_login_attempts.window_started_at < now() - interval '12 seconds'
        then now()
      when private.fast_password_login_attempts.attempt_count = 5
        then now()
      else private.fast_password_login_attempts.window_started_at
    end
  returning attempt_count into v_count;
  return v_count <= 5;
end;
$function$;

-- Admin-status lookup is needed only from authenticated administrator sessions.
grant usage on schema public to authenticated;
grant execute on function public.bank_admin_access_status() to authenticated;
revoke execute on function public.bank_admin_access_status() from anon;
