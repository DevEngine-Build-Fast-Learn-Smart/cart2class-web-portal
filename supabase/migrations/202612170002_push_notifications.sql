-- Native Push Notification infrastructure (FCM device tokens + notification history/scheduling)

create table if not exists public.device_push_tokens (
  id uuid primary key default gen_random_uuid(),
  token text not null unique,
  platform text not null check (platform in ('ios', 'android', 'web')),
  user_id uuid references public.profiles(id) on delete cascade,
  student_id uuid references public.students(id) on delete cascade,
  class_id uuid references public.classes(id) on delete set null,
  school_id uuid references public.schools(id) on delete set null,
  role text not null default 'student',
  device_label text,
  is_active boolean not null default true,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_device_push_tokens_class
  on public.device_push_tokens (class_id, is_active);

create index if not exists idx_device_push_tokens_school
  on public.device_push_tokens (school_id, is_active);

create index if not exists idx_device_push_tokens_student
  on public.device_push_tokens (student_id, is_active);

create index if not exists idx_device_push_tokens_user
  on public.device_push_tokens (user_id, is_active);

create index if not exists idx_device_push_tokens_role
  on public.device_push_tokens (role, is_active);

create table if not exists public.push_notifications (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  sender_user_id uuid references public.profiles(id) on delete set null,
  sender_name text,
  sender_role text not null default 'admin',
  target_type text not null check (target_type in ('all', 'school', 'class', 'role', 'student')),
  target_id text,
  target_label text not null default 'All Users',
  title text not null,
  body text not null,
  notification_type text not null default 'announcement',
  mission_id uuid references public.missions(id) on delete set null,
  scheduled_for timestamptz,
  status text not null default 'sent' check (status in ('scheduled', 'sent', 'partial', 'failed')),
  sent_count integer not null default 0,
  failed_count integer not null default 0,
  error_message text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_push_notifications_created
  on public.push_notifications (created_at desc);

create index if not exists idx_push_notifications_scheduled
  on public.push_notifications (status, scheduled_for)
  where status = 'scheduled';

alter table public.device_push_tokens enable row level security;
alter table public.push_notifications enable row level security;

drop policy if exists "push_notifications_staff_read" on public.push_notifications;
create policy "push_notifications_staff_read"
  on public.push_notifications
  for select
  using (
    exists (
      select 1
      from public.role_memberships rm
      where rm.user_id = auth.uid()
        and rm.role in ('admin', 'teacher')
        and rm.is_active = true
    )
  );

grant select on table public.push_notifications to authenticated;
grant all on table public.device_push_tokens to service_role;
grant all on table public.push_notifications to service_role;
