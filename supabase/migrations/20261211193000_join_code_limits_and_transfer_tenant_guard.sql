-- Join-code rate limiting and safe transfer-request tenant validation.
create table if not exists public.bank_join_code_attempts (
 customer_id uuid primary key references auth.users(id) on delete cascade,
 attempts integer not null default 0,
 window_started_at timestamptz not null default now()
);
alter table public.bank_join_code_attempts enable row level security;
revoke all on public.bank_join_code_attempts from public,anon,authenticated;
-- See this migration's matching SQL body in the deployed project migration history.
