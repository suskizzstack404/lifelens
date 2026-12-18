import { useState } from "react";
import { BODY_REGIONS, type RegionKey } from "../../anatomy/regions";
import { Card } from "../portal/ui";

type Shape =
  | { t: "ellipse"; cx: number; cy: number; rx: number; ry: number }
  | { t: "rect"; x: number; y: number; w: number; h: number; r?: number };

/**
 * Simple 2D body map in a 200 x 400 box. In the FRONT view the patient's left is on the
 * viewer's right; in the BACK view it is on the viewer's left. `keyFor` maps a drawn shape
 * to the region key it represents.
 */
const FRONT: { key: RegionKey; shape: Shape }[] = [
  { key: "head", shape: { t: "ellipse", cx: 100, cy: 30, rx: 22, ry: 26 } },
  { key: "neck", shape: { t: "rect", x: 91, y: 55, w: 18, h: 16, r: 6 } },
  { key: "right_shoulder", shape: { t: "ellipse", cx: 60, cy: 84, rx: 17, ry: 14 } },
  { key: "left_shoulder", shape: { t: "ellipse", cx: 140, cy: 84, rx: 17, ry: 14 } },
  { key: "chest", shape: { t: "rect", x: 73, y: 72, w: 54, h: 52, r: 14 } },
  { key: "abdomen", shape: { t: "rect", x: 75, y: 128, w: 50, h: 40, r: 12 } },
  { key: "pelvis", shape: { t: "rect", x: 72, y: 172, w: 56, h: 34, r: 14 } },
  { key: "right_arm", shape: { t: "rect", x: 38, y: 100, w: 22, h: 84, r: 11 } },
  { key: "left_arm", shape: { t: "rect", x: 140, y: 100, w: 22, h: 84, r: 11 } },
  { key: "right_hand", shape: { t: "ellipse", cx: 46, cy: 202, rx: 12, ry: 15 } },
  { key: "left_hand", shape: { t: "ellipse", cx: 154, cy: 202, rx: 12, ry: 15 } },
  { key: "right_leg", shape: { t: "rect", x: 72, y: 212, w: 27, h: 128, r: 13 } },
  { key: "left_leg", shape: { t: "rect", x: 101, y: 212, w: 27, h: 128, r: 13 } },
  { key: "right_foot", shape: { t: "ellipse", cx: 85, cy: 364, rx: 15, ry: 11 } },
  { key: "left_foot", shape: { t: "ellipse", cx: 115, cy: 364, rx: 15, ry: 11 } },
];

const BACK: { key: RegionKey; shape: Shape }[] = FRONT.filter(
  (s) => s.key !== "chest" && s.key !== "abdomen",
)
  // Mirror left/right: from behind, the patient's left is on the viewer's left.
  .map((s) => ({
    ...s,
    shape:
      s.shape.t === "ellipse"
        ? { ...s.shape, cx: 200 - s.shape.cx }
        : { ...s.shape, x: 200 - s.shape.x - s.shape.w },
  }))
  .concat([
    { key: "upper_back", shape: { t: "rect", x: 73, y: 72, w: 54, h: 52, r: 14 } },
    { key: "lower_back", shape: { t: "rect", x: 75, y: 128, w: 50, h: 40, r: 12 } },
  ]);

const LABEL = new Map(BODY_REGIONS.map((r) => [r.key, r.label]));

export default function BodyRegionPicker({
  value,
  onChange,
  disabled,
}: {
  value: RegionKey[];
  onChange: (next: RegionKey[]) => void;
  disabled?: boolean;
}) {
  const [side, setSide] = useState<"front" | "back">("front");
  const shapes = side === "front" ? FRONT : BACK;
  const toggle = (k: RegionKey) =>
    onChange(value.includes(k) ? value.filter((v) => v !== k) : [...value, k]);

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-medium tracking-[-0.01em] text-ink">Where does it hurt?</h2>
          <p className="mt-1 text-[12.5px] text-ink-dim">
            Optional. Tap the injured areas — responders see only what you mark. You can skip this.
          </p>
        </div>
        <div className="flex shrink-0 rounded-full bg-bg-panel p-1 text-[12px] font-medium">
          {(["front", "back"] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setSide(s)}
              aria-pressed={side === s}
              className={
                "rounded-full px-3 py-1 capitalize transition-colors " +
                (side === s ? "bg-white text-ink shadow-card" : "text-ink-dim hover:text-ink")
              }
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 flex justify-center">
        <svg viewBox="0 0 200 385" className="h-[300px] w-auto" role="group" aria-label={`Body map, ${side} view`}>
          {shapes.map(({ key, shape }) => {
            const on = value.includes(key);
            const common = {
              fill: on ? "#e8382c" : "#e2f3f6",
              stroke: on ? "#b92a20" : "#9fcfd8",
              strokeWidth: 1.5,
              className: disabled ? "" : "cursor-pointer transition-colors hover:fill-[#f7cdc9]",
              onClick: disabled ? undefined : () => toggle(key),
            };
            return shape.t === "ellipse" ? (
              <ellipse key={key} cx={shape.cx} cy={shape.cy} rx={shape.rx} ry={shape.ry} {...common}>
                <title>{LABEL.get(key)}</title>
              </ellipse>
            ) : (
              <rect key={key} x={shape.x} y={shape.y} width={shape.w} height={shape.h} rx={shape.r ?? 0} {...common}>
                <title>{LABEL.get(key)}</title>
              </rect>
            );
          })}
        </svg>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Selected body regions">
        {BODY_REGIONS.map((r) => {
          const on = value.includes(r.key);
          return (
            <button
              key={r.key}
              type="button"
              disabled={disabled}
              aria-pressed={on}
              onClick={() => toggle(r.key)}
              className={
                "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors disabled:opacity-60 " +
                (on ? "bg-red text-white" : "bg-bg-panel text-ink-dim hover:text-ink")
              }
            >
              {r.label}
            </button>
          );
        })}
      </div>
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange([])}
          disabled={disabled}
          className="mt-3 text-[12px] font-medium text-ink-dim hover:text-ink"
        >
          Clear selection
        </button>
      )}
    </Card>
  );
}
