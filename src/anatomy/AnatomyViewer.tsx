import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { Minus, Plus, RotateCcw, RefreshCw } from "lucide-react";
import { BODY_REGIONS, regionLabel, type RegionKey } from "./regions";

/**
 * Interactive 3D anatomy viewer (Three.js).
 *
 * Model: BodyParts3D 4.0 (CC BY 4.0) — see public/models/ATTRIBUTION.md.
 * It only ever highlights the regions it is given (reporter-submitted body
 * regions). It never draws organ-level injuries or diagnoses.
 */

const MODEL_URL = "/models/lifelens-body.glb";

type Layer = "skin" | "organs" | "brain" | "heart" | "lungs" | "skeleton";
const LAYER_STYLE: Record<Layer, { color: string; base: number; rim: number; power: number; max: number; order: number }> = {
  skin: { color: "#6b9bc0", base: 0.0, rim: 0.3, power: 2.2, max: 0.3, order: 0 },
  organs: { color: "#2a8aa6", base: 0.12, rim: 0.42, power: 1.7, max: 0.6, order: 1 },
  brain: { color: "#5a73b8", base: 0.1, rim: 0.5, power: 1.7, max: 0.55, order: 1 },
  heart: { color: "#d0453f", base: 0.32, rim: 0.45, power: 1.5, max: 0.8, order: 2 },
  lungs: { color: "#2f86c8", base: 0.5, rim: 0.4, power: 1.4, max: 0.9, order: 3 },
  skeleton: { color: "#1d5688", base: 0.12, rim: 0.85, power: 1.5, max: 0.9, order: 4 },
};

function makeMaterial(layer: Layer) {
  const s = LAYER_STYLE[layer];
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(s.color) },
      uBase: { value: s.base },
      uRim: { value: s.rim },
      uPower: { value: s.power },
      uMax: { value: s.max },
    },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uBase; uniform float uRim; uniform float uPower; uniform float uMax;
      varying vec3 vN; varying vec3 vV;
      void main() {
        float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPower);
        float a = clamp(uBase + f * uRim, 0.0, uMax);
        gl_FragColor = vec4(uColor * (0.8 + 0.4 * f), a);
      }`,
  });
}

// The GLB is large; load it once per page and share the geometry between viewers.
let modelPromise: Promise<THREE.Group> | null = null;
function loadModel(onProgress?: (p: number) => void): Promise<THREE.Group> {
  if (!modelPromise) {
    modelPromise = new Promise((resolve, reject) => {
      new GLTFLoader().load(
        MODEL_URL,
        (gltf) => resolve(gltf.scene),
        (e) => e.total && onProgress?.(e.loaded / e.total),
        (err) => {
          modelPromise = null;
          reject(err);
        },
      );
    });
  }
  return modelPromise;
}

function webglAvailable(): boolean {
  try {
    const c = document.createElement("canvas");
    return Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export type AnatomyViewerProps = {
  /** Regions to highlight — only what was actually reported. */
  regions?: RegionKey[];
  /** "full" frames the whole body; "torso" crops to the chest like a feature card. */
  focus?: "full" | "torso";
  className?: string;
  /** Show the Front/Back, zoom and reset controls. */
  controls?: boolean;
  /** Spin slowly until the user interacts. */
  autoRotate?: boolean;
};

type Marker = { key: RegionKey; group: THREE.Group; ring: THREE.Mesh; el: HTMLDivElement | null; side: 1 | -1 };

export default function AnatomyViewer({
  regions = [],
  focus = "full",
  className = "",
  controls = true,
  autoRotate = false,
}: AnatomyViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const api = useRef<{ view: (side: "front" | "back") => void; zoom: (f: number) => void; reset: () => void } | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error" | "nowebgl">(() =>
    typeof document !== "undefined" && !webglAvailable() ? "nowebgl" : "loading",
  );
  const [progress, setProgress] = useState(0);
  const [side, setSide] = useState<"front" | "back">("front");
  const regionsKey = regions.join(",");
  const regionsRef = useRef(regions);
  useEffect(() => {
    regionsRef.current = regions;
  }, [regions]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || status === "nowebgl") return;
    let disposed = false;
    let raf = 0;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStatus("nowebgl");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%;touch-action:pan-y;outline:none";

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 30);
    const target = new THREE.Vector3(0, focus === "torso" ? 1.18 : 0.88, 0);
    const baseDistance = focus === "torso" ? 2.1 : 3.2;
    camera.position.set(0, target.y + 0.05, baseDistance);
    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.target.copy(target);
    orbit.enablePan = false;
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.08;
    orbit.minDistance = baseDistance * 0.45;
    orbit.maxDistance = baseDistance * 1.35;
    orbit.minPolarAngle = 0.95;
    orbit.maxPolarAngle = 2.05;
    orbit.autoRotate = autoRotate;
    orbit.autoRotateSpeed = 1.1;
    orbit.addEventListener("start", () => (orbit.autoRotate = false));
    orbit.update();

    const bodyGroup = new THREE.Group();
    scene.add(bodyGroup);
    const materials: THREE.ShaderMaterial[] = [];
    const markers: Marker[] = [];
    const markerGeo = new THREE.SphereGeometry(0.016, 20, 14);
    const ringGeo = new THREE.RingGeometry(0.026, 0.032, 40);
    const markerMat = new THREE.MeshBasicMaterial({ color: 0xe11d48, depthTest: false, transparent: true });
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xe11d48, depthTest: false, transparent: true, side: THREE.DoubleSide });

    function resize() {
      const w = mount!.clientWidth || 1;
      const h = mount!.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // keep the whole figure in frame on narrow containers
      camera.fov = camera.aspect < 0.7 ? 28 / Math.max(camera.aspect / 0.7, 0.55) : 28;
      camera.updateProjectionMatrix();
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // ---- camera moves (Front / Back / zoom / reset) ----
    let tween: { from: number; to: number; t: number } | null = null;
    const spherical = new THREE.Spherical();
    api.current = {
      view: (s) => {
        orbit.autoRotate = false;
        const off = camera.position.clone().sub(orbit.target);
        spherical.setFromVector3(off);
        // shortest way round to the requested azimuth (0 = front, PI = back)
        const goal = s === "front" ? 0 : Math.PI;
        let from = spherical.theta;
        let delta = goal - from;
        delta = Math.atan2(Math.sin(delta), Math.cos(delta));
        tween = { from, to: from + delta, t: 0 };
        setSide(s);
      },
      zoom: (f) => {
        const off = camera.position.clone().sub(orbit.target);
        const d = THREE.MathUtils.clamp(off.length() * f, orbit.minDistance, orbit.maxDistance);
        camera.position.copy(orbit.target).add(off.setLength(d));
      },
      reset: () => {
        orbit.autoRotate = false;
        camera.position.set(0, target.y + 0.05, baseDistance);
        orbit.target.copy(target);
        orbit.update();
        setSide("front");
      },
    };

    // ---- load the model ----
    loadModel((p) => !disposed && setProgress(p))
      .then((model) => {
        if (disposed) return;
        let skin: THREE.Mesh | null = null;
        model.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          const layer = mesh.name as Layer;
          if (!(layer in LAYER_STYLE)) return;
          const mat = makeMaterial(layer);
          materials.push(mat);
          const m = new THREE.Mesh(mesh.geometry, mat);
          m.name = layer;
          m.renderOrder = LAYER_STYLE[layer].order;
          m.frustumCulled = false;
          if (layer === "skin") skin = m;
          bodyGroup.add(m);
        });
        bodyGroup.updateMatrixWorld(true);

        // markers: snap each region anchor onto the real skin surface
        const ray = new THREE.Raycaster();
        const wanted = new Set(regionsRef.current);
        for (const r of BODY_REGIONS) {
          if (!wanted.has(r.key)) continue;
          const dir = r.side === "front" ? 1 : -1;
          ray.set(new THREE.Vector3(r.anchor[0], r.anchor[1], 2 * dir), new THREE.Vector3(0, 0, -dir));
          const hit = skin ? ray.intersectObject(skin, false)[0] : undefined;
          const p = hit ? hit.point.clone() : new THREE.Vector3(r.anchor[0], r.anchor[1], 0.12 * dir);
          p.z += 0.01 * dir;
          const g = new THREE.Group();
          g.position.copy(p);
          const dot = new THREE.Mesh(markerGeo, markerMat);
          dot.renderOrder = 10;
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.renderOrder = 10;
          g.add(dot, ring);
          bodyGroup.add(g);
          const el = labelsRef.current?.querySelector<HTMLDivElement>(`[data-region="${r.key}"]`) ?? null;
          markers.push({ key: r.key, group: g, ring, el, side: dir as 1 | -1 });
        }
        setStatus("ready");
      })
      .catch(() => !disposed && setStatus("error"));

    // ---- render loop (paused while off-screen / tab hidden) ----
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(mount);
    let last = performance.now();
    let elapsed = 0;
    const v = new THREE.Vector3();
    function frame() {
      raf = requestAnimationFrame(frame);
      if (!visible || document.hidden) return;
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      elapsed += dt;
      const t = elapsed;
      if (tween) {
        tween.t = Math.min(1, tween.t + dt / 0.7);
        const e = 1 - Math.pow(1 - tween.t, 3);
        const off = camera.position.clone().sub(orbit.target);
        spherical.setFromVector3(off);
        spherical.theta = tween.from + (tween.to - tween.from) * e;
        camera.position.copy(orbit.target).add(new THREE.Vector3().setFromSpherical(spherical));
        if (tween.t >= 1) tween = null;
      }
      orbit.update();
      const camDir = camera.position.clone().sub(orbit.target).normalize();
      for (const m of markers) {
        const s = 1 + 0.35 * Math.sin(t * 3 + m.group.id);
        m.ring.scale.setScalar(s);
        m.ring.quaternion.copy(camera.quaternion);
        // fade markers on the far side of the body
        const facing = camDir.z * m.side;
        const op = THREE.MathUtils.clamp(0.25 + facing * 1.2, 0.18, 1);
        markerMat.opacity = 1;
        m.ring.visible = facing > -0.2;
        if (m.el) {
          v.copy(m.group.position).project(camera);
          const w = renderer.domElement.clientWidth;
          const h = renderer.domElement.clientHeight;
          m.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * w + 14}px, ${(-v.y * 0.5 + 0.5) * h - 12}px)`;
          m.el.style.opacity = String(op);
        }
      }
      renderer.render(scene, camera);
    }
    frame();

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      orbit.dispose();
      materials.forEach((m) => m.dispose());
      markerGeo.dispose();
      ringGeo.dispose();
      markerMat.dispose();
      ringMat.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      api.current = null;
    };
    // `regions` is read through a ref so the heavy scene is only rebuilt when the set changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus, autoRotate, regionsKey, status === "nowebgl"]);

  const call = useCallback(<K extends keyof NonNullable<typeof api.current>>(k: K, ...a: Parameters<NonNullable<typeof api.current>[K]>) => {
    // @ts-expect-error — dynamic dispatch onto the imperative API
    api.current?.[k](...a);
  }, []);

  const pill = "rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-colors duration-150";

  return (
    <div className={"relative overflow-hidden select-none " + className}>
      <div ref={mountRef} className="absolute inset-0" role="img" aria-label="Interactive 3D anatomical body model. Drag to rotate." />

      {/* region labels, positioned from the render loop */}
      <div ref={labelsRef} className="pointer-events-none absolute inset-0 overflow-hidden">
        {regions.map((r) => (
          <div
            key={r}
            data-region={r}
            className="absolute left-0 top-0 whitespace-nowrap rounded-full bg-white/95 px-2.5 py-1 text-[11.5px] font-semibold text-rose-700 shadow-[0_4px_14px_rgba(15,23,42,0.12)] ring-1 ring-rose-100"
            style={{ opacity: 0 }}
          >
            {regionLabel(r)}
          </div>
        ))}
      </div>

      {status === "loading" && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-400">
          <RefreshCw size={18} className="animate-spin" aria-hidden />
          <span className="text-[12.5px]">Loading 3D model{progress > 0 ? ` · ${Math.round(progress * 100)}%` : "…"}</span>
        </div>
      )}
      {(status === "error" || status === "nowebgl") && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
          <div>
            <p className="text-[14px] font-medium text-slate-700">
              {status === "nowebgl" ? "3D view isn't supported on this device" : "The 3D model could not be loaded"}
            </p>
            <p className="mt-1 text-[12.5px] text-slate-400">
              {regions.length > 0
                ? `Reported regions: ${regions.map(regionLabel).join(", ")}`
                : "No injury regions were reported for this incident."}
            </p>
          </div>
        </div>
      )}

      {controls && status === "ready" && (
        <>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/80 bg-white/85 p-1 shadow-[0_8px_24px_rgba(15,23,42,0.10)] backdrop-blur">
            <button
              onClick={() => call("view", "front")}
              aria-pressed={side === "front"}
              className={pill + (side === "front" ? " bg-slate-900 text-white" : " text-slate-600 hover:text-slate-900")}
            >
              Front
            </button>
            <button
              onClick={() => call("view", "back")}
              aria-pressed={side === "back"}
              className={pill + (side === "back" ? " bg-slate-900 text-white" : " text-slate-600 hover:text-slate-900")}
            >
              Back
            </button>
          </div>
          <div className="absolute right-3 top-3 flex flex-col gap-1.5">
            {[
              { label: "Zoom in", icon: Plus, run: () => call("zoom", 0.8) },
              { label: "Zoom out", icon: Minus, run: () => call("zoom", 1.25) },
              { label: "Reset view", icon: RotateCcw, run: () => call("reset") },
            ].map(({ label, icon: Icon, run }) => (
              <button
                key={label}
                onClick={run}
                aria-label={label}
                title={label}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/80 bg-white/85 text-slate-600 shadow-[0_6px_18px_rgba(15,23,42,0.08)] backdrop-blur hover:text-slate-900"
              >
                <Icon size={15} aria-hidden />
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
