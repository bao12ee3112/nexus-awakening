import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Compass, Plus, Trash2, X } from 'lucide-react';
import { getAllSubjects } from '../data/subjects';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';

export function RabbitHoleModal() {
  const open = useSystemStore((s) => s.rabbitHoleOpen);
  const setOpen = useSystemStore((s) => s.setRabbitHoleOpen);
  const selectedSubjectId = useSystemStore((s) => s.selectedSubjectId);

  const customSubjects = useStudyStore((s) => s.customSubjects);
  const rabbitHoles = useStudyStore((s) => s.rabbitHoles);
  const addRabbitHole = useStudyStore((s) => s.addRabbitHole);
  const toggleExplored = useStudyStore((s) => s.toggleRabbitHoleExplored);
  const deleteNote = useStudyStore((s) => s.deleteRabbitHole);

  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [subjectId, setSubjectId] = useState<string>('');
  const [tab, setTab] = useState<'parked' | 'explored'>('parked');
  const inputRef = useRef<HTMLInputElement | null>(null);

  const subjects = getAllSubjects(customSubjects);

  useEffect(() => {
    if (open) {
      setSubjectId(selectedSubjectId || '');
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
  }, [open, selectedSubjectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addRabbitHole({
      title,
      detail,
      subjectId: subjectId || undefined,
    });
    setTitle('');
    setDetail('');
  };

  const filtered = rabbitHoles.filter((r) => r.status === tab);
  const parkedCount = rabbitHoles.filter((r) => r.status === 'parked').length;
  const exploredCount = rabbitHoles.filter((r) => r.status === 'explored').length;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[70] flex items-start justify-center bg-black/70 px-4 pt-20 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="hud-panel-glow hud-bracket w-full max-w-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between border-b border-slate-800/80 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/30">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-white">
                    Bãi Đậu "Hố Thỏ" — Ẩn Nhiệm Vụ
                  </h2>
                  <p className="text-xs text-slate-400">
                    Nảy ra ý tò mò ngoài lề? Gửi nhanh vào đây để học tiếp không đứt mạch (Ctrl + K).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng cửa sổ Hố Thỏ"
                className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3 border-b border-slate-800/70 bg-slate-950/40 p-5">
              <input
                ref={inputRef}
                id="rabbit-hole-title-input"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Vì sao chuỗi điều hòa phân kỳ chậm đến vậy?..."
                className="hud-input"
              />
              <div className="flex gap-2.5">
                <input
                  id="rabbit-hole-detail-input"
                  type="text"
                  value={detail}
                  onChange={(e) => setDetail(e.target.value)}
                  placeholder="Ghi chú ngữ cảnh ngắn gọn (tùy chọn)"
                  className="hud-input flex-1"
                />
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(e.target.value)}
                  className="hud-input w-48"
                >
                  <option value="">Chung / Ngoài lề</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
                <button
                  id="rabbit-hole-save-btn"
                  type="submit"
                  disabled={!title.trim()}
                  className="hud-btn-primary shrink-0"
                >
                  <Plus className="h-4 w-4" />
                  Cất ngay
                </button>
              </div>
            </form>

            <div className="p-5">
              <div className="mb-3 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTab('parked')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    tab === 'parked'
                      ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  Đang đậu ({parkedCount})
                </button>
                <button
                  type="button"
                  onClick={() => setTab('explored')}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    tab === 'explored'
                      ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  Đã khám phá ({exploredCount})
                </button>
              </div>

              <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                {filtered.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-800 py-8 text-center text-sm text-slate-500">
                    {tab === 'parked'
                      ? 'Chưa có Ẩn Nhiệm Vụ nào đang chờ. Đầu óc đang rất tĩnh lặng!'
                      : 'Chưa có Ẩn Nhiệm Vụ nào được giải mã.'}
                  </div>
                ) : (
                  filtered.map((item) => {
                    const subj = subjects.find((s) => s.id === item.subjectId);
                    return (
                      <div
                        key={item.id}
                        className="flex items-start justify-between gap-3 rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5 transition-colors hover:border-slate-700"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`text-sm font-medium ${item.status === 'explored' ? 'text-slate-400 line-through' : 'text-slate-100'}`}>
                              {item.title}
                            </span>
                            {subj && (
                              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                                {subj.code}
                              </span>
                            )}
                          </div>
                          {item.detail && (
                            <p className="mt-1 text-xs text-slate-400">{item.detail}</p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => toggleExplored(item.id)}
                            title={item.status === 'parked' ? 'Đánh dấu đã khám phá (+10 EXP)' : 'Đưa lại danh sách chờ'}
                            className={`rounded-lg p-1.5 transition-colors ${
                              item.status === 'explored'
                                ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                                : 'bg-slate-800 text-slate-300 hover:bg-emerald-500/20 hover:text-emerald-300'
                            }`}
                          >
                            <CheckCircle2 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteNote(item.id)}
                            title="Xóa"
                            className="rounded-lg bg-slate-800 p-1.5 text-slate-400 transition-colors hover:bg-rose-500/20 hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
