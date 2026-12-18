import type { ReactNode } from "react";

export const inputCls =
  "w-full rounded-2xl bg-white px-4 py-3 text-[14px] text-ink ring-1 ring-line outline-none placeholder:text-ink-faint focus:ring-2 focus:ring-cyan/40";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12.5px] font-medium text-ink">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11.5px] text-ink-faint">{hint}</span>}
    </label>
  );
}

/** Text input that commits on blur (keeps typing fast; one database write per edit, not per keystroke). */
export function TextField({
  value,
  onCommit,
  ...rest
}: {
  value: string | null;
  onCommit: (v: string | null) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "defaultValue" | "onChange" | "onBlur">) {
  return (
    <input
      key={value ?? ""}
      defaultValue={value ?? ""}
      onBlur={(e) => {
        const v = e.target.value.trim();
        if (v !== (value ?? "")) onCommit(v === "" ? null : v);
      }}
      className={inputCls}
      {...rest}
    />
  );
}

export function TextArea({
  value,
  onCommit,
  ...rest
}: {
  value: string | null;
  onCommit: (v: string | null) => void;
} & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "defaultValue" | "onChange" | "onBlur">) {
  return (
    <textarea
      key={value ?? ""}
      defaultValue={value ?? ""}
      onBlur={(e) => {
        const v = e.target.value.trim();
        if (v !== (value ?? "")) onCommit(v === "" ? null : v);
      }}
      className={inputCls + " min-h-[110px] resize-y"}
      {...rest}
    />
  );
}

export function Choice<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T | null; label: string }[];
  value: T | null;
  onChange: (v: T | null) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.label}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(o.value)}
            className={
              "rounded-full px-4 py-2 text-[13px] font-medium transition-colors " +
              (on ? "bg-cyan text-white" : "bg-bg-panel text-ink-dim hover:text-ink")
            }
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
