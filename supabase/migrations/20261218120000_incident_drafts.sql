-- ============================================================
-- Migration 8: incident drafts, one-shot submission, patient details,
-- hospital targeting and an incident audit trail.
--
-- Additive and idempotent. Existing incidents stay valid: every new
-- incidents column is nullable / has a default, and incidents with no
-- target hospital remain visible to hospital staff exactly as before.
--
--   * incident_drafts            one OPEN draft per user; the 5-step report and the
--                                voice assistant both edit this one row.
--   * submit_incident_draft()    turns a draft into ONE incident. It locks the draft,
--                                is idempotent, and incidents.source_draft_id is UNIQUE,
--                                so retries / double clicks can never create two incidents.
--   * incident_patient_details   third-party patient info, readable only by the reporter
--                                and the hospital that ACCEPTED the incident.
--   * list_participating_hospitals()  directory info for the "nearby hospitals" step.
--   * incident_events            append-only audit trail written by a trigger.
-- ============================================================

-- ------------------------------------------------------------
-- 1. extra incident columns
-- ------------------------------------------------------------
alter table public.incidents
  add column if not exists incident_time timestamptz,
  add column if not exists description text,
  add column if not exists original_transcript text,
  add column if not exists consciousness text,
  add column if not exists injured_count smallint,
  add column if not exists target_hospital_id uuid references public.hospitals (id) on delete set null,
  add column if not exists source_draft_id uuid;

alter table public.incidents drop constraint if exists incidents_consciousness_check;
alter table public.incidents add constraint incidents_consciousness_check
  check (consciousness is null or consciousness in ('conscious', 'unconscious', 'unknown'));
alter table public.incidents drop constraint if exists incidents_injured_count_check;
alter table public.incidents add constraint incidents_injured_count_check
  check (injured_count is null or injured_count between 1 and 100);
alter table public.incidents drop constraint if exists incidents_description_len_check;
alter table public.incidents add constraint incidents_description_len_check
  check (description is null or char_length(description) <= 2000);
alter table public.incidents drop constraint if exists incidents_transcript_len_check;
alter table public.incidents add constraint incidents_transcript_len_check
  check (original_transcript is null or char_length(original_transcript) <= 4000);

-- Database-level duplicate prevention: one incident per draft, ever.
create unique index if not exists incidents_source_draft_uidx
  on public.incidents (source_draft_id) where source_draft_id is not null;
create index if not exists incidents_target_hospital_idx on public.incidents (target_hospital_id);

-- ------------------------------------------------------------
-- 2. drafts
-- ------------------------------------------------------------
create table if not exists public.incident_drafts (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users (id) on delete cascade,
  step smallint not null default 1,
  -- step 1: location (captured once, reused)
  latitude double precision,
  longitude double precision,
  accuracy_meters double precision,
  address_line text,
  address_area text,
  location_corrected boolean not null default false,
  incident_time timestamptz,
  -- step 2: patient (all optional; unknown stays null)
  patient_name text,
  patient_age smallint,
  patient_gender text,
  patient_notes text,
  consciousness text,
  injured_count smallint,
  -- step 3: injury
  injury_regions text[] not null default '{}',
  description text,
  original_transcript text,
  -- step 4: hospital
  target_hospital_id uuid references public.hospitals (id) on delete set null,
  -- submission
  submitted_incident_id uuid references public.incidents (id) on delete set null,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint incident_drafts_step_check check (step between 1 and 5),
  constraint incident_drafts_lat_check check (latitude is null or latitude between -90 and 90),
  constraint incident_drafts_lng_check check (longitude is null or longitude between -180 and 180),
  constraint incident_drafts_age_check check (patient_age is null or patient_age between 0 and 120),
  constraint incident_drafts_gender_check
    check (patient_gender is null or patient_gender in ('male', 'female', 'other')),
  constraint incident_drafts_consciousness_check
    check (consciousness is null or consciousness in ('conscious', 'unconscious', 'unknown')),
  constraint incident_drafts_count_check check (injured_count is null or injured_count between 1 and 100),
  constraint incident_drafts_text_len_check check (
    coalesce(char_length(patient_name), 0) <= 200
    and coalesce(char_length(patient_notes), 0) <= 1000
    and coalesce(char_length(description), 0) <= 2000
    and coalesce(char_length(original_transcript), 0) <= 4000
    and coalesce(char_length(address_line), 0) <= 300
    and coalesce(char_length(address_area), 0) <= 300
  ),
  constraint incident_drafts_regions_check check (
    cardinality(injury_regions) <= 17
    and injury_regions <@ array[
      'head','neck','chest','abdomen','pelvis','upper_back','lower_back',
      'left_shoulder','right_shoulder','left_arm','right_arm','left_hand','right_hand',
      'left_leg','right_leg','left_foot','right_foot'
    ]::text[]
  )
);

-- At most ONE open (unsubmitted) draft per user.
create unique index if not exists incident_drafts_one_open_uidx
  on public.incident_drafts (reporter_id) where submitted_incident_id is null and submitted_at is null;

drop trigger if exists incident_drafts_set_updated_at on public.incident_drafts;
create trigger incident_drafts_set_updated_at
  before update on public.incident_drafts
  for each row execute function public.set_updated_at();

-- Clients may edit report content, never ownership or submission state.
create or replace function public.protect_incident_draft_columns()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      if new.submitted_incident_id is not null or new.submitted_at is not null then
        raise exception 'draft submission fields cannot be set from the client' using errcode = '42501';
      end if;
    else
      if new.reporter_id is distinct from old.reporter_id
         or new.created_at is distinct from old.created_at
         or new.submitted_incident_id is distinct from old.submitted_incident_id
         or new.submitted_at is distinct from old.submitted_at then
        raise exception 'draft ownership and submission fields cannot be changed from the client'
          using errcode = '42501';
      end if;
      if old.submitted_at is not null then
        raise exception 'a submitted draft can no longer be edited' using errcode = '42501';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists incident_drafts_protect on public.incident_drafts;
create trigger incident_drafts_protect
  before insert or update on public.incident_drafts
  for each row execute function public.protect_incident_draft_columns();

alter table public.incident_drafts enable row level security;

drop policy if exists "incident_drafts_select_own" on public.incident_drafts;
create policy "incident_drafts_select_own" on public.incident_drafts
  for select to authenticated using (auth.uid() = reporter_id);
drop policy if exists "incident_drafts_insert_own" on public.incident_drafts;
create policy "incident_drafts_insert_own" on public.incident_drafts
  for insert to authenticated with check (auth.uid() = reporter_id);
drop policy if exists "incident_drafts_update_own" on public.incident_drafts;
create policy "incident_drafts_update_own" on public.incident_drafts
  for update to authenticated using (auth.uid() = reporter_id) with check (auth.uid() = reporter_id);
drop policy if exists "incident_drafts_delete_own" on public.incident_drafts;
create policy "incident_drafts_delete_own" on public.incident_drafts
  for delete to authenticated using (auth.uid() = reporter_id and submitted_at is null);
-- Hospitals have NO policy on drafts: a draft is private until it is submitted.

-- Return the caller's open draft, creating it if needed (race-safe).
create or replace function public.get_or_create_incident_draft()
returns public.incident_drafts
language plpgsql
set search_path = public
as $$
declare
  v_row public.incident_drafts;
begin
  if auth.uid() is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  select * into v_row from public.incident_drafts
   where reporter_id = auth.uid() and submitted_at is null limit 1;
  if found then return v_row; end if;
  insert into public.incident_drafts (reporter_id, incident_time)
  values (auth.uid(), now())
  on conflict (reporter_id) where submitted_incident_id is null and submitted_at is null do nothing;
  select * into v_row from public.incident_drafts
   where reporter_id = auth.uid() and submitted_at is null limit 1;
  return v_row;
end;
$$;

-- ------------------------------------------------------------
-- 3. patient details (separate table so hospital access can differ)
-- ------------------------------------------------------------
create table if not exists public.incident_patient_details (
  incident_id uuid primary key references public.incidents (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  patient_name text,
  patient_age smallint,
  patient_gender text,
  patient_notes text,
  created_at timestamptz not null default now(),
  constraint ipd_age_check check (patient_age is null or patient_age between 0 and 120),
  constraint ipd_gender_check check (patient_gender is null or patient_gender in ('male', 'female', 'other'))
);

alter table public.incident_patient_details enable row level security;

drop policy if exists "ipd_select_own" on public.incident_patient_details;
create policy "ipd_select_own" on public.incident_patient_details
  for select to authenticated using (auth.uid() = reporter_id);

-- Only the hospital that has ACCEPTED the incident may read patient details.
drop policy if exists "ipd_select_accepting_hospital" on public.incident_patient_details;
create policy "ipd_select_accepting_hospital" on public.incident_patient_details
  for select to authenticated
  using (
    public.current_hospital_id() is not null
    and exists (
      select 1 from public.incidents i
       where i.id = incident_id and i.hospital_id = public.current_hospital_id()
    )
  );
-- No insert/update policies: rows are written only by submit_incident_draft().

-- ------------------------------------------------------------
-- 4. hospital directory + visibility by target hospital
-- ------------------------------------------------------------
create or replace function public.list_participating_hospitals()
returns table (id uuid, name text, address text, city text, phone text, latitude double precision, longitude double precision)
language sql
stable
security definer
set search_path = public
as $$
  select h.id, h.name, h.address, h.city, h.phone, h.latitude, h.longitude
    from public.hospitals h
   where auth.uid() is not null
   order by h.name
$$;
revoke all on function public.list_participating_hospitals() from public, anon;
grant execute on function public.list_participating_hospitals() to authenticated;

-- Staff see unclaimed incidents addressed to THEIR hospital, or legacy ones with no target.
drop policy if exists "incidents_select_hospital" on public.incidents;
create policy "incidents_select_hospital"
  on public.incidents
  for select
  to authenticated
  using (
    public.current_hospital_id() is not null
    and (
      hospital_id = public.current_hospital_id()
      or (
        hospital_id is null
        and status in ('LOCATED', 'ANALYZING', 'MATCHED')
        and (target_hospital_id is null or target_hospital_id = public.current_hospital_id())
      )
    )
  );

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
     and (target_hospital_id is null or target_hospital_id = v_hospital)
  returning * into v_row;

  if not found then
    raise exception 'This incident is no longer available to accept'
      using errcode = 'P0002';
  end if;
  return v_row;
end;
$$;

-- ------------------------------------------------------------
-- 5. protect the new incident columns (4th version of this trigger function)
-- ------------------------------------------------------------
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
    if new.target_hospital_id is distinct from old.target_hospital_id
       or new.source_draft_id is distinct from old.source_draft_id then
      raise exception 'the selected hospital and source draft cannot be changed after submission'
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

-- ------------------------------------------------------------
-- 6. one-shot, idempotent submission
-- ------------------------------------------------------------
create or replace function public.submit_incident_draft(p_draft_id uuid)
returns public.incidents
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_draft public.incident_drafts;
  v_incident public.incidents;
begin
  if v_uid is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;

  -- Lock the draft: concurrent / repeated calls queue here.
  select * into v_draft from public.incident_drafts
   where id = p_draft_id and reporter_id = v_uid
   for update;
  if not found then
    raise exception 'Draft not found' using errcode = 'P0002';
  end if;

  -- Already submitted (retry, double click, slow network): return the SAME incident.
  if v_draft.submitted_incident_id is not null then
    select * into v_incident from public.incidents where id = v_draft.submitted_incident_id;
    if found then return v_incident; end if;
  end if;
  select * into v_incident from public.incidents where source_draft_id = v_draft.id;
  if found then return v_incident; end if;

  if v_draft.latitude is null and coalesce(btrim(v_draft.address_line), '') = '' then
    raise exception 'A location is required before submitting' using errcode = '22023';
  end if;

  insert into public.incidents (
    reporter_id, status, latitude, longitude, accuracy_meters, address_line, address_area,
    injury_regions, incident_time, description, original_transcript, consciousness,
    injured_count, target_hospital_id, source_draft_id
  ) values (
    v_uid, 'LOCATED', v_draft.latitude, v_draft.longitude, v_draft.accuracy_meters,
    v_draft.address_line, v_draft.address_area, v_draft.injury_regions,
    coalesce(v_draft.incident_time, now()), v_draft.description, v_draft.original_transcript,
    v_draft.consciousness, v_draft.injured_count, v_draft.target_hospital_id, v_draft.id
  ) returning * into v_incident;

  if v_draft.patient_name is not null or v_draft.patient_age is not null
     or v_draft.patient_gender is not null or v_draft.patient_notes is not null then
    insert into public.incident_patient_details
      (incident_id, reporter_id, patient_name, patient_age, patient_gender, patient_notes)
    values (v_incident.id, v_uid, v_draft.patient_name, v_draft.patient_age,
            v_draft.patient_gender, v_draft.patient_notes);
  end if;

  update public.incident_drafts
     set submitted_incident_id = v_incident.id, submitted_at = now()
   where id = v_draft.id;

  return v_incident;
end;
$$;
revoke all on function public.submit_incident_draft(uuid) from public, anon;
grant execute on function public.submit_incident_draft(uuid) to authenticated;
revoke all on function public.get_or_create_incident_draft() from public, anon;
grant execute on function public.get_or_create_incident_draft() to authenticated;

-- ------------------------------------------------------------
-- 7. audit trail
-- ------------------------------------------------------------
create table if not exists public.incident_events (
  id bigint generated always as identity primary key,
  incident_id uuid not null references public.incidents (id) on delete cascade,
  actor_id uuid,
  event text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists incident_events_incident_idx on public.incident_events (incident_id, created_at);
alter table public.incident_events enable row level security;

-- Anyone who can see the incident can see its history (RLS on incidents applies inside).
drop policy if exists "incident_events_select_visible" on public.incident_events;
create policy "incident_events_select_visible" on public.incident_events
  for select to authenticated
  using (exists (select 1 from public.incidents i where i.id = incident_id));
-- No insert/update/delete policies: written only by the trigger below.

create or replace function public.log_incident_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.incident_events (incident_id, actor_id, event, detail)
    values (new.id, auth.uid(), 'submitted',
            jsonb_build_object('status', new.status, 'target_hospital_id', new.target_hospital_id));
  elsif new.status is distinct from old.status or new.hospital_id is distinct from old.hospital_id then
    insert into public.incident_events (incident_id, actor_id, event, detail)
    values (new.id, auth.uid(),
            case
              when new.status = 'RESPONDING' and old.status <> 'RESPONDING' then 'accepted'
              when new.status = 'RESOLVED' then 'resolved'
              when new.status = 'CANCELLED' then 'cancelled'
              when old.status = 'RESPONDING' and new.hospital_id is null then 'released'
              else 'status_changed'
            end,
            jsonb_build_object('from', old.status, 'to', new.status, 'hospital_id', new.hospital_id));
  end if;
  return new;
end;
$$;

drop trigger if exists incidents_log_event on public.incidents;
create trigger incidents_log_event
  after insert or update on public.incidents
  for each row execute function public.log_incident_event();

-- Realtime for drafts is not needed; events help the tracking timeline.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'incident_events') then
    alter publication supabase_realtime add table public.incident_events;
  end if;
end $$;
