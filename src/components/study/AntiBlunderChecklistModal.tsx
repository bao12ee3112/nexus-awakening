import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, ShieldAlert, Timer, X } from 'lucide-react';

interface AntiBlunderChecklistModalProps {
  open: boolean;
  subjectName: string;
  checklist: string[];
  onCancel: () => void;
  onConfirmSubmit: () => void;
}

export function AntiBlunderChecklistModal({
  open,
  subjectName,
  checklist,
  onCancel,
  onConfirmSubmit,
}: AntiBlunderChecklistModalProps) {
  const [secondsLeft, setSecondsLeft] = useState(10);
  const [checked, setChecked] = useState<Set<number>>(new Set());

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(10);
    setChecked(new Set());
  }, [open]);

  useEffect(() => {
    if (!open || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, secondsLeft]);

  const toggleItem = (idx: number) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const canSubmit = secondsLeft === 0 || checked.size === checklist.length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={onCancel}
        >
          <motion.div
            id="anti-blunder-modal"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="hud-panel-glow hud-bracket w-full max-w-xl overflow-hidden border-amber-400/50"
          >
            <div className="flex items-start justify-between border-b border-slate-800 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300">
                    KHIÊN CHỐNG SAI NGU · ANTI-BLUNDER PROTOCOL
                  </div>
                  <h2 className="font-display text-base font-bold text-white">
                    Soát Lỗi 10 Giây — {subjectName}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <div className="flex items-center justify-between rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 text-xs">
                <span className="text-amber-100">
                  Dừng lại 10 giây trước khi nộp để triệt tiêu lỗi chủ quan mất điểm oan.
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-950 px-2.5 py-1 font-mono text-sm font-bold text-amber-300">
                  <Timer className="h-4 w-4" />
                  {secondsLeft}s
                </span>
              </div>

              <div className="space-y-2.5">
                {checklist.map((item, idx) => {
                  const isChecked = checked.has(idx);
                  return (
                    <label
                      key={idx}
                      className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 text-sm transition-colors ${
                        isChecked
                          ? 'border-emerald-400/45 bg-emerald-500/10 text-emerald-100'
                          : 'border-slate-800 bg-slate-950/60 text-slate-200 hover:border-amber-400/35'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleItem(idx)}
                        className="mt-1 h-4 w-4 shrink-0 accent-emerald-400"
                      />
                      <span className="leading-relaxed">{item}</span>
                    </label>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-3 pt-2">
                <button type="button" onClick={onCancel} className="hud-btn-ghost text-xs">
                  Quay lại soát bài
                </button>
                <button
                  id="btn-confirm-anti-blunder-submit"
                  type="button"
                  disabled={!canSubmit}
                  onClick={onConfirmSubmit}
                  className="hud-btn-primary text-xs"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {canSubmit ? 'Xác nhận Nộp bài & Chấm điểm' : `Chờ soát lỗi (${secondsLeft}s) hoặc tick đủ`}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
