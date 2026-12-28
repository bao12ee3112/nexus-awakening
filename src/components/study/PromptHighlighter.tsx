import { useMemo, useState } from 'react';
import { Highlighter, RotateCcw } from 'lucide-react';
import { RichContent } from '../RichContent';

interface PromptHighlighterProps {
  promptMarkdown: string;
}

/**
 * Công cụ bôi đậm từ khóa đề bài (Khiên Chống Sai Ngu):
 * Người học nhấn chế độ Highlighter rồi bấm vào từng từ/cụm từ để tô vàng tránh đọc sót điều kiện.
 */
export function PromptHighlighter({ promptMarkdown }: PromptHighlighterProps) {
  const [highlightMode, setHighlightMode] = useState(false);
  const [highlightedIndices, setHighlightedIndices] = useState<Set<number>>(new Set());

  const tokens = useMemo(() => {
    // Tách theo khoảng trắng nhưng vẫn giữ cấu trúc dễ click
    return promptMarkdown.split(/(\s+)/);
  }, [promptMarkdown]);

  const toggleToken = (idx: number) => {
    if (!highlightMode) return;
    setHighlightedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setHighlightMode((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
            highlightMode
              ? 'border-amber-400/70 bg-amber-400/20 text-amber-200'
              : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-amber-400/40 hover:text-amber-200'
          }`}
        >
          <Highlighter className="h-3.5 w-3.5" />
          {highlightMode ? 'Đang bật Bút Bôi Đậm (chạm vào từ khóa)' : 'Bôi đậm từ khóa đề bài'}
        </button>

        {highlightedIndices.size > 0 && (
          <button
            type="button"
            onClick={() => setHighlightedIndices(new Set())}
            className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
          >
            <RotateCcw className="h-3 w-3" />
            Xóa highlight ({highlightedIndices.size})
          </button>
        )}
      </div>

      {highlightMode ? (
        <div className="rounded-xl border border-amber-400/35 bg-amber-500/5 p-3.5 text-sm leading-7 text-slate-100">
          {tokens.map((tok, idx) => {
            if (/^\s+$/.test(tok)) return <span key={idx}>{tok}</span>;
            const active = highlightedIndices.has(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleToken(idx)}
                className={`cursor-pointer rounded px-0.5 transition-colors ${
                  active
                    ? 'bg-amber-400/85 font-semibold text-slate-950 shadow-sm'
                    : 'hover:bg-amber-400/20'
                }`}
              >
                {tok}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          <RichContent content={promptMarkdown} className="text-[14.5px]" />
          {highlightedIndices.size > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-500/8 px-3 py-2 text-[11px] text-amber-200">
              <span className="font-semibold">Từ khóa đã khóa:</span>
              {Array.from(highlightedIndices)
                .sort((a, b) => a - b)
                .map((i) => (
                  <span key={i} className="rounded bg-amber-400/25 px-1.5 py-0.5 font-medium text-amber-100">
                    {tokens[i]}
                  </span>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
