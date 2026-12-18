export type IncidentStatus =
  | "REPORTED"
  | "LOCATED"
  | "ANALYZING"
  | "MATCHED"
  | "RESPONDING"
  | "RESOLVED"
  | "CANCELLED";

export type EmergencyContact = {
  id: string;
  user_id: string;
  name: string;
  relationship: string | null;
  phone: string;
  is_primary: boolean;
  created_at: string;
  updated_at: string;
};

export type Incident = {
  id: string;
  reporter_id: string;
  status: IncidentStatus;
  latitude: number | null;
  longitude: number | null;
  accuracy_meters: number | null;
  /** Real reverse-geocoded label (landmark/road), e.g. "Vartak College". Null if geocoding failed/unavailable. */
  address_line: string | null;
  /** Real reverse-geocoded area/city/state, e.g. "Vasai West, Maharashtra". Null if unavailable. */
  address_area: string | null;
  notes: string | null;
  /** Body regions the reporter marked (keys from src/anatomy/regions.ts). Empty if none. */
  injury_regions: string[];
  incident_time: string | null;
  /** What the reporter said or typed about the incident. */
  description: string | null;
  original_transcript: string | null;
  consciousness: "conscious" | "unconscious" | "unknown" | null;
  injured_count: number | null;
  /** Participating hospital the reporter chose; null if none was chosen. */
  target_hospital_id: string | null;
  source_draft_id: string | null;
  /** Set when a hospital accepts the incident; null while unclaimed. */
  hospital_id: string | null;
  accepted_by: string | null;
  accepted_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Hospital = {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  phone: string | null;
  latitude: number | null;
  longitude: number | null;
};

export type Gender = "male" | "female" | "other";
export type Consciousness = "conscious" | "unconscious" | "unknown";

/** The single open report a user is building (one row per reporting session). */
export type IncidentDraft = {
  id: string;
  reporter_id: string;
  step: number;
  latitude: number | null;
  longitude: number | null;
  accuracy_meters: number | null;
  address_line: string | null;
  address_area: string | null;
  location_corrected: boolean;
  incident_time: string | null;
  patient_name: string | null;
  patient_age: number | null;
  patient_gender: Gender | null;
  patient_notes: string | null;
  consciousness: Consciousness | null;
  injured_count: number | null;
  injury_regions: string[];
  description: string | null;
  original_transcript: string | null;
  target_hospital_id: string | null;
  submitted_incident_id: string | null;
  submitted_at: string | null;
};

/** Editable draft fields (everything the client is allowed to change). */
export type DraftPatch = Partial<Omit<IncidentDraft, "id" | "reporter_id" | "submitted_incident_id" | "submitted_at">>;

export type PatientDetails = {
  incident_id: string;
  patient_name: string | null;
  patient_age: number | null;
  patient_gender: Gender | null;
  patient_notes: string | null;
};

export type IncidentEvent = {
  id: number;
  incident_id: string;
  event: string;
  created_at: string;
};

/** Directory entry returned by list_participating_hospitals(). */
export type ParticipatingHospital = Hospital;
