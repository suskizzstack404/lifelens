import { Image as ImageIcon, Sparkles, type LucideIcon } from "lucide-react";
import { Card, CardHeader } from "../portal/ui";

function Placeholder({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-2xl bg-bg-panel/70 px-4 py-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-ink-faint shadow-card">
        <Icon size={16} aria-hidden />
      </span>
      <div>
        <p className="text-[13.5px] font-medium text-ink">{title}</p>
        <p className="mt-0.5 text-[12.5px] text-ink-dim">{children}</p>
      </div>
    </div>
  );
}

const chip = "rounded-full bg-bg-panel px-2.5 py-1 text-[10.5px] font-semibold text-ink-dim";

/** Honest placeholder: the Gemini injury assessment is not built yet. */
export function AiAssessmentNotice() {
  return (
    <Card className="p-6">
      <CardHeader
        icon={Sparkles}
        tone="slate"
        title="Preliminary AI injury assessment"
        action={<span className={chip}>Not available</span>}
      />
      <Placeholder icon={Sparkles} title="No AI assessment for this incident">
        AI injury assessment has not been enabled in LifeLens yet, so nothing has been analysed. When it is, results will appear here labelled as preliminary assistance only — not a medical diagnosis. Clinical decisions remain with qualified medical staff.
      </Placeholder>
    </Card>
  );
}

/** Honest placeholder: image upload is not built yet. */
export function InjuryImagesNotice() {
  return (
    <Card className="p-6">
      <CardHeader
        icon={ImageIcon}
        tone="slate"
        title="Injury images"
        action={<span className={chip}>None uploaded</span>}
      />
      <Placeholder icon={ImageIcon} title="No images attached">
        Image upload is not available in LifeLens yet, so reporters cannot attach photos.
      </Placeholder>
    </Card>
  );
}

export function NoHospitalBanner() {
  return (
    <div className="mb-6 rounded-card bg-amber-tint px-5 py-4 ring-1 ring-amber/20">
      <p className="text-[13.5px] font-medium text-amber">Your account is not linked to a hospital yet</p>
      <p className="mt-0.5 text-[12.5px] text-ink-dim">
        You can sign in, but no incidents are shown and no actions are available until an administrator assigns you to a hospital.
      </p>
    </div>
  );
}
