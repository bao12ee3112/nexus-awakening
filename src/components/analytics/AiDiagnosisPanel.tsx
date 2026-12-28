import { useState } from 'react';
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Loader2,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { generateAiStatusDiagnosis, type DiagnosisSnapshot } from '../../services/geminiService';
import { useStudyStore } from '../../store/useStudyStore';
import { useSystemStore } from '../../store/useSystemStore';

interface AiDiagnosisPanelProps {
  snapshot: DiagnosisSnapshot;
}

export function AiDiagnosisPanel({ snapshot }: AiDiagnosisPanelProps) {
  const settings = useSystemStore((s) => s.settings);
  const aiDiagnosisLogs = useStudyStore((s) => s.aiDiagnosisLogs);
  const saveAiDiagnosis = useStudyStore((s) => s.saveAiDiagnosis);

  const [loading, setLoading] = useState(false);
  const latest = aiDiagnosisLogs[0] || null;
  const aiReady = settings.aiMode !== 'demo' && settings.geminiApiKey.trim().length > 10;

  const handleRun = async () => {
    setLoading(true);
    try {
      const report = await generateAiStatusDiagnosis(snapshot, settings);
      await saveAiDiagnosis(report);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="hud-panel-glow hud-bracket space-y-5 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Giám Định AI — Chẩn Đoán &amp; Chiến Thuật Tuần Tới
            </h2>
            <p className="text-xs text-slate-400">
              Phân tích 6 chỉ số Radar, 3 loại lỗi sai &amp; độ làm chủ 4 môn HK2 ({aiReady ? 'Gemini API Live' : 'Demo Thông minh fallback'}).
            </p>
          </div>
        </div>

        <button
          id="btn-run-ai-diagnosis"
          type="button"
          onClick={() => void handleRun()}
          disabled={loading}
          className="hud-btn-primary text-xs"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang giám định...
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              Giám Định AI Ngay
            </>
          )}
        </button>
      </div>

      {!latest ? (
        <div className="rounded-xl border border-dashed border-slate-700/80 bg-slate-950/50 p-8 text-center text-sm text-slate-400">
          Nhấn <strong className="text-cyan-300">Giám Định AI Ngay</strong> để xuất báo cáo điểm mạnh, lỗ hổng nguy hiểm nhất và lộ trình 7 ngày cho HK2 HCMUT.
        </div>
      ) : (
        <div id="ai-diagnosis-report" className="space-y-4">
          <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/8 p-4 text-sm leading-relaxed text-slate-100">
            <div className="mb-1 flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-cyan-300">
              <span>[ BÁO CÁO GIÁM ĐỊNH · {latest.modeUsed === 'gemini' ? 'GEMINI AI' : 'DEMO THÔNG MINH'} ]</span>
              <span>{new Date(latest.createdAt).toLocaleString('vi-VN')}</span>
            </div>
            {latest.overallSummary}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/6 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                <CheckCircle2 className="h-4 w-4" /> Điểm mạnh nổi bật
              </div>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-200">
                {latest.strengths.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>

            <div className="rounded-xl border border-rose-400/25 bg-rose-500/6 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-300">
                <AlertTriangle className="h-4 w-4" /> Lỗ hổng nguy hiểm
              </div>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-200">
                {latest.criticalWeaknesses.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-400/25 bg-amber-500/6 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <ShieldAlert className="h-4 w-4" /> Chiến thuật chống sai ngu
              </div>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-slate-200">
                {latest.antiBlunderStrategy.map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-white">
              <CalendarDays className="h-4 w-4 text-cyan-300" />
              Kế hoạch ôn tập 7 ngày tới
            </div>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-4">
              {latest.weeklyPlan.map((step, i) => (
                <div key={i} className="rounded-lg border border-slate-800 bg-slate-900/60 p-3 text-xs">
                  <div className="font-mono text-[10px] font-bold uppercase text-cyan-300">{step.day}</div>
                  <div className="mt-0.5 font-semibold text-white">{step.focus}</div>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{step.action}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
