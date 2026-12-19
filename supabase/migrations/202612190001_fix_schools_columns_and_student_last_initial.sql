-- Add full partner school metadata columns used by Register Verified Partner School form
alter table public.schools
  add column if not exists district_name text,
  add column if not exists nces_id text,
  add column if not exists city text,
  add column if not exists state text,
  add column if not exists zip_code text,
  add column if not exists principal_name text,
  add column if not exists contact_email text,
  add column if not exists contact_phone text,
  add column if not exists agreement_status text not null default 'verified';

-- Relax students.last_initial from char(1) to text so multi-char initials / last names never crash enrollment
alter table public.students
  alter column last_initial type text using trim(last_initial);

-- Reload PostgREST schema cache immediately
notify pgrst, 'reload schema';
