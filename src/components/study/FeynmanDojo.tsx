import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Loader2,
  MessageSquareText,
  Sparkles,
} from 'lucide-react';
import { evaluateFeynmanExplanation } from '../../services/geminiService';
import { useStudyStore } from '../../store/useStudyStore';
import { useSystemStore } from '../../store/useSystemStore';
import type { FeynmanRecord, SubjectDefinition } from '../../types';

interface FeynmanDojoProps {
  subject: SubjectDefinition;
  defaultNodeId?: string;
}

export function FeynmanDojo({ subject, defaultNodeId }: FeynmanDojoProps) {
  const settings = useSystemStore((s) => s.settings);
  const feynmanLogs = useStudyStore((s) => s.feynmanLogs);
  const saveFeynmanRecord = useStudyStore((s) => s.saveFeynmanRecord);

  const [nodeId, setNodeId] = useState(defaultNodeId || subject.nodes[0]?.id || '');
  const [explanation, setExplanation] = useState('');
  const [loading, setLoading] = useState(false);
  const [latestResult, setLatestResult] = useState<FeynmanRecord | null>(null);

  const activeNode = subject.nodes.find((n) => n.id === nodeId) || subject.nodes[0];
  const history = useMemo(
    () => feynmanLogs.filter((l) => l.subjectId === subject.id),
    [feynmanLogs, subject.id]
  );

  const aiReady = settings.aiMode !== 'demo' && settings.geminiApiKey.trim().length > 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeNode || explanation.trim().length < 10) return;

    setLoading(true);
    try {
      const res = await evaluateFeynmanExplanation(
        { subject, node: activeNode, explanation },
        settings
      );

      const record: FeynmanRecord = {
        id: `feyn-${Date.now()}`,
        subjectId: subject.id,
        nodeId: activeNode.id,
        explanation: explanation.trim(),
        score: res.score,
        understoodWell: res.understood_well,
        gapsOrJargon: res.gaps_or_jargon,
        followUpQuestions: res.follow_up_questions,
        modeUsed: res.modeUsed,
        createdAt: new Date().toISOString(),
      };

      await saveFeynmanRecord(record);
      setLatestResult(record);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Left 7 cols: Practice Area */}
      <div className="space-y-5 xl:col-span-7">
        <form onSubmit={handleSubmit} className="hud-panel space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500/20 text-violet-300 ring-1 ring-violet-400/35">
                <MessageSquareText className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Phòng Luyện Feynman — Giám Khảo Socratic
                </h2>
                <p className="text-xs text-slate-400">
                  Giảng lại bằng ngôn ngữ đời thường như đang dạy cho người mới tinh.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-slate-900 px-2.5 py-1 font-mono text-[10px] font-semibold text-cyan-300 ring-1 ring-slate-700">
              {aiReady ? 'Socratic Gemini AI' : 'Chế độ Demo Thông minh'}
            </span>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-300">Chọn node kiến thức cần giải thích</span>
            <select
              id="feynman-node-select"
              value={activeNode?.id || ''}
              onChange={(e) => {
                setNodeId(e.target.value);
                setLatestResult(null);
              }}
              className="hud-input text-sm"
            >
              {subject.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  Tầng {n.tier} · {n.title}
                </option>
              ))}
            </select>
          </label>

          {activeNode && (
            <details className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-xs">
              <summary className="cursor-pointer font-semibold text-amber-300">
                Gợi ý khung tư duy (chỉ mở nếu bí)
              </summary>
              <p className="mt-2 leading-relaxed text-slate-300">
                Tự hỏi: <em>Vì sao "{activeNode.title}" phải tồn tại? Nếu dùng 1 hình ảnh đời thường để ví von thì nó giống cái gì?</em>
              </p>
            </details>
          )}

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-300">
              Lời giải thích của bạn (hạn chế dùng thuật ngữ sáo rỗng)
            </span>
            <textarea
              id="feynman-textarea"
              rows={7}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Hãy tưởng tượng bạn đang giải thích cho một học sinh cấp 2. Bắt đầu bằng: 'Khái niệm này ra đời vì... Nó giống như...'"
              className="hud-input resize-none text-sm leading-relaxed"
            />
          </label>

          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[11px] text-slate-400">
              {explanation.trim().split(/\s+/).filter(Boolean).length} từ · Đạt ≥ 85 điểm tự tinh thông node!
            </span>
            <button
              id="btn-submit-feynman"
              type="submit"
              disabled={loading || explanation.trim().length < 10}
              className="hud-btn-primary text-xs"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Giám khảo đang soi lỗi...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Chấm điểm Socratic
                </>
              )}
            </button>
          </div>
        </form>

        {/* Latest Socratic Evaluation */}
        {latestResult && (
          <div id="feynman-result-card" className="hud-panel-glow hud-bracket space-y-4 p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                  PHẢN HỒI GIÁM KHẢO SOCRATIC ({latestResult.modeUsed === 'gemini' ? 'GEMINI' : 'DEMO'})
                </div>
                <h3 className="font-display text-lg font-bold text-white">
                  Độ thông hiểu bản chất
                </h3>
              </div>
              <div
                className={`rounded-xl px-4 py-2 font-mono text-2xl font-bold ring-1 ${
                  latestResult.score >= 85
                    ? 'bg-emerald-500/20 text-emerald-300 ring-emerald-400/50'
                    : latestResult.score >= 60
                    ? 'bg-cyan-500/20 text-cyan-200 ring-cyan-400/50'
                    : 'bg-amber-500/20 text-amber-200 ring-amber-400/50'
                }`}
              >
                {latestResult.score}/100
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/8 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Ý bạn nắm rất tốt
                </div>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-200">
                  {latestResult.understoodWell.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-amber-400/30 bg-amber-500/8 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                  <AlertCircle className="h-4 w-4" />
                  Chỗ dùng thuật ngữ / Lỗ hổng
                </div>
                <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-200">
                  {latestResult.gapsOrJargon.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-xl border border-violet-400/35 bg-violet-500/10 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-violet-200">
                <HelpCircle className="h-4 w-4" />
                Câu hỏi xoáy Socratic để bạn giải thích lại
              </div>
              <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-slate-100">
                {latestResult.followUpQuestions.map((q, idx) => (
                  <li key={idx}>{q}</li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>

      {/* Right 5 cols: History */}
      <div className="hud-panel space-y-4 p-5 xl:col-span-5">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-white">
            Lịch Sử Luyện Feynman ({history.length})
          </h3>
        </div>
        {history.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-xs text-slate-500">
            Chưa có lượt giải thích nào. Hãy chọn một node và thử diễn đạt lại bằng ngôn ngữ của chính bạn!
          </div>
        ) : (
          <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
            {history.map((log) => {
              const nodeTitle = subject.nodes.find((n) => n.id === log.nodeId)?.title || log.nodeId;
              return (
                <button
                  key={log.id}
                  type="button"
                  onClick={() => {
                    setNodeId(log.nodeId);
                    setLatestResult(log);
                  }}
                  className="w-full rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-left transition-colors hover:border-cyan-400/40"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-bold text-white">{nodeTitle}</span>
                    <span className="rounded bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-200">
                      {log.score}/100
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[11px] text-slate-400">
                    {log.explanation}
                  </p>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
