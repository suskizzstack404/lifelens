-- ============================================================
-- LifeLens AI — Hospital portal foundation
--
-- Depends on (apply first, in filename order):
--   20260905152013 .. 20261215120000 (see README "Backend setup")
--
-- Adds:
--   * public.hospitals                      (hospital directory; staff are linked to one)
--   * profiles.hospital_id                  (which hospital a HOSPITAL_STAFF user works for)
--   * incidents.hospital_id / accepted_by / accepted_at / resolved_at
--   * helper functions used by RLS policies
--   * narrowly-scoped READ policies for hospital staff
--   * three RPC functions that are the ONLY way hospital staff change an
--     incident: hospital_accept_incident / _resolve_ / _release_
--   * Realtime publication for public.incidents (RLS still applies)
--
-- Security model
--   - HOSPITAL_STAFF can be granted only by an administrator in the SQL
--     editor (or service role). Clients cannot set role or hospital_id
--     (enforced by triggers, extending the Phase 1 hardening).
--   - Hospital staff have NO direct UPDATE/INSERT/DELETE on incidents.
--     Status changes go through the SECURITY DEFINER functions below,
--     which re-check role, hospital and current status in one atomic
--     statement.
--   - Until hospital matching exists, an unclaimed incident (hospital_id
--     is null, status LOCATED/ANALYZING/MATCHED) is visible to ALL
--     hospital staff. Patient medical profile and emergency contacts are
--     visible only to staff of the hospital that has ACCEPTED the incident.
-- ============================================================

-- ------------------------------------------------------------
-- 1. hospitals
-- ------------------------------------------------------------
create table if not exists public.hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  address text,
  city text,
  phone text,
  latitude double precision,
  longitude double precision,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint hospitals_name_check check (char_length(name) between 1 and 200)
);

comment on table public.hospitals is
  'Hospital directory. Rows are created by an administrator (SQL editor / service role); there is no client write access.';

drop trigger if exists hospitals_set_updated_at on public.hospitals;
create trigger hospitals_set_updated_at
  before update on public.hospitals
  for each row
  execute function public.set_updated_at();

alter table public.hospitals enable row level security;

-- ------------------------------------------------------------
-- 2. link columns
-- ------------------------------------------------------------
alter table public.profiles
  add column if not exists hospital_id uuid references public.hospitals (id) on delete set null;

alter table public.incidents
  add column if not exists hospital_id uuid references public.hospitals (id) on delete set null,
  add column if not exists accepted_by uuid references auth.users (id) on delete set null,
  add column if not exists accepted_at timestamptz,
  add column if not exists resolved_at timestamptz;

create index if not exists profiles_hospital_idx on public.profiles (hospital_id);
create index if not exists incidents_hospital_status_idx on public.incidents (hospital_id, status);

-- ------------------------------------------------------------
-- 3. helper functions (SECURITY DEFINER so policies can consult
--    profiles/incidents without recursive RLS evaluation)
-- ------------------------------------------------------------
create or replace function public.current_hospital_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.hospital_id
    from public.profiles p
   where p.id = auth.uid()
     and p.role = 'HOSPITAL_STAFF'
$$;

-- True when the caller's hospital has ACCEPTED an incident reported by
-- p_reporter_id (i.e. the caller is authorised to see that patient's
-- emergency profile and contacts).
create or replace function public.hospital_can_view_reporter(p_reporter_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.current_hospital_id() is not null
     and exists (
       select 1
         from public.incidents i
        where i.reporter_id = p_reporter_id
          and i.hospital_id is not null
          and i.hospital_id = public.current_hospital_id()
     )
$$;

revoke all on function public.current_hospital_id() from public, anon;
revoke all on function public.hospital_can_view_reporter(uuid) from public, anon;
grant execute on function public.current_hospital_id() to authenticated;
grant execute on function public.hospital_can_view_reporter(uuid) to authenticated;

-- ------------------------------------------------------------
-- 4. read policies for hospital staff
-- ------------------------------------------------------------
drop policy if exists "hospitals_select_own_hospital" on public.hospitals;
create policy "hospitals_select_own_hospital"
  on public.hospitals
  for select
  to authenticated
  using (id = public.current_hospital_id());

drop policy if exists "incidents_select_hospital" on public.incidents;
create policy "incidents_select_hospital"
  on public.incidents
  for select
  to authenticated
  using (
    public.current_hospital_id() is not null
    and (
      hospital_id = public.current_hospital_id()
      or (hospital_id is null and status in ('LOCATED', 'ANALYZING', 'MATCHED'))
    )
  );

drop policy if exists "profiles_select_hospital_patient" on public.profiles;
create policy "profiles_select_hospital_patient"
  on public.profiles
  for select
  to authenticated
  using (public.hospital_can_view_reporter(id));

drop policy if exists "emergency_contacts_select_hospital" on public.emergency_contacts;
create policy "emergency_contacts_select_hospital"
  on public.emergency_contacts
  for select
  to authenticated
  using (public.hospital_can_view_reporter(user_id));

-- ------------------------------------------------------------
-- 5. extend the Phase 1 column-protection triggers
--    (create or replace — the earlier migration file is untouched)
-- ------------------------------------------------------------
create or replace function public.protect_profile_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.role is distinct from old.role then
      raise exception 'profiles.role cannot be changed from the client'
        using errcode = '42501';
    end if;
    if new.hospital_id is distinct from old.hospital_id then
      raise exception 'profiles.hospital_id cannot be changed from the client'
        using errcode = '42501';
    end if;
    if new.id is distinct from old.id then
      raise exception 'profiles.id cannot be changed'
        using errcode = '42501';
    end if;
    if new.email is distinct from old.email then
      raise exception 'profiles.email cannot be changed from the client'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

-- A reporter may now also cancel a false alarm while a hospital is
-- RESPONDING (the hospital keeps its hospital_id, so the cancellation
-- shows in its history). Responder-side fields are never client-writable.
create or replace function public.protect_incident_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if new.reporter_id is distinct from old.reporter_id then
      raise exception 'incidents.reporter_id cannot be changed'
        using errcode = '42501';
    end if;
    if new.created_at is distinct from old.created_at then
      raise exception 'incidents.created_at cannot be changed'
        using errcode = '42501';
    end if;
    if new.hospital_id is distinct from old.hospital_id
       or new.accepted_by is distinct from old.accepted_by
       or new.accepted_at is distinct from old.accepted_at
       or new.resolved_at is distinct from old.resolved_at then
      raise exception 'responder fields cannot be changed from the client'
        using errcode = '42501';
    end if;

    if new.status is distinct from old.status then
      if not (
        (old.status = 'REPORTED' and new.status in ('LOCATED', 'CANCELLED'))
        or (old.status in ('LOCATED', 'ANALYZING', 'MATCHED', 'RESPONDING') and new.status = 'CANCELLED')
      ) then
        raise exception 'incident status change % -> % is not allowed from the client',
          old.status, new.status
          using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

-- ------------------------------------------------------------
-- 6. hospital actions (the only way staff change an incident)
-- ------------------------------------------------------------
create or replace function public.hospital_accept_incident(p_incident_id uuid)
returns public.incidents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hospital uuid := public.current_hospital_id();
  v_row public.incidents;
begin
  if auth.uid() is null or v_hospital is null then
    raise exception 'Only hospital staff assigned to a hospital can accept incidents'
      using errcode = '42501';
  end if;

  update public.incidents
     set status = 'RESPONDING',
         hospital_id = v_hospital,
         accepted_by = auth.uid(),
         accepted_at = now()
   where id = p_incident_id
     and hospital_id is null
     and status in ('LOCATED', 'ANALYZING', 'MATCHED')
  returning * into v_row;

  if not found then
    raise exception 'This incident is no longer available to accept'
      using errcode = 'P0002';
  end if;
  return v_row;
end;
$$;

create or replace function public.hospital_resolve_incident(p_incident_id uuid)
returns public.incidents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hospital uuid := public.current_hospital_id();
  v_row public.incidents;
begin
  if auth.uid() is null or v_hospital is null then
    raise exception 'Only hospital staff assigned to a hospital can resolve incidents'
      using errcode = '42501';
  end if;

  update public.incidents
     set status = 'RESOLVED',
         resolved_at = now()
   where id = p_incident_id
     and hospital_id = v_hospital
     and status = 'RESPONDING'
  returning * into v_row;

  if not found then
    raise exception 'Only an incident your hospital is responding to can be resolved'
      using errcode = 'P0002';
  end if;
  return v_row;
end;
$$;

-- Hand an accepted incident back to the unclaimed pool (e.g. the
-- hospital cannot respond after all).
create or replace function public.hospital_release_incident(p_incident_id uuid)
returns public.incidents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hospital uuid := public.current_hospital_id();
  v_row public.incidents;
begin
  if auth.uid() is null or v_hospital is null then
    raise exception 'Only hospital staff assigned to a hospital can release incidents'
      using errcode = '42501';
  end if;

  update public.incidents
     set status = 'LOCATED',
         hospital_id = null,
         accepted_by = null,
         accepted_at = null
   where id = p_incident_id
     and hospital_id = v_hospital
     and status = 'RESPONDING'
  returning * into v_row;

  if not found then
    raise exception 'Only an incident your hospital is responding to can be released'
      using errcode = 'P0002';
  end if;
  return v_row;
end;
$$;

revoke all on function public.hospital_accept_incident(uuid) from public, anon;
revoke all on function public.hospital_resolve_incident(uuid) from public, anon;
revoke all on function public.hospital_release_incident(uuid) from public, anon;
grant execute on function public.hospital_accept_incident(uuid) to authenticated;
grant execute on function public.hospital_resolve_incident(uuid) to authenticated;
grant execute on function public.hospital_release_incident(uuid) to authenticated;

-- ------------------------------------------------------------
-- 7. Realtime (row changes are still filtered by the RLS policies above)
-- ------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = 'incidents'
     ) then
    alter publication supabase_realtime add table public.incidents;
  end if;
end;
$$;
