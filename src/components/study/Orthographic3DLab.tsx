import { useEffect, useMemo, useRef, useState } from 'react';
import { Box, CheckCircle2, Eye, Layers, RotateCcw, Scissors } from 'lucide-react';
import { useHeroStore } from '../../store/useHeroStore';
import {
  buildSolidMesh,
  clipEdge,
  clipPolygon,
  getClipPlaneQuad,
  projectPoint,
  shadeFace,
  type ClipAxis,
  type SolidId,
  type Vec3,
} from './cadEngine3D';

type CameraPreset = 'orbit' | 'isometric' | 'front' | 'top' | 'side';

const SOLID_LIST: Array<{ id: SolidId; name: string; desc: string }> = [
  {
    id: 'l_bracket',
    name: '1. Gối đỡ chữ L & gân tăng cứng',
    desc: 'Khối đế chữ nhật có 2 lỗ bu-lông, vách đứng có lỗ xuyên ngang và gân tam giác ở giữa.',
  },
  {
    id: 'stepped_slot',
    name: '2. Khối bậc rãnh chữ U',
    desc: 'Khối đế bậc thang với rãnh chữ U chạy dọc và 2 lỗ xuyên trụ ở hai bên đế.',
  },
  {
    id: 'hollow_flange',
    name: '3. Mặt bích trụ rỗng & rãnh then',
    desc: 'Trụ đồng tâm rỗng có vành đế, lỗ xuyên tâm, 4 lỗ bu-lông và rãnh then định vị.',
  },
  {
    id: 'u_mount',
    name: '4. Giá chữ U hai tai khoan lỗ',
    desc: 'Hai vách song song đối xứng với lỗ đồng trục và rãnh thoát phoi ở đáy.',
  },
];

const PRESET_ANGLES: Record<CameraPreset, { yaw: number; pitch: number; zoom: number }> = {
  orbit: { yaw: -Math.PI / 4, pitch: 0.56, zoom: 96 },
  isometric: { yaw: -Math.PI / 4, pitch: Math.atan(1 / Math.SQRT2), zoom: 96 },
  front: { yaw: 0, pitch: 0, zoom: 112 },
  top: { yaw: 0, pitch: Math.PI / 2 - 0.0001, zoom: 108 },
  side: { yaw: Math.PI / 2, pitch: 0, zoom: 112 },
};

export function Orthographic3DLab() {
  const claimOrtho3dLabReward = useHeroStore((s) => s.claimOrtho3dLabReward);
  const orthoClaimedToday = useHeroStore((s) => s.profile.todayOrtho3dClaimed);

  const [solidId, setSolidId] = useState<SolidId>('l_bracket');
  const [preset, setPreset] = useState<CameraPreset>('isometric');
  const [camera, setCamera] = useState(PRESET_ANGLES.isometric);
  const [xray, setXray] = useState(false);
  const [clipAxis, setClipAxis] = useState<ClipAxis>('none');
  const [clipOffset, setClipOffset] = useState(0);
  const [clipFlip, setClipFlip] = useState(false);

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const dragRef = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const [canvasSize, setCanvasSize] = useState({ w: 960, h: 480 });

  const mesh = useMemo(() => buildSolidMesh(solidId), [solidId]);
  const activeSolid = SOLID_LIST.find((s) => s.id === solidId)!;

  useEffect(() => {
    setCamera(PRESET_ANGLES[preset]);
  }, [preset]);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const sync = () => setCanvasSize({ w: el.clientWidth || 960, h: el.clientHeight || 480 });
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Render HiDPI 3D Orthographic scene
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvasSize.w * dpr);
    canvas.height = Math.round(canvasSize.h * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const { w, h } = canvasSize;
    const cx = w / 2;
    const cy = h / 2 + 12;

    // Background
    ctx.fillStyle = '#070B14';
    ctx.fillRect(0, 0, w, h);

    // Subtle radial backdrop glow
    const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, Math.max(w, h) * 0.55);
    grad.addColorStop(0, 'rgba(0, 240, 255, 0.06)');
    grad.addColorStop(1, 'rgba(7, 11, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    const proj = (p: Vec3) => projectPoint(p, camera.yaw, camera.pitch, camera.zoom, cx, cy);

    // Floor reference grid
    ctx.lineWidth = 1;
    for (let i = -3; i <= 3; i += 1) {
      const a = proj([i, -1.06, -3]);
      const b = proj([i, -1.06, 3]);
      const c = proj([-3, -1.06, i]);
      const d = proj([3, -1.06, i]);
      ctx.strokeStyle = i === 0 ? 'rgba(51, 65, 85, 0.9)' : 'rgba(30, 41, 59, 0.7)';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.stroke();
    }

    // Coordinate Axes (X red, Y green, Z blue)
    const origin = proj([0, -1.05, 0]);
    const axes: Array<{ end: Vec3; color: string; label: string }> = [
      { end: [2.7, -1.05, 0], color: '#EF4444', label: 'X' },
      { end: [0, 1.85, 0], color: '#10B981', label: 'Y' },
      { end: [0, -1.05, 2.7], color: '#38BDF8', label: 'Z' },
    ];
    for (const ax of axes) {
      const pe = proj(ax.end);
      ctx.strokeStyle = ax.color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(origin.x, origin.y);
      ctx.lineTo(pe.x, pe.y);
      ctx.stroke();
      ctx.fillStyle = ax.color;
      ctx.font = 'bold 11px "JetBrains Mono", monospace';
      ctx.fillText(ax.label, pe.x + 5, pe.y + 4);
    }

    // Clip & Painter-sort faces
    const cutSegments: Array<[Vec3, Vec3]> = [];
    const renderFaces = mesh.faces
      .map((f) => {
        const { clipped, cutPoints } = clipPolygon(f.verts, clipAxis, clipOffset, clipFlip);
        if (clipped.length < 3) return null;
        if (cutPoints.length >= 2) {
          cutSegments.push([cutPoints[0], cutPoints[1]]);
        }
        const pts = clipped.map(proj);
        const avgZ = pts.reduce((acc, p) => acc + p.z, 0) / pts.length;
        return {
          pts,
          avgZ,
          fill: f.isInnerHole ? 'rgba(0, 240, 255, 0.32)' : shadeFace(clipped, f.baseColor),
          isInnerHole: Boolean(f.isInnerHole),
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => a.avgZ - b.avgZ);

    // Draw Faces
    for (const face of renderFaces) {
      ctx.beginPath();
      ctx.moveTo(face.pts[0].x, face.pts[0].y);
      for (let i = 1; i < face.pts.length; i += 1) {
        ctx.lineTo(face.pts[i].x, face.pts[i].y);
      }
      ctx.closePath();

      if (xray) {
        ctx.fillStyle = face.isInnerHole
          ? 'rgba(0, 240, 255, 0.20)'
          : 'rgba(203, 213, 225, 0.14)';
        ctx.fill();
      } else {
        ctx.fillStyle = face.fill;
        ctx.fill();
      }
    }

    // Draw Edges (solid or dashed hidden lines in X-Ray mode)
    for (const edge of mesh.edges) {
      const clipped = clipEdge(edge.a, edge.b, clipAxis, clipOffset, clipFlip);
      if (!clipped) continue;
      const p1 = proj(clipped[0]);
      const p2 = proj(clipped[1]);

      if (xray) {
        ctx.setLineDash(edge.isInnerHole ? [5, 4] : [3, 3]);
        ctx.strokeStyle = edge.isInnerHole ? '#00F0FF' : '#F59E0B';
        ctx.lineWidth = edge.isInnerHole ? 1.55 : 1.2;
      } else {
        ctx.setLineDash([]);
        ctx.strokeStyle = edge.isInnerHole ? 'rgba(0, 240, 255, 0.72)' : '#0F172A';
        ctx.lineWidth = edge.isInnerHole ? 1.2 : 1.15;
      }

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // Draw Clipping Plane indicator + glowing section-cut cross-section
    if (clipAxis !== 'none') {
      const quad = getClipPlaneQuad(clipAxis, clipOffset).map(proj);
      ctx.beginPath();
      ctx.moveTo(quad[0].x, quad[0].y);
      for (let i = 1; i < quad.length; i += 1) ctx.lineTo(quad[i].x, quad[i].y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(0, 240, 255, 0.09)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.75)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Section cut contour lines
      ctx.strokeStyle = '#00F0FF';
      ctx.lineWidth = 2.6;
      for (const [sa, sb] of cutSegments) {
        const pa = proj(sa);
        const pb = proj(sb);
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }
    }
  }, [mesh, camera, xray, clipAxis, clipOffset, clipFlip, canvasSize]);

  const camButtons: Array<{ id: CameraPreset; label: string }> = [
    { id: 'orbit', label: 'Orbit 3D' },
    { id: 'isometric', label: 'Isometric' },
    { id: 'front', label: 'Đứng' },
    { id: 'top', label: 'Bằng' },
    { id: 'side', label: 'Cạnh' },
  ];

  const canDragRotate = preset === 'orbit' || preset === 'isometric';

  return (
    <section className="hud-panel-glow hud-bracket overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40">
            <Box className="h-5 w-5" />
          </div>
          <div>
            <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300">
              Tính năng riêng · Vẽ Kỹ Thuật ISO-E
            </div>
            <h3 className="font-display text-base font-bold text-white">
              Phòng Soi Hình Chiếu 3D (Orthographic 3D Lab)
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {camButtons.map((btn) => (
            <button
              key={btn.id}
              id={`lab3d-cam-${btn.id}`}
              type="button"
              onClick={() => setPreset(btn.id)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                preset === btn.id
                  ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
              }`}
            >
              {btn.label}
            </button>
          ))}
          <button
            id="btn-claim-ortho-3d-sp"
            type="button"
            onClick={() => void claimOrtho3dLabReward('engineering-drawing')}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
              orthoClaimedToday
                ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                : 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200 hover:bg-cyan-500/30'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            {orthoClaimedToday ? 'Đã nhận +20 SP hôm nay' : 'Hoàn thành Soi 3D (+20 SP)'}
          </button>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="grid grid-cols-1 gap-4 border-b border-slate-800/80 bg-slate-950/60 px-5 py-3.5 lg:grid-cols-12 lg:items-center">
        <div className="flex flex-wrap items-center gap-2 lg:col-span-5">
          <Layers className="h-4 w-4 text-slate-400" />
          <select
            id="lab3d-solid-select"
            value={solidId}
            onChange={(e) => setSolidId(e.target.value as SolidId)}
            aria-label="Chọn khối cơ khí mẫu"
            className="hud-input max-w-sm py-1.5 text-xs"
          >
            {SOLID_LIST.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 lg:col-span-2">
          <button
            id="lab3d-toggle-xray"
            type="button"
            onClick={() => setXray((v) => !v)}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              xray
                ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-cyan-400/40'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            {xray ? 'X-Ray: BẬT' : 'X-Ray / Nét khuất'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:col-span-5">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-300">
            <Scissors className="h-3.5 w-3.5 text-cyan-300" />
            Mặt cắt:
          </span>
          {(['none', 'x', 'y', 'z'] as ClipAxis[]).map((axis) => (
            <button
              key={axis}
              id={`lab3d-clip-${axis}`}
              type="button"
              onClick={() => {
                setClipAxis(axis);
                if (axis === 'none') setClipOffset(0);
              }}
              className={`rounded px-2 py-1 font-mono text-[11px] font-bold uppercase transition-colors ${
                clipAxis === axis
                  ? 'bg-cyan-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {axis === 'none' ? 'Tắt' : axis}
            </button>
          ))}
          {clipAxis !== 'none' && (
            <>
              <input
                id="lab3d-clip-slider"
                type="range"
                min={-2.2}
                max={2.2}
                step={0.05}
                value={clipOffset}
                onChange={(e) => setClipOffset(Number(e.target.value))}
                className="h-1.5 min-w-[90px] flex-1 accent-cyan-400"
              />
              <button
                type="button"
                onClick={() => setClipFlip((v) => !v)}
                className="rounded border border-slate-700 bg-slate-900 p-1 text-slate-300 hover:text-white"
                title="Đảo phía cắt"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* HiDPI Orthographic 3D Canvas Viewport */}
      <div
        ref={wrapperRef}
        className={`relative h-[480px] w-full select-none bg-[#070B14] ${
          canDragRotate ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
        }`}
        onPointerDown={(e) => {
          if (!canDragRotate) return;
          dragRef.current = { x: e.clientX, y: e.clientY, yaw: camera.yaw, pitch: camera.pitch };
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          const dx = e.clientX - dragRef.current.x;
          const dy = e.clientY - dragRef.current.y;
          setCamera((c) => ({
            ...c,
            yaw: dragRef.current!.yaw + dx * 0.008,
            pitch: Math.max(-1.45, Math.min(1.45, dragRef.current!.pitch + dy * 0.008)),
          }));
        }}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onWheel={(e) => {
          e.preventDefault();
          const factor = e.deltaY < 0 ? 1.08 : 0.92;
          setCamera((c) => ({ ...c, zoom: Math.min(200, Math.max(55, c.zoom * factor)) }));
        }}
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        <div className="pointer-events-none absolute bottom-3 left-3 rounded-lg border border-slate-800/80 bg-slate-950/85 px-3 py-2 text-[11px] text-slate-300 backdrop-blur">
          <div className="font-semibold text-white">{activeSolid.name}</div>
          <div className="text-slate-400">{activeSolid.desc}</div>
        </div>
        <div className="pointer-events-none absolute right-3 top-3 rounded-lg border border-slate-800/80 bg-slate-950/85 px-2.5 py-1.5 font-mono text-[10px] text-slate-300 backdrop-blur">
          Góc nhìn: <span className="font-bold uppercase text-amber-300">{preset}</span>
          {clipAxis !== 'none' && (
            <span className="ml-2 text-cyan-300">
              Cắt {clipAxis.toUpperCase()} = {clipOffset.toFixed(2)}
            </span>
          )}
        </div>
      </div>
    </section>
  );
}
