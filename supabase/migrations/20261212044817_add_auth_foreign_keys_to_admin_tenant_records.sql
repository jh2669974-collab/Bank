-- Retrofit the Auth foreign keys on tenant tables that predated the multi-admin migration.
-- Existing rows were checked and no orphaned administrator/customer IDs were found.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.bank_admins'::regclass
      and contype='f'
      and conname='bank_admins_user_id_auth_fkey'
  ) then
    alter table public.bank_admins
      add constraint bank_admins_user_id_auth_fkey
      foreign key (user_id) references auth.users(id) on delete cascade;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.bank_admin_tenants'::regclass
      and conname='bank_admin_tenants_admin_id_auth_fkey'
  ) then
    alter table public.bank_admin_tenants
      add constraint bank_admin_tenants_admin_id_auth_fkey
      foreign key (admin_id) references auth.users(id) on delete cascade;
  end if;
  if not exists (
    select 1 from pg_constraint
    where conrelid='public.bank_customer_tenants'::regclass
      and conname='bank_customer_tenants_customer_id_auth_fkey'
  ) then
    alter table public.bank_customer_tenants
      add constraint bank_customer_tenants_customer_id_auth_fkey
      foreign key (customer_id) references auth.users(id) on delete cascade;
  end if;
end $$;
