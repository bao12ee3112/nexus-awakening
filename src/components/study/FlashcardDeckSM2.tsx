import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  RotateCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { isCardDueToday, previewSM2Intervals } from '../../services/sm2Service';
import { useStudyStore } from '../../store/useStudyStore';
import { useSystemStore } from '../../store/useSystemStore';
import type { SM2Rating, SubjectDefinition } from '../../types';
import { RichContent } from '../RichContent';

interface FlashcardDeckSM2Props {
  subject: SubjectDefinition;
}

export function FlashcardDeckSM2({ subject }: FlashcardDeckSM2Props) {
  const flashcards = useStudyStore((s) => s.flashcards);
  const blunderLogs = useStudyStore((s) => s.blunderLogs);
  const addFlashcard = useStudyStore((s) => s.addFlashcard);
  const generateFromBlunders = useStudyStore((s) => s.generateFlashcardsFromBlunders);
  const reviewFlashcard = useStudyStore((s) => s.reviewFlashcard);
  const deleteFlashcard = useStudyStore((s) => s.deleteFlashcard);
  const pushNotification = useSystemStore((s) => s.pushNotification);

  const [flipped, setFlipped] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  const [nodeId, setNodeId] = useState(subject.nodes[0]?.id || '');

  const subjectCards = useMemo(
    () => flashcards.filter((c) => c.subjectId === subject.id),
    [flashcards, subject.id]
  );

  const dueCards = useMemo(
    () => subjectCards.filter((c) => isCardDueToday(c)),
    [subjectCards]
  );

  const subjectBlunderCount = useMemo(
    () => blunderLogs.filter((b) => b.subjectId === subject.id).length,
    [blunderLogs, subject.id]
  );

  const currentCard = dueCards[0] || null;
  const intervals = currentCard ? previewSM2Intervals(currentCard) : null;

  const handleAutoGenerate = async () => {
    const created = await generateFromBlunders(subject);
    if (created === 0) {
      pushNotification(
        'KHÔNG CÓ THẺ MỚI TỪ LỖI SAI',
        subjectBlunderCount === 0
          ? 'Chưa có câu làm sai nào trong môn này. Hãy làm bài ở Tầng 2 hoặc thêm thẻ thủ công.'
          : 'Tất cả câu sai hiện tại đã có thẻ tương ứng trong bộ Flashcard SM-2.',
        'info',
        3600
      );
    }
  };

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!front.trim() || !back.trim()) return;
    await addFlashcard({
      subjectId: subject.id,
      nodeId: nodeId || subject.nodes[0]?.id || 'manual',
      frontMarkdown: front,
      backMarkdown: back,
      source: 'user',
    });
    setFront('');
    setBack('');
    setShowAddForm(false);
    pushNotification('ĐÃ THÊM FLASHCARD MỚI', 'Thẻ đã sẵn sàng trong hàng đợi ôn tập hôm nay.', 'quest', 3000);
  };

  const handleRate = async (rating: SM2Rating) => {
    if (!currentCard) return;
    await reviewFlashcard(currentCard.id, rating);
    setFlipped(false);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="hud-panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="font-display text-base font-bold text-white">
            Flashcard Thông Minh — Thuật Toán SM-2
          </h2>
          <p className="text-xs text-slate-400">
            Cần ôn hôm nay: <strong className="font-mono text-amber-300">{dueCards.length}</strong> · Tổng số thẻ:{' '}
            <strong className="font-mono text-white">{subjectCards.length}</strong> · Câu sai đã ghi:{' '}
            <strong className="font-mono text-rose-300">{subjectBlunderCount}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="btn-auto-cards-from-blunders"
            type="button"
            onClick={() => void handleAutoGenerate()}
            className="hud-btn-ghost text-xs"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            Tạo thẻ từ câu từng sai
          </button>
          <button
            id="btn-toggle-add-flashcard"
            type="button"
            onClick={() => setShowAddForm((v) => !v)}
            className="hud-btn-primary text-xs"
          >
            <Plus className="h-4 w-4" />
            Thêm thẻ thủ công
          </button>
        </div>
      </div>

      {/* Manual Add Form */}
      {showAddForm && (
        <form onSubmit={handleCreateManual} className="hud-panel-glow space-y-3 p-5">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Mặt trước (Câu hỏi / Khái niệm — hỗ trợ LaTeX)</span>
              <textarea
                id="flashcard-front-input"
                rows={3}
                value={front}
                onChange={(e) => setFront(e.target.value)}
                placeholder="VD: Công thức khai triển Maclaurin của $e^x$?"
                className="hud-input resize-none text-xs"
              />
            </label>
            <label className="space-y-1.5">
              <span className="text-xs font-medium text-slate-300">Mặt sau (Đáp án / Bản chất)</span>
              <textarea
                id="flashcard-back-input"
                rows={3}
                value={back}
                onChange={(e) => setBack(e.target.value)}
                placeholder="VD: $$e^x = \\sum_{n=0}^{\\infty} \\frac{x^n}{n!}$$"
                className="hud-input resize-none text-xs"
              />
            </label>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={nodeId}
              onChange={(e) => setNodeId(e.target.value)}
              className="hud-input w-64 py-1.5 text-xs"
            >
              {subject.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.title}
                </option>
              ))}
            </select>
            <button id="btn-save-manual-flashcard" type="submit" className="hud-btn-primary text-xs">
              Lưu Flashcard
            </button>
          </div>
        </form>
      )}

      {/* Active Review Card */}
      {currentCard && intervals ? (
        <div className="hud-panel-glow hud-bracket mx-auto max-w-3xl space-y-5 p-6">
          <div className="flex items-center justify-between text-xs">
            <span className="rounded bg-slate-900 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase text-cyan-300">
              {currentCard.source === 'blunder' ? 'Từ lỗi sai' : currentCard.source === 'ai' ? 'AI tạo' : 'Thủ công'}
              {' · '}Lặp: {currentCard.repetitions} · EF: {currentCard.easeFactor.toFixed(2)}
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              Còn lại hôm nay: {dueCards.length} thẻ
            </span>
          </div>

          <div
            id="flashcard-review-surface"
            onClick={() => setFlipped((f) => !f)}
            className="min-h-[220px] cursor-pointer rounded-2xl border border-slate-700/80 bg-slate-950/75 p-6 transition-all hover:border-cyan-400/50"
          >
            <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <span>{flipped ? 'Mặt sau · Đáp án & Bản chất' : 'Mặt trước · Câu hỏi (nhấn để lật)'}</span>
              <RotateCw className="h-3.5 w-3.5 text-cyan-300" />
            </div>
            <RichContent
              content={flipped ? currentCard.backMarkdown : currentCard.frontMarkdown}
              className="text-base"
            />
          </div>

          {!flipped ? (
            <div className="flex justify-center">
              <button
                id="btn-flip-flashcard"
                type="button"
                onClick={() => setFlipped(true)}
                className="hud-btn-primary px-8"
              >
                Lật xem đáp án
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { id: 'again' as SM2Rating, label: 'Quên sạch', cls: 'border-rose-400/50 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25' },
                { id: 'hard' as SM2Rating, label: 'Khó', cls: 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25' },
                { id: 'good' as SM2Rating, label: 'Tốt', cls: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25' },
                { id: 'easy' as SM2Rating, label: 'Dễ', cls: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25' },
              ].map((btn) => (
                <button
                  key={btn.id}
                  id={`btn-sm2-${btn.id}`}
                  type="button"
                  onClick={() => void handleRate(btn.id)}
                  className={`flex flex-col items-center gap-0.5 rounded-xl border px-3 py-3 text-xs font-bold transition-colors ${btn.cls}`}
                >
                  <span>{btn.label}</span>
                  <span className="font-mono text-[10px] opacity-80">{intervals[btn.id]}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="hud-panel flex flex-col items-center gap-3 p-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <h3 className="font-display text-base font-bold text-white">
            {subjectCards.length === 0
              ? 'Chưa có Flashcard nào trong môn này'
              : 'Tuyệt vời! Bạn đã ôn hết thẻ đến hạn hôm nay'}
          </h3>
          <p className="max-w-md text-xs text-slate-400">
            Hãy bấm <strong>Tạo thẻ từ câu từng sai</strong> hoặc <strong>Thêm thẻ thủ công</strong> để thuật toán SM-2 tự lên lịch lặp lại ngắt quãng bền vững qua các ngày.
          </p>
        </div>
      )}

      {/* Card Library Table */}
      {subjectCards.length > 0 && (
        <section className="hud-panel overflow-hidden">
          <div className="border-b border-slate-800 px-5 py-3.5 text-sm font-bold text-white">
            Kho Thẻ Đã Lên Lịch SM-2 ({subjectCards.length})
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-950/70 font-mono text-[10px] uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-4 py-3">Câu hỏi</th>
                  <th className="px-4 py-3">Nguồn</th>
                  <th className="px-4 py-3">Lặp</th>
                  <th className="px-4 py-3">EF</th>
                  <th className="px-4 py-3">Interval</th>
                  <th className="px-4 py-3">Ôn tiếp theo</th>
                  <th className="px-4 py-3 text-right">Xóa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {subjectCards.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-900/50">
                    <td className="max-w-md truncate px-4 py-3 text-slate-200">{c.frontMarkdown}</td>
                    <td className="px-4 py-3 font-mono text-[10px] uppercase text-cyan-300">{c.source}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{c.repetitions}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{c.easeFactor.toFixed(2)}</td>
                    <td className="px-4 py-3 font-mono text-slate-300">{c.interval}d</td>
                    <td className="px-4 py-3 font-mono text-emerald-300">{c.nextReviewDate}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void deleteFlashcard(c.id)}
                        className="rounded p-1 text-slate-500 hover:bg-rose-500/15 hover:text-rose-300"
                        title="Xóa thẻ"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
