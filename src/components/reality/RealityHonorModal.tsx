import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, Crown, Sparkles, Ticket, TrendingUp, X, Zap } from 'lucide-react';
import { useRealityStore } from '../../store/useRealityStore';

export function RealityHonorModal() {
  const event = useRealityStore((s) => s.activeHonorEvent);
  const dismiss = useRealityStore((s) => s.dismissHonorEvent);

  useEffect(() => {
    if (!event) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, dismiss]);

  const isSRank = event?.rank === 'S';
  const isAPlus = event?.rank === 'A+';

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          id="reality-honor-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060913]/82 p-4 backdrop-blur-md"
          onClick={dismiss}
        >
          <motion.div
            initial={{ scale: 0.9, y: 18, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.94, y: 10, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className={`hud-bracket relative w-full max-w-xl overflow-hidden rounded-2xl border bg-[#0C1324]/95 p-6 shadow-2xl ${
              isSRank
                ? 'border-amber-400/80 shadow-[0_0_55px_rgba(245,158,11,0.28)]'
                : isAPlus
                ? 'border-yellow-400/70 shadow-[0_0_45px_rgba(250,204,21,0.2)]'
                : 'border-cyan-400/70 shadow-[0_0_45px_rgba(0,240,255,0.22)]'
            }`}
          >
            {/* Subtle top beam */}
            <div
              className={`pointer-events-none absolute inset-x-0 top-0 h-1 ${
                isSRank
                  ? 'bg-gradient-to-r from-amber-400 via-fuchsia-400 to-amber-400'
                  : 'bg-gradient-to-r from-cyan-400 via-violet-400 to-amber-300'
              }`}
            />

            <button
              type="button"
              onClick={dismiss}
              aria-label="Đóng thông báo vinh danh"
              className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="space-y-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-amber-300">
                <Sparkles className="h-4 w-4" />
                [ GHI NHẬN CHIẾN TÍCH HIỆN THỰC! ]
              </div>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/75 p-4">
                <div>
                  <div className="font-mono text-[11px] uppercase text-cyan-300">
                    {event.semester} · {event.subjectCode} · {event.assessmentLabel}
                  </div>
                  <h2 className="mt-0.5 font-display text-xl font-bold text-white">
                    {event.subjectName}
                  </h2>
                  <div className="mt-1 font-mono text-xs text-slate-300">
                    Điểm hệ 10: <strong className="text-white">{event.score10.toFixed(1)}</strong> ·
                    Điểm chữ: <strong className="text-cyan-300">{event.letterGrade}</strong> ·
                    Hệ 4: <strong className="text-emerald-300">{event.gpa4.toFixed(1)}</strong>
                  </div>
                </div>
                <div
                  className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border font-display ${
                    isSRank
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : isAPlus
                      ? 'border-yellow-400 bg-yellow-500/20 text-yellow-200'
                      : 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  }`}
                >
                  <span className="font-mono text-[9px] uppercase tracking-wider opacity-80">HẠNG</span>
                  <span className="text-2xl font-black leading-none">{event.rank}</span>
                </div>
              </div>

              {/* Level Up Highlight */}
              {event.leveledUp && (
                <div className="flex items-center justify-between rounded-xl border border-cyan-400/50 bg-cyan-500/15 px-4 py-3">
                  <div className="flex items-center gap-2 font-display text-sm font-bold text-cyan-200">
                    <Zap className="h-4 w-4 text-cyan-300" />
                    THĂNG CẤP ANH HÙNG!
                  </div>
                  <span className="font-mono text-sm font-bold text-white">
                    LV.{event.oldLevel} → LV.{event.newLevel}
                  </span>
                </div>
              )}

              {/* Delta Rewards List */}
              <div className="space-y-2">
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Phần thưởng vừa trao (Chênh lệch thực nhận · Không cộng SP ngày)
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  {event.expDelta > 0 && (
                    <div className="flex items-center justify-between rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-3 py-2">
                      <span className="text-slate-300">Kinh nghiệm</span>
                      <span className="font-mono font-bold text-cyan-300">+{event.expDelta} EXP</span>
                    </div>
                  )}
                  {event.legacyStatDelta > 0 && (
                    <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2">
                      <span className="text-slate-300">Chỉ số Di Sản</span>
                      <span className="font-mono font-bold text-amber-300">+{event.legacyStatDelta} Legacy</span>
                    </div>
                  )}
                  {event.raidTicketsDelta > 0 && (
                    <div className="flex items-center justify-between rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-2">
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <Ticket className="h-3.5 w-3.5 text-amber-300" /> Vé Raid Boss
                      </span>
                      <span className="font-mono font-bold text-amber-200">+{event.raidTicketsDelta}</span>
                    </div>
                  )}
                  {event.skillEvoDelta > 0 && (
                    <div className="flex items-center justify-between rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-3 py-2">
                      <span className="inline-flex items-center gap-1 text-slate-300">
                        <TrendingUp className="h-3.5 w-3.5 text-emerald-300" /> Điểm Tiến Hóa KN
                      </span>
                      <span className="font-mono font-bold text-emerald-200">+{event.skillEvoDelta}</span>
                    </div>
                  )}
                  {event.glorySealsDelta > 0 && (
                    <div className="col-span-2 flex items-center justify-between rounded-lg border border-fuchsia-400/45 bg-fuchsia-500/15 px-3 py-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-fuchsia-100">
                        <Crown className="h-4 w-4 text-fuchsia-300" />
                        Ấn Ký Vinh Quang (Mở Hầm Ngục 15p ăn mừng)
                      </span>
                      <span className="font-mono font-bold text-fuchsia-200">+{event.glorySealsDelta}</span>
                    </div>
                  )}
                </div>

                {/* Relics & Special Badges */}
                {(event.unlockedRelicName || event.newlyUnlockedBadges.length > 0 || event.weaponGlowUnlocked) && (
                  <div className="space-y-1.5 rounded-xl border border-violet-400/35 bg-violet-500/10 p-3 text-xs">
                    {event.unlockedRelicName && (
                      <div className="flex items-center gap-2 text-amber-200">
                        <Award className="h-4 w-4 shrink-0 text-amber-300" />
                        <span>
                          Mở khóa Thánh Vật Di Sản: <strong className="text-white">{event.unlockedRelicName}</strong>
                        </span>
                      </div>
                    )}
                    {event.newlyUnlockedBadges.map((b) => (
                      <div key={b} className="flex items-center gap-2 text-fuchsia-200">
                        <Sparkles className="h-4 w-4 shrink-0 text-fuchsia-300" />
                        <span>
                          Huy hiệu Hiện Thực mới: <strong className="text-white">{b}</strong>
                        </span>
                      </div>
                    ))}
                    {event.weaponGlowUnlocked && (
                      <div className="flex items-center gap-2 text-cyan-200">
                        <Sparkles className="h-4 w-4 shrink-0 text-cyan-300" />
                        <span>
                          Nâng cấp hiệu ứng <strong className="text-white">Ánh Sáng Vũ Khí 3D</strong> (đồng bộ Bảng Trạng Thái &amp; Đấu Trường)!
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-1">
                <button
                  id="btn-close-honor-modal"
                  type="button"
                  onClick={dismiss}
                  className="hud-btn-primary px-5 py-2 text-xs"
                >
                  Xác Nhận Chiến Tích
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
