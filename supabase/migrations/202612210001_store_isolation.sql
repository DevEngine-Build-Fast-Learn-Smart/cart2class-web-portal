-- Store isolation hardening
--
-- 1. "authenticated users view active stores" let EVERY signed-in user read every
--    active store row (contact email, address, representative). That was added so
--    teachers can pick partner stores, but it also let one store's manager read
--    every other store. Keep it for school-side roles only; store managers keep
--    access to their own branches via "authorized stores view store".
--
-- 2. "store users view codes" compared sm.store_id = store_id inside a subquery on
--    store_memberships, so store_id resolved to sm.store_id (always true). Any
--    store member could read every store's check-in codes. Qualify the column.

drop policy if exists "authenticated users view active stores" on public.stores;
create policy "authenticated users view active stores" on public.stores
  for select to authenticated
  using (
    is_active = true
    and (
      public.has_role('teacher')
      or public.has_role('admin')
      or public.has_role('parent')
    )
  );

drop policy if exists "store users view codes" on public.store_checkin_codes;
create policy "store users view codes" on public.store_checkin_codes
  for select
  using (
    exists (
      select 1
      from public.store_memberships sm
      where sm.store_id = store_checkin_codes.store_id
        and sm.user_id = auth.uid()
        and sm.is_active
    )
    or public.is_org_admin(
      (select s.organization_id from public.stores s where s.id = store_checkin_codes.store_id)
    )
  );
