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
