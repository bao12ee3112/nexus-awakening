import { useRef, useState } from 'react';
import { FileText, Loader2, Sparkles, Upload } from 'lucide-react';
import { extractTextFromFile } from '../../services/documentParser';
import { generateBloomQuestionsFromDocument } from '../../services/geminiService';
import { useStudyStore } from '../../store/useStudyStore';
import { useSystemStore } from '../../store/useSystemStore';
import type { BloomQuestion, SubjectDefinition } from '../../types';

interface DocumentIngestionBarProps {
  subject: SubjectDefinition;
  onQuestionsGenerated: (questions: BloomQuestion[], modeUsed: 'gemini' | 'fallback', message: string) => void;
}

export function DocumentIngestionBar({
  subject,
  onQuestionsGenerated,
}: DocumentIngestionBarProps) {
  const settings = useSystemStore((s) => s.settings);
  const pushNotification = useSystemStore((s) => s.pushNotification);
  const saveGeneratedQuestions = useStudyStore((s) => s.saveGeneratedQuestions);

  const [documentText, setDocumentText] = useState('');
  const [maxChars, setMaxChars] = useState(8000);
  const [fileMeta, setFileMeta] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ kind: 'ok' | 'fallback' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const aiReady = settings.aiMode !== 'demo' && settings.geminiApiKey.trim().length > 10;

  const processFile = async (file: File) => {
    setParsing(true);
    setStatusBanner(null);
    try {
      const res = await extractTextFromFile(file, maxChars);
      setDocumentText(res.text);
      const pageInfo = res.pageCount ? ` · ${res.pageCount} trang` : '';
      const truncInfo = res.truncated ? ` (đã cắt tại ${maxChars.toLocaleString('vi-VN')} ký tự)` : '';
      setFileMeta(`${res.fileName}${pageInfo} · ${res.text.length.toLocaleString('vi-VN')} ký tự${truncInfo}`);
      pushNotification(
        'ĐÃ ĐỌC TÀI LIỆU THÀNH CÔNG',
        `Trích xuất ${res.text.length.toLocaleString('vi-VN')} ký tự từ "${res.fileName}". Sẵn sàng sinh đề Bloom 1–6.`,
        'info',
        3600
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Không thể đọc tệp đã chọn.';
      setStatusBanner({ kind: 'error', text: msg });
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void processFile(file);
  };

  const handleGenerate = async () => {
    if (!documentText.trim()) {
      setStatusBanner({
        kind: 'error',
        text: 'Hãy kéo-thả tệp .pdf/.docx hoặc dán một đoạn giáo trình/ghi chú trước khi sinh đề.',
      });
      return;
    }

    setGenerating(true);
    setStatusBanner(null);
    try {
      const res = await generateBloomQuestionsFromDocument(
        { subject, documentText: documentText.slice(0, maxChars), count: 6 },
        settings
      );

      if (res.modeUsed === 'gemini') {
        await saveGeneratedQuestions(subject.id, res.questions);
        setStatusBanner({ kind: 'ok', text: res.message });
      } else {
        setStatusBanner({ kind: 'fallback', text: res.message });
      }

      onQuestionsGenerated(res.questions, res.modeUsed, res.message);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi không xác định khi sinh câu hỏi.';
      setStatusBanner({ kind: 'error', text: msg });
    } finally {
      setGenerating(false);
    }
  };

  return (
    <section className="hud-panel space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30">
            <FileText className="h-4.5 w-4.5" />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-white">
              Trình Nạp Tài Liệu Đa Định Dạng (PDF / DOCX / Ghi Chú)
            </h3>
            <p className="text-[11px] text-slate-400">
              Trích xuất cục bộ ngay trên trình duyệt (PDF / DOCX / TXT-MD, chạy offline 100%) và sinh bộ 6 câu hỏi chuẩn Bloom.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold ${
              aiReady
                ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30'
                : 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/30'
            }`}
          >
            {aiReady ? 'Gemini JSON Mode' : 'Demo / Fallback sẵn có'}
          </span>
          <select
            value={maxChars}
            onChange={(e) => setMaxChars(Number(e.target.value))}
            aria-label="Giới hạn ký tự trích xuất"
            className="hud-input w-40 py-1 text-xs font-mono"
          >
            <option value={4000}>Tối đa 4.000 ký tự</option>
            <option value={8000}>Tối đa 8.000 ký tự</option>
            <option value={12000}>Tối đa 12.000 ký tự</option>
          </select>
        </div>
      </div>

      {/* Dropzone + Paste */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-5 text-center transition-all lg:col-span-4 ${
            isDragging
              ? 'border-cyan-400 bg-cyan-500/15'
              : 'border-slate-700 bg-slate-950/60 hover:border-cyan-400/50 hover:bg-slate-900/70'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void processFile(file);
              e.target.value = '';
            }}
          />
          {parsing ? (
            <Loader2 className="h-7 w-7 animate-spin text-cyan-300" />
          ) : (
            <Upload className="h-7 w-7 text-cyan-300" />
          )}
          <div className="mt-2 text-xs font-semibold text-white">
            Kéo-thả hoặc chọn tệp .pdf / .docx / .txt
          </div>
          <p className="mt-1 text-[11px] text-slate-400">
            {fileMeta || 'Giải mã cục bộ bằng Web DecompressionStream (không tải lên server)'}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 lg:col-span-8">
          <textarea
            id="doc-ingestion-textarea"
            rows={4}
            value={documentText}
            onChange={(e) => setDocumentText(e.target.value)}
            placeholder="Hoặc dán trực tiếp nội dung bài giảng, công thức, tiểu luận hoặc ghi chú chương học vào đây..."
            className="hud-input flex-1 resize-none font-mono text-xs leading-relaxed"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] text-slate-400">
              Đã nạp: <strong className="text-slate-200">{documentText.length.toLocaleString('vi-VN')}</strong> / {maxChars.toLocaleString('vi-VN')} ký tự
            </span>
            <button
              id="btn-generate-bloom-questions"
              type="button"
              onClick={handleGenerate}
              disabled={generating || parsing}
              className="hud-btn-primary py-2 text-xs"
            >
              {generating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang sinh đề Bloom...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Sinh đề 6 mức Bloom
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {statusBanner && (
        <div
          className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
            statusBanner.kind === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : statusBanner.kind === 'fallback'
              ? 'border-amber-400/40 bg-amber-500/10 text-amber-100'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
          }`}
        >
          {statusBanner.text}
        </div>
      )}
    </section>
  );
}
