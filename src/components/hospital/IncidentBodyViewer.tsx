import AnatomyViewerLazy from "../../anatomy/AnatomyViewerLazy";
import { isRegionKey, regionLabel, type RegionKey } from "../../anatomy/regions";
import { Card } from "../portal/ui";

/** Large 3D viewer for one incident. Highlights only the regions the reporter marked. */
export default function IncidentBodyViewer({ regions }: { regions: string[] }) {
  const keys = regions.filter(isRegionKey) as RegionKey[];
  return (
    <Card className="flex h-full min-h-[620px] flex-col overflow-hidden p-0">
      <div className="flex items-start justify-between gap-3 px-6 pt-6">
        <div>
          <h2 className="text-[19px] font-medium tracking-[-0.01em] text-ink">Reported injury locations</h2>
          <p className="mt-1 text-[12.5px] text-ink-dim">
            {keys.length > 0
              ? "Marked by the reporter. Drag to rotate, use Front / Back to switch sides."
              : "The reporter did not mark any body regions. Drag to rotate."}
          </p>
        </div>
        <span className="shrink-0 whitespace-nowrap rounded-full bg-cyan px-3.5 py-1.5 text-[12px] font-medium text-white shadow-[0_6px_14px_-6px_rgba(15,143,163,0.8)]">
          3D View
        </span>
      </div>

      <div className="portal-platform relative mt-2 min-h-[440px] flex-1">
        <div className="absolute inset-0"><AnatomyViewerLazy regions={keys} focus="full" className="h-full w-full" /></div>
      </div>

      <div className="px-6 pb-5 pt-2">
        {keys.length > 0 && (
          <ul className="mb-3 flex flex-wrap gap-2" aria-label="Reported regions">
            {keys.map((k) => (
              <li key={k} className="flex items-center gap-1.5 rounded-full bg-red-tint px-3 py-1 text-[12px] font-medium text-red">
                <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden />
                {regionLabel(k)}
              </li>
            ))}
          </ul>
        )}
        <p className="text-[11px] leading-snug text-ink-faint">
          Locations come only from what the reporter marked — not an assessment or diagnosis. Anatomy model:{" "}
          <a
            href="https://lifesciencedb.jp/bp3d/"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-ink-faint/40 hover:text-ink-dim"
          >
            BodyParts3D
          </a>
          , © The Database Center for Life Science, CC BY 4.0.
        </p>
      </div>
    </Card>
  );
}
