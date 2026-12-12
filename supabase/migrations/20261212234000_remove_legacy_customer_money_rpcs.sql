-- Remove legacy customer-facing money movement RPCs.
-- Customer deposits remain unavailable. Customer transfers use the current
-- tenant-scoped internal-transfer workflow only.
revoke all on function public.bank_fast_deposit(numeric) from public, anon, authenticated;
drop function if exists public.bank_fast_deposit(numeric);

revoke all on function public.bank_fast_transfer(text, text, text, text, text, numeric) from public, anon, authenticated;
drop function if exists public.bank_fast_transfer(text, text, text, text, text, numeric);

revoke all on function public.bank_submit_transfer_request(text, text, text, text, text, numeric) from public, anon, authenticated;
drop function if exists public.bank_submit_transfer_request(text, text, text, text, text, numeric);

revoke all on function public.bank_practice_transfer(numeric, text) from public, anon, authenticated;
drop function if exists public.bank_practice_transfer(numeric, text);

revoke all on function public.bank_transfer(uuid, numeric, text) from public, anon, authenticated;
drop function if exists public.bank_transfer(uuid, numeric, text);
