import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Flame, Timer, X } from 'lucide-react';
import { useHeroStore } from '../../store/useHeroStore';
import { RichContent } from '../RichContent';

interface ReflexItem {
  prompt: string;
  options: string[];
  correct: string;
  hint: string;
}

const REFLEX_POOL: ReflexItem[] = [
  {
    prompt: 'Chọn đáp án đúng: $(-3) \\times (-7) + (-4) = ?$ (Cẩn thận dấu!)',
    options: ['17', '25', '-25', '-17'],
    correct: '17',
    hint: '(-3)×(-7) = +21, rồi cộng (-4) = 17.',
  },
  {
    prompt: 'Đề bài: "Tìm câu KHÔNG đúng". Từ khóa nào dễ bị đọc lướt nhất?',
    options: ['Tìm', 'KHÔNG đúng', 'câu', 'đúng'],
    correct: 'KHÔNG đúng',
    hint: 'Luôn bôi đậm chữ KHÔNG / NGOẠI TRỪ / SAI ngay khi đọc đề.',
  },
  {
    prompt: 'Đổi đơn vị: $500\\text{ nm}$ bằng bao nhiêu mét?',
    options: ['5 × 10⁻⁷ m', '5 × 10⁻⁹ m', '5 × 10⁻⁶ m', '5 × 10⁻¹¹ m'],
    correct: '5 × 10⁻⁷ m',
    hint: '500 × 10⁻⁹ = 5 × 10² × 10⁻⁹ = 5 × 10⁻⁷ m.',
  },
  {
    prompt: 'Tính nhanh: $\\frac{1}{2} - \\frac{1}{3} = ?$',
    options: ['1/6', '-1/6', '1/5', '5/6'],
    correct: '1/6',
    hint: 'Quy đồng mẫu 6: (3 - 2) / 6 = 1/6.',
  },
  {
    prompt: 'Soát điều kiện: biểu thức $\\frac{1}{\\sqrt{x - 2}}$ xác định khi nào?',
    options: ['x > 2', 'x ≥ 2', 'x ≠ 2', 'x < 2'],
    correct: 'x > 2',
    hint: 'Vừa trong căn bậc hai (≥ 0) vừa ở mẫu số (≠ 0) nên phải x > 2 chặt!',
  },
];

interface MindPurgeDrillModalProps {
  open: boolean;
  onClose: () => void;
}

export function MindPurgeDrillModal({ open, onClose }: MindPurgeDrillModalProps) {
  const claimMindPurgeReward = useHeroStore((s) => s.claimMindPurgeReward);
  const todayCount = useHeroStore((s) => s.profile.todayMindPurgeCount || 0);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [rewardInfo, setRewardInfo] = useState<{ spAwarded: number; expAwarded: number; capped: boolean } | null>(null);

  useEffect(() => {
    if (!open) return;
    setSecondsLeft(120);
    setIndex(0);
    setScore(0);
    setFinished(false);
    setRewardInfo(null);
  }, [open]);

  useEffect(() => {
    if (!open || finished || secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setFinished(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [open, finished, secondsLeft]);

  const handleAnswer = async (choice: string) => {
    const item = REFLEX_POOL[index];
    const nextScore = choice === item.correct ? score + 1 : score;
    setScore(nextScore);

    if (index + 1 >= REFLEX_POOL.length) {
      setFinished(true);
      const res = await claimMindPurgeReward(nextScore, REFLEX_POOL.length);
      setRewardInfo(res);
    } else {
      setIndex((i) => i + 1);
    }
  };

  const current = REFLEX_POOL[index];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[78] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={onClose}
        >
          <motion.div
            id="mind-purge-modal"
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            onClick={(e) => e.stopPropagation()}
            className="hud-panel-glow hud-bracket w-full max-w-lg overflow-hidden border-cyan-400/60"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40">
                  <Flame className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                    NHIỆM VỤ PHỤ · RÈN PHẢN XẠ CHÍNH XÁC
                  </div>
                  <h2 className="font-display text-base font-bold text-white">
                    Thanh Tẩy Tâm Trí (5 câu / 2 phút)
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6">
              {!finished ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className="text-slate-400">
                      Câu {index + 1} / {REFLEX_POOL.length} · Điểm: <strong className="text-emerald-300">{score}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-1 text-amber-300 ring-1 ring-slate-800">
                      <Timer className="h-3.5 w-3.5" />
                      {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                    </span>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-4 text-sm font-medium text-white">
                    <RichContent content={current.prompt} className="text-sm [&_p]:m-0" />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {current.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => void handleAnswer(opt)}
                        className="rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-3 text-sm font-semibold text-slate-100 transition-all hover:border-cyan-400 hover:bg-cyan-500/15"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="font-display text-xl font-bold text-white">
                      Hoàn tất Thanh Tẩy: {score}/{REFLEX_POOL.length}
                    </h3>
                    <p className="mt-1 text-sm text-slate-400">
                      {rewardInfo?.capped
                        ? `Bạn đã đạt trần thưởng 2/2 lượt hôm nay.`
                        : `Nhận +${rewardInfo?.spAwarded ?? 15} SP · +${rewardInfo?.expAwarded ?? 0} EXP · Lượt ${todayCount}/2 hôm nay.`}
                    </p>
                  </div>
                  <button type="button" onClick={onClose} className="hud-btn-primary">
                    Quay lại Lò Rèn Bloom
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
