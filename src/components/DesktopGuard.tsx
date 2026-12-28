import { useEffect, useState } from 'react';
import { Monitor, ShieldAlert } from 'lucide-react';

export function DesktopGuard() {
  const [tooSmall, setTooSmall] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );

  useEffect(() => {
    const check = () => setTooSmall(window.innerWidth < 1024);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  if (!tooSmall) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-canvas/98 p-6 text-center backdrop-blur-xl">
      <div className="hud-panel-glow hud-bracket max-w-md space-y-5 p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30">
          <Monitor className="h-7 w-7" />
        </div>
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300 ring-1 ring-amber-400/30">
            <ShieldAlert className="h-3.5 w-3.5" />
            [ THÔNG BÁO TỪ HỆ THỐNG ]
          </div>
          <h1 className="font-display text-xl font-bold text-white">
            Khuyến nghị mở trên Máy tính / Laptop
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            <strong className="text-cyan-300">NEXUS AWAKENING</strong> được thiết kế độc quyền cho màn hình rộng (từ{' '}
            <span className="font-mono text-white">1280px+</span>) kèm phím tắt bàn phím để giữ độ tập trung sâu và hiển thị trọn vẹn Bản Đồ Kiến Thức &amp; Đấu Trường 3D.
          </p>
        </div>
        <div className="rounded-lg border border-slate-800 bg-slate-950/70 px-4 py-2.5 font-mono text-xs text-slate-400">
          Độ rộng hiện tại: <span className="text-amber-300">{window.innerWidth}px</span> · Tối thiểu: <span className="text-cyan-300">1024px</span>
        </div>
      </div>
    </div>
  );
}
