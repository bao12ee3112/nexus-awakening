import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { getSubjectAntiBlunderChecklist } from '../../data/subjects';
import { useStudyStore } from '../../store/useStudyStore';
import { useSystemStore } from '../../store/useSystemStore';
import {
  BLOOM_LEVEL_META,
  BLUNDER_TAG_META,
  type BloomLevel,
  type BloomQuestion,
  type BlunderRecord,
  type BlunderTag,
  type QuizAttemptRecord,
  type SubjectDefinition,
} from '../../types';
import { RichContent } from '../RichContent';
import { AntiBlunderChecklistModal } from './AntiBlunderChecklistModal';
import { DocumentIngestionBar } from './DocumentIngestionBar';
import { MindPurgeDrillModal } from './MindPurgeDrillModal';
import { PromptHighlighter } from './PromptHighlighter';

interface BloomPracticeForgeProps {
  subject: SubjectDefinition;
  onJumpToNode?: (nodeId: string) => void;
}

function isAnswerCorrect(question: BloomQuestion, rawAnswer: string): boolean {
  const user = rawAnswer.trim().toLowerCase().replace(/\s+/g, ' ');
  const expected = question.correctAnswer.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!user) return false;
  if (question.options && question.options.length > 0) {
    return user === expected;
  }
  if (question.type === 'short_essay') {
    const keywords = expected.split(/[\s,+/]+/).filter((w) => w.length >= 2);
    const matched = keywords.filter((kw) => user.includes(kw));
    return matched.length >= Math.max(1, Math.ceil(keywords.length * 0.5));
  }
  return user === expected || user.replace(/\s+/g, '') === expected.replace(/\s+/g, '');
}

export function BloomPracticeForge({ subject, onJumpToNode }: BloomPracticeForgeProps) {
  const generatedQuestions = useStudyStore((s) => s.generatedQuestions);
  const recordQuizAttempt = useStudyStore((s) => s.recordQuizAttempt);
  const updateBlunderTag = useStudyStore((s) => s.updateBlunderTag);
  const addFlashcard = useStudyStore((s) => s.addFlashcard);
  const pushNotification = useSystemStore((s) => s.pushNotification);

  const [sourceFilter, setSourceFilter] = useState<'all' | 'builtin' | 'ai'>('all');
  const [bloomFilter, setBloomFilter] = useState<BloomLevel | 'all'>('all');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checklistOpen, setChecklistOpen] = useState(false);
  const [mindPurgeOpen, setMindPurgeOpen] = useState(false);
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const [submittedState, setSubmittedState] = useState<{
    attempt: QuizAttemptRecord;
    results: Array<{
      question: BloomQuestion;
      userAnswer: string;
      correct: boolean;
      blunderId?: string;
      tag?: BlunderTag;
    }>;
  } | null>(null);

  const subjectAiQuestions = useMemo(
    () => generatedQuestions.filter((q) => q.subjectId === subject.id),
    [generatedQuestions, subject.id]
  );

  const activeQuestions = useMemo(() => {
    const builtin = subject.questions.map((q) => ({ ...q, subjectId: subject.id }));
    const pool =
      sourceFilter === 'builtin'
        ? builtin
        : sourceFilter === 'ai'
        ? subjectAiQuestions
        : [...builtin, ...subjectAiQuestions];

    return bloomFilter === 'all' ? pool : pool.filter((q) => q.bloomLevel === bloomFilter);
  }, [subject, subjectAiQuestions, sourceFilter, bloomFilter]);

  const checklist = useMemo(() => getSubjectAntiBlunderChecklist(subject), [subject]);

  const answeredCount = activeQuestions.filter((q) => (answers[q.id] || '').trim().length > 0).length;

  const handleConfirmSubmit = async () => {
    setChecklistOpen(false);
    const durationSeconds = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    const nowIso = new Date().toISOString();

    const bloomBreakdown: Record<number, { correct: number; total: number }> = {};
    const blunders: BlunderRecord[] = [];
    let correctCount = 0;

    const results = activeQuestions.map((q) => {
      const userAnswer = answers[q.id] || '';
      const correct = isAnswerCorrect(q, userAnswer);
      if (!bloomBreakdown[q.bloomLevel]) bloomBreakdown[q.bloomLevel] = { correct: 0, total: 0 };
      bloomBreakdown[q.bloomLevel].total += 1;

      if (correct) {
        correctCount += 1;
        bloomBreakdown[q.bloomLevel].correct += 1;
        return { question: q, userAnswer, correct: true };
      }

      const blunderId = `bl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const blunder: BlunderRecord = {
        id: blunderId,
        subjectId: subject.id,
        nodeId: q.nodeId,
        questionId: q.id,
        promptMarkdown: q.promptMarkdown,
        correctAnswer: q.correctAnswer,
        explanationMarkdown: q.explanationMarkdown,
        bloomLevel: q.bloomLevel,
        tag: 'concept_gap', // Mặc định cho tới khi người học tự gắn thẻ chính xác
        userAnswer: userAnswer || '(Chưa trả lời)',
        timeTakenSeconds: Math.round(durationSeconds / Math.max(1, activeQuestions.length)),
        expectedSeconds: q.expectedSeconds,
        createdAt: nowIso,
      };
      blunders.push(blunder);
      return { question: q, userAnswer, correct: false, blunderId, tag: undefined as BlunderTag | undefined };
    });

    const total = activeQuestions.length;
    const accuracyPercent = Math.round((correctCount / Math.max(1, total)) * 100);
    const expEarned = Math.max(15, correctCount * 18 + total * 5);
    const spEarned = Math.max(4, correctCount * 5);

    const attempt: QuizAttemptRecord = {
      id: `quiz-${Date.now()}`,
      subjectId: subject.id,
      totalQuestions: total,
      correctCount,
      accuracyPercent,
      durationSeconds,
      bloomBreakdown,
      blunderCounts: {
        concept_gap: blunders.length,
        misread_prompt: 0,
        careless_error: 0,
      },
      spEarned,
      expEarned,
      createdAt: nowIso,
    };

    await recordQuizAttempt(attempt, blunders);
    setSubmittedState({ attempt, results });
  };

  const handleTagBlunder = async (questionId: string, blunderId: string, tag: BlunderTag) => {
    await updateBlunderTag(blunderId, tag);
    setSubmittedState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        results: prev.results.map((r) => (r.question.id === questionId ? { ...r, tag } : r)),
      };
    });
  };

  const handleQuickFlashcard = async (q: BloomQuestion) => {
    const added = await addFlashcard({
      subjectId: subject.id,
      nodeId: q.nodeId,
      frontMarkdown: q.promptMarkdown,
      backMarkdown: `**Đáp án đúng:** ${q.correctAnswer}\n\n${q.explanationMarkdown}\n\n> **Bẫy sai ngu:** ${q.commonBlunderHint}`,
      source: 'blunder',
      sourceQuestionId: q.id,
    });
    pushNotification(
      added ? 'ĐÃ THÊM VÀO FLASHCARD SM-2' : 'THẺ ĐÃ TỒN TẠI',
      added
        ? 'Câu hỏi đã được đưa vào Tầng 4 để lên lịch ôn ngắt quãng.'
        : 'Câu hỏi này đã có sẵn trong bộ Flashcard của môn.',
      added ? 'quest' : 'info',
      3200
    );
  };

  const handleResetQuiz = () => {
    setAnswers({});
    setSubmittedState(null);
    setStartedAt(Date.now());
  };

  const wrongResults = submittedState ? submittedState.results.filter((r) => !r.correct) : [];
  const misreadPlusCareless = wrongResults.filter(
    (r) => r.tag === 'misread_prompt' || r.tag === 'careless_error'
  ).length;
  const shouldUnlockMindPurge =
    submittedState !== null &&
    (misreadPlusCareless >= 2 ||
      (wrongResults.length > 0 && misreadPlusCareless / wrongResults.length >= 0.5 && misreadPlusCareless >= 1));

  return (
    <div className="space-y-6">
      <DocumentIngestionBar
        subject={subject}
        onQuestionsGenerated={(_, modeUsed) => {
          if (modeUsed === 'gemini') {
            setSourceFilter('ai');
          } else {
            setSourceFilter('builtin');
          }
          setSubmittedState(null);
          setAnswers({});
          setStartedAt(Date.now());
        }}
      />

      {/* Filter Bar */}
      <div className="hud-panel flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-slate-400">Nguồn:</span>
          {[
            { id: 'all', label: `Tất cả (${subject.questions.length + subjectAiQuestions.length})` },
            { id: 'builtin', label: `Mẫu (${subject.questions.length})` },
            { id: 'ai', label: `AI sinh (${subjectAiQuestions.length})` },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setSourceFilter(opt.id as 'all' | 'builtin' | 'ai');
                setSubmittedState(null);
              }}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                sourceFilter === opt.id
                  ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                  : 'bg-slate-900 text-slate-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setBloomFilter('all');
              setSubmittedState(null);
            }}
            className={`rounded px-2 py-1 font-mono text-[10px] font-bold transition-colors ${
              bloomFilter === 'all' ? 'bg-slate-200 text-slate-950' : 'bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            TẤT CẢ
          </button>
          {([1, 2, 3, 4, 5, 6] as BloomLevel[]).map((lvl) => {
            const meta = BLOOM_LEVEL_META[lvl];
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setBloomFilter(lvl);
                  setSubmittedState(null);
                }}
                className={`rounded px-2 py-1 font-mono text-[10px] font-bold transition-colors ${
                  bloomFilter === lvl ? 'ring-1 ring-white' : 'opacity-75 hover:opacity-100'
                }`}
                style={{
                  backgroundColor: `${meta.color}25`,
                  color: meta.color,
                }}
              >
                B{lvl} · {meta.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results & Mind Purge Banner */}
      {submittedState && (
        <div className="space-y-4">
          <div className="hud-panel-glow hud-bracket flex flex-wrap items-center justify-between gap-4 p-5">
            <div>
              <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                KẾT QUẢ LÒ RÈN BLOOM
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Đúng {submittedState.attempt.correctCount} / {submittedState.attempt.totalQuestions} câu ({submittedState.attempt.accuracyPercent}%)
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                Đã nhận <strong className="text-cyan-300">+{submittedState.attempt.expEarned} EXP</strong> ·{' '}
                <strong className="text-amber-300">+{submittedState.attempt.spEarned} SP</strong> · Thời gian:{' '}
                {submittedState.attempt.durationSeconds}s.{' '}
                {wrongResults.length > 0 && 'Hãy gắn thẻ nguyên nhân cho từng câu sai bên dưới!'}
              </p>
            </div>
            <button type="button" onClick={handleResetQuiz} className="hud-btn-ghost text-xs">
              <RotateCcw className="h-3.5 w-3.5" />
              Làm lại lượt mới
            </button>
          </div>

          {shouldUnlockMindPurge && (
            <div
              id="mind-purge-unlock-banner"
              className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-400/60 bg-gradient-to-r from-amber-950/70 via-slate-950/90 to-rose-950/60 p-4"
            >
              <div className="flex items-start gap-3">
                <Flame className="mt-0.5 h-5 w-5 shrink-0 text-amber-300" />
                <div>
                  <div className="font-display text-sm font-bold text-amber-200">
                    KÍCH HOẠT NHIỆM VỤ PHỤ: "THANH TẨY TÂM TRÍ"
                  </div>
                  <p className="text-xs text-slate-200">
                    Tỷ lệ lỗi [Đọc Lỗi Đề] + [Sai Nhẩm / Đơ Não] cao ({misreadPlusCareless}/{wrongResults.length} câu sai). Rèn ngay 5 câu phản xạ trong 2 phút để hồi phục độ chính xác!
                  </p>
                </div>
              </div>
              <button
                id="btn-launch-mind-purge"
                type="button"
                onClick={() => setMindPurgeOpen(true)}
                className="rounded-lg bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300"
              >
                Vào Thanh Tẩy Tâm Trí →
              </button>
            </div>
          )}
        </div>
      )}

      {/* Question Cards */}
      {activeQuestions.length === 0 ? (
        <div className="hud-panel p-10 text-center text-sm text-slate-400">
          Chưa có câu hỏi nào khớp bộ lọc hiện tại. Hãy đổi bộ lọc hoặc nạp tài liệu để sinh thêm đề.
        </div>
      ) : (
        <div className="space-y-4">
          {activeQuestions.map((q, idx) => {
            const bloom = BLOOM_LEVEL_META[q.bloomLevel];
            const res = submittedState?.results.find((r) => r.question.id === q.id);
            const currentVal = answers[q.id] || '';

            return (
              <article
                key={q.id}
                className={`hud-panel space-y-4 p-5 ${
                  res
                    ? res.correct
                      ? 'border-emerald-400/45'
                      : 'border-rose-400/45'
                    : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-400">#{idx + 1}</span>
                    <span
                      className="rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase"
                      style={{ backgroundColor: `${bloom.color}22`, color: bloom.color }}
                    >
                      {bloom.label}
                    </span>
                    {q.isAiGenerated && (
                      <span className="inline-flex items-center gap-1 rounded bg-violet-500/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-violet-200">
                        <Sparkles className="h-2.5 w-2.5" /> AI Generated
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[10px] uppercase text-slate-500">
                    {q.type} · ~{q.expectedSeconds}s
                  </span>
                </div>

                {/* Highlighter + Prompt */}
                <PromptHighlighter promptMarkdown={q.promptMarkdown} />

                {/* Answer Input */}
                {q.options && q.options.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                    {q.options.map((opt) => {
                      const selected = currentVal === opt;
                      const isRightOpt = submittedState && opt === q.correctAnswer;
                      const isWrongPick = submittedState && selected && !res?.correct;
                      return (
                        <button
                          key={opt}
                          type="button"
                          disabled={Boolean(submittedState)}
                          onClick={() => setAnswers((p) => ({ ...p, [q.id]: opt }))}
                          className={`rounded-xl border p-3.5 text-left text-sm transition-all ${
                            isRightOpt
                              ? 'border-emerald-400 bg-emerald-500/15 text-emerald-100'
                              : isWrongPick
                              ? 'border-rose-400 bg-rose-500/15 text-rose-100'
                              : selected
                              ? 'border-cyan-400 bg-cyan-500/15 text-white'
                              : 'border-slate-800 bg-slate-950/60 text-slate-200 hover:border-slate-600'
                          }`}
                        >
                          <RichContent content={opt} className="text-sm [&_p]:m-0" />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <textarea
                    rows={q.type === 'short_essay' ? 3 : 1}
                    disabled={Boolean(submittedState)}
                    value={currentVal}
                    onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                    placeholder={
                      q.type === 'short_essay'
                        ? 'Trình bày ngắn gọn câu trả lời bằng ngôn ngữ của bạn...'
                        : 'Nhập đáp án ngắn...'
                    }
                    className="hud-input resize-none font-mono text-sm"
                  />
                )}

                {/* Post-Submit Review & Anti-Blunder 3-Tag Classification */}
                {res && (
                  <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 font-semibold">
                        {res.correct ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" /> Chính xác!
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-rose-300">
                            <XCircle className="h-4 w-4" /> Chưa chính xác
                          </span>
                        )}
                        <span className="text-slate-400">
                          · Đáp án đúng: <strong className="text-emerald-200">{q.correctAnswer}</strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleQuickFlashcard(q)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-cyan-200 hover:border-cyan-400/50"
                      >
                        <Plus className="h-3 w-3" /> Tạo Flashcard SM-2
                      </button>
                    </div>

                    <RichContent content={q.explanationMarkdown} className="text-xs leading-relaxed" />

                    <div className="flex items-start gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-amber-200">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        <strong>Bẫy sai ngu:</strong> {q.commonBlunderHint}
                      </span>
                    </div>

                    {!res.correct && res.blunderId && (
                      <div className="space-y-2 border-t border-slate-800 pt-3">
                        <div className="font-semibold text-slate-200">
                          Gắn thẻ nguyên nhân sai (bắt buộc để theo dõi Radar GĐ 3):
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {(['concept_gap', 'misread_prompt', 'careless_error'] as BlunderTag[]).map((tag) => {
                            const meta = BLUNDER_TAG_META[tag];
                            const selected = res.tag === tag;
                            return (
                              <button
                                key={tag}
                                id={`tag-blunder-${q.id}-${tag}`}
                                type="button"
                                onClick={() => void handleTagBlunder(q.id, res.blunderId!, tag)}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-all ${
                                  selected
                                    ? 'text-slate-950 ring-2 ring-white/40'
                                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                                }`}
                                style={
                                  selected
                                    ? { backgroundColor: meta.color, borderColor: meta.color }
                                    : undefined
                                }
                              >
                                {meta.badge}
                              </button>
                            );
                          })}
                        </div>
                        {res.tag === 'concept_gap' && onJumpToNode && (
                          <button
                            type="button"
                            onClick={() => onJumpToNode(q.nodeId)}
                            className="text-xs font-medium text-cyan-300 hover:text-cyan-200"
                          >
                            → Quay lại Tầng 1 ôn node kiến thức gốc
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}

          {!submittedState && (
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <span className="text-xs text-slate-400">
                Đã trả lời: <strong className="font-mono text-white">{answeredCount}/{activeQuestions.length}</strong> câu
              </span>
              <button
                id="btn-submit-bloom-quiz"
                type="button"
                onClick={() => setChecklistOpen(true)}
                className="hud-btn-primary text-xs"
              >
                <Send className="h-4 w-4" />
                Nộp bài &amp; Soát lỗi 10 giây
              </button>
            </div>
          )}
        </div>
      )}

      <AntiBlunderChecklistModal
        open={checklistOpen}
        subjectName={subject.name}
        checklist={checklist}
        onCancel={() => setChecklistOpen(false)}
        onConfirmSubmit={() => void handleConfirmSubmit()}
      />

      <MindPurgeDrillModal open={mindPurgeOpen} onClose={() => setMindPurgeOpen(false)} />
    </div>
  );
}
