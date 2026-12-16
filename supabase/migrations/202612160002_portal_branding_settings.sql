-- Persistent portal-wide branding & configuration settings
-- Allows admins to update portal name, logo, favicon, and policies globally
-- with instant cache-busted delivery across all users and public pages.

create table if not exists public.portal_settings (
  id text primary key default 'default' check (id = 'default'),
  settings jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.portal_settings enable row level security;

drop policy if exists "portal_settings_public_read" on public.portal_settings;
create policy "portal_settings_public_read"
  on public.portal_settings
  for select
  using (true);

drop policy if exists "portal_settings_admin_write" on public.portal_settings;
create policy "portal_settings_admin_write"
  on public.portal_settings
  for all
  using (
    exists (
      select 1
      from public.role_memberships rm
      where rm.user_id = auth.uid()
        and rm.role = 'admin'
        and rm.is_active = true
    )
  )
  with check (
    exists (
      select 1
      from public.role_memberships rm
      where rm.user_id = auth.uid()
        and rm.role = 'admin'
        and rm.is_active = true
    )
  );

insert into public.portal_settings (id, settings)
values ('default', '{}'::jsonb)
on conflict (id) do nothing;

grant select on table public.portal_settings to anon, authenticated;
grant all on table public.portal_settings to service_role;

-- Dedicated public storage bucket for portal logo & favicon assets
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'portal-branding',
  'portal-branding',
  true,
  5242880,
  array[
    'image/png',
    'image/jpeg',
    'image/webp',
    'image/svg+xml',
    'image/x-icon',
    'image/vnd.microsoft.icon'
  ]
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "portal_branding_public_read" on storage.objects;
create policy "portal_branding_public_read"
  on storage.objects
  for select
  using (bucket_id = 'portal-branding');
