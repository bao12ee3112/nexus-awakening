import { AnimatePresence, motion } from 'framer-motion';
import { Award, Flame, ShieldCheck, Sparkles, Timer, Zap } from 'lucide-react';
import { useSystemStore } from '../store/useSystemStore';

export function LimitBreakOverlay() {
  const open = useSystemStore((s) => s.limitBreakOverlayOpen);
  const setOpen = useSystemStore((s) => s.setLimitBreakOverlayOpen);

  const rewards = [
    { icon: <Zap className="h-4 w-4 text-amber-300" />, label: '+250 EXP Đột Phá Ngay Lập Tức' },
    { icon: <Flame className="h-4 w-4 text-amber-300" />, label: 'x2.0 EXP cho mọi hoạt động còn lại hôm nay' },
    { icon: <Timer className="h-4 w-4 text-cyan-300" />, label: '+5 phút Quỹ Hầm Ngục 3D (Trần 20 phút/ngày)' },
    { icon: <Sparkles className="h-4 w-4 text-amber-200" />, label: 'Golden Aura: +15% toàn bộ chỉ số 3D trong 24h' },
    { icon: <Award className="h-4 w-4 text-emerald-300" />, label: '+1 Điểm Tiến Hóa Kỹ Năng Học Thuật' },
    { icon: <ShieldCheck className="h-4 w-4 text-amber-300" />, label: 'Tô Vàng Kim ô ngày hôm nay trên Heatmap' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/82 p-4 backdrop-blur-md"
          onClick={() => setOpen(false)}
        >
          <motion.div
            id="limit-break-overlay"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 12 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl border-2 border-amber-400/80 bg-gradient-to-br from-amber-950/90 via-slate-950/95 to-rose-950/75 p-7 text-center shadow-[0_0_60px_-10px_rgba(245,158,11,0.55)]"
          >
            <div className="mx-auto mb-3 inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-amber-500/20 px-4 py-1 font-mono text-xs font-bold uppercase tracking-widest text-amber-200">
              <Flame className="h-4 w-4 text-amber-300" />
              [ LIMIT BREAK — ĐỘT PHÁ GIỚI HẠN ]
            </div>

            <h2 className="font-display text-3xl font-bold tracking-tight text-white">
              Vượt 160% Chỉ Tiêu Ngày!
            </h2>
            <p className="mt-2 text-sm text-amber-100/90">
              Hào quang Vàng Kim đã kích hoạt — sức mạnh chiến đấu 3D của bạn được khuếch đại trong 24 giờ tới.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
              {rewards.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2.5 rounded-xl border border-amber-400/30 bg-slate-950/70 px-3.5 py-2.5 text-xs font-medium text-slate-100"
                >
                  {item.icon}
                  <span>{item.label}</span>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setOpen(false)}
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-amber-400 px-7 py-2.5 text-sm font-bold text-slate-950 shadow-hud-gold transition-colors hover:bg-amber-300"
            >
              Tiếp nhận Hào Quang Đột Phá
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
