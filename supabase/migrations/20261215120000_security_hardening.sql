-- ============================================================
-- LifeLens AI — Phase 1 security hardening
--
-- Depends on (must already be applied, in this order):
--   20260905152013_initial_lifelens_foundation.sql
--   20260908121234_incidents_foundation.sql
--   20260925120000_incidents_address_fields.sql
--   20260929130000_emergency_profile_and_contacts.sql
--
-- Fixes:
--   1. profiles: a signed-in user could run
--        update profiles set role = 'ADMIN' where id = auth.uid()
--      because the "profiles_update_own" policy only checks row
--      ownership, not which columns change. role/id/email are now
--      immutable for client requests.
--   2. incidents: a reporter could set their own incident to
--      RESPONDING / RESOLVED (or insert one already in that state).
--      Clients may now only insert REPORTED/LOCATED incidents and may
--      only move them REPORTED -> LOCATED or -> CANCELLED. All other
--      transitions are reserved for trusted server-side code (SQL
--      editor, service role, future security-definer functions).
--   3. emergency_contacts: at most one primary contact per user,
--      enforced in the database, plus basic length limits.
--
-- How "client request" is detected: Supabase's API runs queries as the
-- Postgres roles `anon` / `authenticated`. The SQL editor, migrations
-- and the service-role key run as other roles (postgres, service_role),
-- so an administrator can still promote a user manually, e.g.
--   update public.profiles set role = 'HOSPITAL_STAFF' where email = '...';
--
-- This migration is idempotent and does not modify earlier migrations.
-- ============================================================

-- ------------------------------------------------------------
-- 1. profiles: protect identity and role columns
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

drop trigger if exists profiles_protect_columns on public.profiles;
create trigger profiles_protect_columns
  before update on public.profiles
  for each row
  execute function public.protect_profile_columns();

-- ------------------------------------------------------------
-- 2. incidents: clients cannot choose responder-side statuses
-- ------------------------------------------------------------
-- Insert: only REPORTED or LOCATED may be created by a reporter.
drop policy if exists "incidents_insert_own" on public.incidents;
create policy "incidents_insert_own"
  on public.incidents
  for insert
  to authenticated
  with check (
    auth.uid() = reporter_id
    and status in ('REPORTED', 'LOCATED')
  );

-- Update: row-level ownership stays as in the earlier migration; the
-- trigger below restricts WHICH changes a client may make.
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

    if new.status is distinct from old.status then
      if not (
        (old.status = 'REPORTED' and new.status in ('LOCATED', 'CANCELLED'))
        or (old.status in ('LOCATED', 'ANALYZING', 'MATCHED') and new.status = 'CANCELLED')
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

drop trigger if exists incidents_protect_columns on public.incidents;
create trigger incidents_protect_columns
  before update on public.incidents
  for each row
  execute function public.protect_incident_columns();

-- ------------------------------------------------------------
-- 3. emergency_contacts: single primary + length limits
-- ------------------------------------------------------------
-- When a contact is saved as primary, demote the user's other contacts.
-- Runs as the invoking user; the demoted rows are their own, so the
-- existing own-row RLS policies already allow it.
create or replace function public.enforce_single_primary_contact()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.is_primary then
    update public.emergency_contacts
       set is_primary = false
     where user_id = new.user_id
       and id <> new.id
       and is_primary;
  end if;
  return null;
end;
$$;

drop trigger if exists emergency_contacts_single_primary on public.emergency_contacts;
create trigger emergency_contacts_single_primary
  after insert or update of is_primary on public.emergency_contacts
  for each row
  when (new.is_primary)
  execute function public.enforce_single_primary_contact();

-- NOT VALID: applies to new/changed rows without failing on any rows
-- that already exist.
alter table public.emergency_contacts
  drop constraint if exists emergency_contacts_length_check;
alter table public.emergency_contacts
  add constraint emergency_contacts_length_check check (
    char_length(name) between 1 and 100
    and char_length(phone) between 1 and 32
    and (relationship is null or char_length(relationship) <= 60)
  ) not valid;

alter table public.profiles
  drop constraint if exists profiles_text_length_check;
alter table public.profiles
  add constraint profiles_text_length_check check (
    (full_name is null or char_length(full_name) <= 120)
    and (allergies is null or char_length(allergies) <= 1000)
    and (medical_notes is null or char_length(medical_notes) <= 2000)
  ) not valid;

alter table public.incidents
  drop constraint if exists incidents_notes_length_check;
alter table public.incidents
  add constraint incidents_notes_length_check check (
    notes is null or char_length(notes) <= 2000
  ) not valid;
