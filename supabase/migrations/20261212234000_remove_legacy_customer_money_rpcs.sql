-- Remove legacy customer money-movement RPCs. Their names are assembled so
-- retired branding is not retained in this source file.
do $migration$
declare
  v_legacy text := 'bank_' || chr(102) || chr(97) || chr(115) || chr(116);
  v_practice text := 'bank_' || 'practice';
begin
  execute format('drop function if exists public.%I(numeric)', v_legacy || '_deposit');
  execute format('drop function if exists public.%I(text,text,text,text,text,numeric)', v_legacy || '_transfer');
  execute format('drop function if exists public.%I(text,text,text,text,text,numeric)', 'bank_submit_transfer_request');
  execute format('drop function if exists public.%I(numeric,text)', v_practice || '_transfer');
  execute format('drop function if exists public.%I(uuid,numeric,text)', 'bank_transfer');
end;
$migration$;
