# LifeLens AI — Landing Experience

Smart Accident Response & Emergency Assistance System — command-center style
landing page rebuilt with React, Vite, TypeScript, Tailwind CSS v4, and
Framer Motion.

## Getting started

```bash
npm install
npm run dev       # local dev server
npm run build     # production build (outputs to dist/)
```

## Structure

```
src/
  components/
    Navbar.tsx              top nav with heartbeat logo
    SystemStatus.tsx        pulsing "SYSTEM ONLINE" indicator
    EmergencyTimeline.tsx   full-sequence recap strip
    Footer.tsx
    hero/
      HeroSection.tsx
      IncidentRadar.tsx     animated radar/viewport visualization
    workflow/
      WorkflowSection.tsx   shared numbered-section layout + scroll reveal
      SimulationPanel.tsx   shared "LIFELENS / 0N SIMULATION" panel chrome
      WorkflowSequence.tsx  assembles steps 01–08 in order
      AccidentSimulation.tsx
      CaptureSimulation.tsx
      AIAnalysisSimulation.tsx
      LocationSimulation.tsx
      HospitalSignalSimulation.tsx
      ResponseSimulation.tsx
      TrackSimulation.tsx
      ResolveSimulation.tsx
  lib/
    constants.ts   copy + step data for the 8-step workflow
    useRevealed.ts helper hook (available for future manual scroll-reveal needs)
```

## Backend setup (Supabase)

1. Copy `.env.example` to `.env.local` and fill in `VITE_SUPABASE_URL` and
   `VITE_SUPABASE_PUBLISHABLE_KEY` (Project Settings -> API). Only the
   publishable/anon key belongs in the frontend. Never put a `service_role`
   key, or any future Gemini/Groq key, in a `VITE_*` variable — those are
   bundled into the browser.
2. Apply the migrations in `supabase/migrations/` **in filename order**
   (SQL Editor, or `npx supabase db push`):

   | Order | File | Purpose |
   |---|---|---|
   | 1 | `20260905152013_initial_lifelens_foundation.sql` | `profiles`, signup trigger, RLS |
   | 2 | `20260908121234_incidents_foundation.sql` | `incidents`, RLS |
   | 3 | `20260925120000_incidents_address_fields.sql` | address columns |
   | 4 | `20260929130000_emergency_profile_and_contacts.sql` | profile columns, `emergency_contacts` |
   | 5 | `20261215120000_security_hardening.sql` | role/status protection, single primary contact |
   | 6 | `20261215150000_hospital_portal.sql` | hospitals, hospital RLS, accept/resolve/release functions, realtime |
   | 7 | `20261217130000_incident_injury_regions.sql` | `incidents.injury_regions` (reporter-marked body regions) + updated protection trigger |
   | 8 | `20261218120000_incident_drafts.sql` | one open draft per user, idempotent `submit_incident_draft()`, patient details (accepting hospital only), hospital targeting, participating-hospital directory, audit trail |

   All are idempotent. Promote a hospital user manually in the SQL editor:
   `update public.profiles set role = 'HOSPITAL_STAFF' where email = '...';`
3. **Hospital staff** are created by an administrator only — there is no
   self-service path. Follow `supabase/manual/create_hospital_and_assign_staff.sql`
   (create the hospital, let the person sign up, then promote them in the SQL
   editor).
4. Authentication -> URL Configuration: add your dev/deploy URL to the
   allowed redirect URLs.

## Portals and routes

| Portal | Who | Routes |
|---|---|---|
| User | `USER` / `BYSTANDER` / `ADMIN` | `/dashboard`, `/dashboard/report`, `/dashboard/incidents`, `/dashboard/profile`, `/dashboard/contacts`, `/dashboard/assistance`, `/dashboard/settings` |
| Hospital | `HOSPITAL_STAFF` only | `/hospital`, `/hospital/incidents`, `/hospital/incidents/:id`, `/hospital/history`, `/hospital/profile`, `/hospital/settings` |

Route guards only keep the portals separate. The real access control is
Supabase RLS plus the `hospital_*_incident` functions — hospital staff have no
direct write access to incidents.

Not built yet (shown honestly as "not available" in the hospital portal):
Gemini injury assessment, injury image upload, automatic hospital matching.

## Demonstration setup (user + hospital)

No demo accounts are shipped. Create them yourself (nothing here contains real credentials):

1. Apply every migration in `supabase/migrations` (SQL Editor, in filename order).
2. Sign up **two** accounts at `/signup`: one normal user and one that will become hospital staff.
3. Run the SQL in `supabase/manual/create_hospital_and_assign_staff.sql` in the Supabase SQL Editor
   (create the hospital, then set the second account's `role` to `HOSPITAL_STAFF` and its `hospital_id`).
4. Sign in with each account at `/login`. The role decides where you land: users open `/dashboard`,
   hospital staff open `/hospital`. The login page also has a **Hospital staff sign-in** link (cosmetic —
   it grants nothing). Use two browser profiles or one normal + one private window to show both at once.

Suggested demonstration sequence:
1. Normal user, **Home** → *Report an accident* → share location (optionally mark body regions) → report.
2. Same user: **My Incidents** shows the new report with a live status.
3. Hospital staff, **Incoming Incidents** shows it (live, no refresh) → open it → *Accept & respond*.
4. Hospital: patient profile and contacts are now visible; the 3D view shows the marked regions.
   The user sees the status change to *Responding*.
5. Hospital: *Mark resolved* (or *Release to queue*). The incident moves to **Incident History**.
6. Show that a normal user opening `/hospital` is redirected to `/dashboard`.

## 3D anatomy viewer

`src/anatomy/` renders an interactive Three.js body model (`public/models/lifelens-body.glb`) built from
**BodyParts3D 4.0** (© The Database Center for Life Science, **CC BY 4.0**; see `public/models/ATTRIBUTION.md`).
Only body regions the reporter explicitly marked are highlighted; nothing is inferred or diagnosed.
The region keys in `src/anatomy/regions.ts` must stay in sync with the check constraint in migration 7.
If WebGL is unavailable the viewer falls back to a text list of the reported regions.

## Design tokens

Defined in `src/index.css` under the Tailwind v4 `@theme` block:
- `--color-bg`, `--color-bg-panel` — near-black charcoal surfaces
- `--color-ink`, `--color-ink-dim`, `--color-ink-faint` — off-white text scale
- `--color-red` — emergency accent
- `--color-cyan` — system/data accent
- `--font-display` (Anton), `--font-mono` (JetBrains Mono), `--font-body` (IBM Plex Sans)

## Extending toward the full application

Each simulation component is self-contained and only receives scroll-trigger
timing from its parent `WorkflowSection` — swap in real data (GPS coords,
hospital lists, live tracking positions, Gemini Vision output) without
touching layout or motion code. `Navbar`'s "Get Started" and the footer CTA
are anchored to `#get-started` and are the intended entry points for wiring
up Supabase auth once the backend is connected.

Motion respects `prefers-reduced-motion` globally via `src/index.css`.
