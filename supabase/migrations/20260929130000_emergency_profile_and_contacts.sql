-- ============================================================
-- LifeLens AI — emergency profile fields + emergency contacts
-- Backs the dashboard's "Emergency Profile" and "Emergency
-- Contacts" sections with real, user-owned data instead of
-- placeholders. Every field is nullable/optional: the UI shows
-- "Not added" rather than inventing anything.
-- ============================================================

-- ------------------------------------------------------------
-- 1. Emergency-relevant fields on profiles
-- ------------------------------------------------------------
alter table public.profiles
  add column if not exists blood_group text,
  add column if not exists allergies text,
  add column if not exists medical_notes text;

alter table public.profiles
  drop constraint if exists profiles_blood_group_check;

alter table public.profiles
  add constraint profiles_blood_group_check check (
    blood_group is null or blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')
  );

comment on column public.profiles.blood_group is 'Self-reported blood group. Null until the user sets it.';
comment on column public.profiles.allergies is 'Free-text allergies, self-reported. Null until the user sets it.';
comment on column public.profiles.medical_notes is 'Free-text medical notes for responders, self-reported. Null until the user sets it.';

-- ------------------------------------------------------------
-- 2. emergency_contacts table
-- ------------------------------------------------------------
create table if not exists public.emergency_contacts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  relationship text,
  phone text not null,
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.emergency_contacts is
  'People a user has designated as emergency contacts. Entered by the user themselves — never inferred or auto-generated.';

create index if not exists emergency_contacts_user_id_idx
  on public.emergency_contacts (user_id);

drop trigger if exists emergency_contacts_set_updated_at on public.emergency_contacts;
create trigger emergency_contacts_set_updated_at
  before update on public.emergency_contacts
  for each row
  execute function public.set_updated_at();

alter table public.emergency_contacts enable row level security;

drop policy if exists "emergency_contacts_select_own" on public.emergency_contacts;
create policy "emergency_contacts_select_own"
  on public.emergency_contacts
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "emergency_contacts_insert_own" on public.emergency_contacts;
create policy "emergency_contacts_insert_own"
  on public.emergency_contacts
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "emergency_contacts_update_own" on public.emergency_contacts;
create policy "emergency_contacts_update_own"
  on public.emergency_contacts
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "emergency_contacts_delete_own" on public.emergency_contacts;
create policy "emergency_contacts_delete_own"
  on public.emergency_contacts
  for delete
  to authenticated
  using (auth.uid() = user_id);
