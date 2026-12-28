import { useEffect, useRef, useState } from 'react';
import { Rotate3d, Sparkles } from 'lucide-react';
import { renderHeroPreviewFrame } from './arenaEngine3D';

interface Hero3DShowcaseProps {
  weaponName: string;
  weaponGlowColor: string;
  secondaryWeaponGlowColor?: string | null;
  honorGlowLabel?: string | null;
  goldenAuraActive: boolean;
}

export function Hero3DShowcase({
  weaponName,
  weaponGlowColor,
  secondaryWeaponGlowColor = null,
  honorGlowLabel = null,
  goldenAuraActive,
}: Hero3DShowcaseProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const yawRef = useRef(0.35);
  const dragRef = useRef<{ x: number; yaw: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 240;
    const h = 230;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;
    const start = performance.now();

    const frame = (ts: number) => {
      const t = (ts - start) / 1000;
      if (!dragRef.current) {
        yawRef.current += 0.008;
      }
      renderHeroPreviewFrame(
        ctx,
        w,
        h,
        yawRef.current,
        t,
        weaponGlowColor,
        goldenAuraActive,
        secondaryWeaponGlowColor
      );
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      canvas.width = 0;
      canvas.height = 0;
    };
  }, [weaponGlowColor, goldenAuraActive, secondaryWeaponGlowColor]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-[#070B14] shadow-xl">
      <div
        className={`relative h-[230px] w-[240px] select-none ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onPointerDown={(e) => {
          dragRef.current = { x: e.clientX, yaw: yawRef.current };
          setDragging(true);
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!dragRef.current) return;
          yawRef.current = dragRef.current.yaw + (e.clientX - dragRef.current.x) * 0.015;
        }}
        onPointerUp={() => {
          dragRef.current = null;
          setDragging(false);
        }}
      >
        <canvas id="hero-3d-showcase-canvas" ref={canvasRef} className="block h-full w-full" />
      </div>

      <div className="pointer-events-none absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-md bg-slate-950/80 px-2 py-0.5 font-mono text-[9px] text-slate-300 ring-1 ring-slate-800">
        <Rotate3d className="h-3 w-3 text-cyan-300" />
        Kéo xoay 3D
      </div>

      <div className="border-t border-slate-800/80 bg-slate-950/90 px-3 py-2 text-[10px]">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate font-semibold text-white">{weaponName}</span>
          <div className="flex items-center gap-1">
            {secondaryWeaponGlowColor && (
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/40"
                style={{ backgroundColor: secondaryWeaponGlowColor }}
                title="Ánh sáng phụ vũ khí Hiện Thực"
              />
            )}
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/40"
              style={{ backgroundColor: weaponGlowColor }}
            />
          </div>
        </div>
        {goldenAuraActive && (
          <div className="mt-0.5 flex items-center gap-1 font-mono text-[9px] font-bold text-amber-300">
            <Sparkles className="h-2.5 w-2.5" /> Golden Aura +15% (Ưu tiên)
          </div>
        )}
        {secondaryWeaponGlowColor && honorGlowLabel && (
          <div
            className="mt-0.5 flex items-center gap-1 truncate font-mono text-[9px] font-semibold"
            style={{ color: secondaryWeaponGlowColor }}
          >
            <Sparkles className="h-2.5 w-2.5 shrink-0" /> {honorGlowLabel}
          </div>
        )}
      </div>
    </div>
  );
}
