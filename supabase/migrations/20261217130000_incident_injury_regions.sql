-- ============================================================
-- LifeLens AI — reporter-submitted injury regions
--
-- Depends on migrations 1-6 (see README "Backend setup").
--
-- Adds incidents.injury_regions: the body regions the reporter marked
-- (e.g. {chest,left_arm}). This is the ONLY source for the hospital's 3D
-- body highlights — the viewer never infers or invents injuries.
--
-- The allowed keys must match REGION_KEYS in src/anatomy/regions.ts.
-- Reporters may edit the list on their own incident while it is still
-- active; once it is RESOLVED or CANCELLED it is frozen.
-- Idempotent; does not modify earlier migration files.
-- ============================================================

alter table public.incidents
  add column if not exists injury_regions text[] not null default '{}';

alter table public.incidents
  drop constraint if exists incidents_injury_regions_check;
alter table public.incidents
  add constraint incidents_injury_regions_check check (
    cardinality(injury_regions) <= 17
    and injury_regions <@ array[
      'head', 'neck', 'chest', 'abdomen', 'pelvis', 'upper_back', 'lower_back',
      'left_shoulder', 'right_shoulder', 'left_arm', 'right_arm',
      'left_hand', 'right_hand', 'left_leg', 'right_leg',
      'left_foot', 'right_foot'
    ]::text[]
  );

-- Extend the client-column protection (latest version of the function):
-- injury_regions is client-editable, but only while the incident is active.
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
    if new.injury_regions is distinct from old.injury_regions
       and old.status in ('RESOLVED', 'CANCELLED') then
      raise exception 'injury regions cannot be changed on a closed incident'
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
