import { PhoneCall } from "lucide-react";

/** Always-available call to the national emergency number. Never waits on any other step. */
export default function EmergencyCall({ compact = false }: { compact?: boolean }) {
  return (
    <a
      href="tel:112"
      aria-label="Call emergency helpline 112"
      className={
        "inline-flex shrink-0 items-center gap-2 rounded-2xl bg-red font-semibold text-white shadow-[0_8px_18px_-8px_rgba(232,56,44,0.8)] transition-colors hover:bg-red/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red " +
        (compact ? "h-11 px-3.5 text-[13.5px]" : "px-5 py-3 text-[14px]")
      }
    >
      <PhoneCall size={compact ? 16 : 18} aria-hidden />
      <span>
        Call <span className="font-mono">112</span>
      </span>
    </a>
  );
}
