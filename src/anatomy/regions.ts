/**
 * Body regions a reporter can mark and the hospital viewer can highlight.
 *
 * Coordinates are in the BodyParts3D model's space (metres, Y up, +Z = front,
 * +X = the PATIENT'S LEFT, so the patient's left appears on the viewer's right
 * in the front view — the standard anatomical convention). Anchors were
 * measured from real bone positions in the model (e.g. humerus, femur, sternum,
 * lumbar vertebrae), and the viewer snaps each one onto the skin surface.
 *
 * The same keys are stored in `incidents.injury_regions` and validated by the
 * database (see the injury_regions migration), so keep the two lists in sync.
 */
export const REGION_KEYS = [
  "head",
  "neck",
  "chest",
  "abdomen",
  "pelvis",
  "upper_back",
  "lower_back",
  "left_shoulder",
  "right_shoulder",
  "left_arm",
  "right_arm",
  "left_hand",
  "right_hand",
  "left_leg",
  "right_leg",
  "left_foot",
  "right_foot",
] as const;

export type RegionKey = (typeof REGION_KEYS)[number];

export type BodyRegion = {
  key: RegionKey;
  label: string;
  /** Which side of the body the region is on (decides where the marker is placed). */
  side: "front" | "back";
  /** [x, y] in model metres; x > 0 is the patient's left. */
  anchor: [number, number];
};

export const BODY_REGIONS: BodyRegion[] = [
  { key: "head", label: "Head", side: "front", anchor: [0, 1.65] },
  { key: "neck", label: "Neck", side: "front", anchor: [0, 1.52] },
  { key: "chest", label: "Chest", side: "front", anchor: [0, 1.3] },
  { key: "abdomen", label: "Abdomen", side: "front", anchor: [0, 1.1] },
  { key: "pelvis", label: "Pelvis / hip", side: "front", anchor: [0, 0.93] },
  { key: "upper_back", label: "Upper back", side: "back", anchor: [0, 1.34] },
  { key: "lower_back", label: "Lower back", side: "back", anchor: [0, 1.07] },
  { key: "left_shoulder", label: "Left shoulder", side: "front", anchor: [0.17, 1.4] },
  { key: "right_shoulder", label: "Right shoulder", side: "front", anchor: [-0.17, 1.4] },
  { key: "left_arm", label: "Left arm", side: "front", anchor: [0.19, 1.2] },
  { key: "right_arm", label: "Right arm", side: "front", anchor: [-0.19, 1.2] },
  { key: "left_hand", label: "Left hand", side: "front", anchor: [0.26, 0.85] },
  { key: "right_hand", label: "Right hand", side: "front", anchor: [-0.26, 0.85] },
  { key: "left_leg", label: "Left leg", side: "front", anchor: [0.08, 0.46] },
  { key: "right_leg", label: "Right leg", side: "front", anchor: [-0.08, 0.46] },
  { key: "left_foot", label: "Left foot", side: "front", anchor: [0.07, 0.04] },
  { key: "right_foot", label: "Right foot", side: "front", anchor: [-0.07, 0.04] },
];

const BY_KEY = new Map(BODY_REGIONS.map((r) => [r.key, r]));

export function regionLabel(key: string): string {
  return BY_KEY.get(key as RegionKey)?.label ?? key;
}

export function isRegionKey(value: string): value is RegionKey {
  return BY_KEY.has(value as RegionKey);
}
