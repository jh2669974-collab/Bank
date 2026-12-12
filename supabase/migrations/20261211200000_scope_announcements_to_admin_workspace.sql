drop policy if exists "BANK announcements admin delete" on public.bank_announcements;
create policy "BANK announcements admin delete own" on public.bank_announcements for delete to authenticated using ((select bank_is_admin()) and created_by=(select auth.uid()));
drop policy if exists "BANK announcements admin update" on public.bank_announcements;
create policy "BANK announcements admin update own" on public.bank_announcements for update to authenticated using ((select bank_is_admin()) and created_by=(select auth.uid())) with check ((select bank_is_admin()) and created_by=(select auth.uid()));
drop policy if exists "BANK announcements published or admin read" on public.bank_announcements;
create policy "BANK announcements published to assigned customers" on public.bank_announcements for select to authenticated using (
 (created_by=(select auth.uid()) and (select bank_is_admin()))
 or (is_published=true and exists(select 1 from public.bank_customer_tenants ct where ct.customer_id=(select auth.uid()) and ct.admin_id=bank_announcements.created_by))
);
