import { lazy, Suspense } from "react";
import type { AnatomyViewerProps } from "./AnatomyViewer";

// Three.js is heavy; keep it out of the main bundle and fetch it only when a 3D view is shown.
const Viewer = lazy(() => import("./AnatomyViewer"));

export default function AnatomyViewerLazy(props: AnatomyViewerProps) {
  return (
    <Suspense
      fallback={
        <div className={"flex items-center justify-center text-[12.5px] text-slate-400 " + (props.className ?? "")}>
          Loading 3D viewer…
        </div>
      }
    >
      <Viewer {...props} />
    </Suspense>
  );
}
