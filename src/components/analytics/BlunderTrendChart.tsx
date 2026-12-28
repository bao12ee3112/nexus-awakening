import { useMemo } from 'react';
import { BLUNDER_TAG_META, type BlunderRecord } from '../../types';

interface BlunderTrendChartProps {
  blunders: BlunderRecord[];
}

export function BlunderTrendChart({ blunders }: BlunderTrendChartProps) {
  const { totals, buckets, maxBucket } = useMemo(() => {
    const t = { concept_gap: 0, misread_prompt: 0, careless_error: 0 };
    const map = new Map<string, { date: string; concept_gap: number; misread_prompt: number; careless_error: number }>();

    for (const b of blunders) {
      t[b.tag] += 1;
      const d = (b.createdAt || '').slice(0, 10) || 'Hôm nay';
      const entry = map.get(d) || { date: d, concept_gap: 0, misread_prompt: 0, careless_error: 0 };
      entry[b.tag] += 1;
      map.set(d, entry);
    }

    const sorted = Array.from(map.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-8);

    const maxB = Math.max(
      1,
      ...sorted.map((s) => s.concept_gap + s.misread_prompt + s.careless_error)
    );

    return { totals: t, buckets: sorted, maxBucket: maxB };
  }, [blunders]);

  const sum = totals.concept_gap + totals.misread_prompt + totals.careless_error;
  const pct = (v: number) => (sum > 0 ? Math.round((v / sum) * 100) : 0);

  return (
    <section className="hud-panel space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-bold text-white">
            Phân Tách 3 Loại Lỗi Sai Theo Thời Gian
          </h2>
          <p className="text-xs text-slate-400">
            Theo dõi sự giảm dần của lỗi chủ quan để cải thiện chỉ số <strong className="text-emerald-300">DEX</strong>.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-300">Tổng: {sum} lỗi</span>
      </div>

      {/* Ratio pills */}
      <div className="grid grid-cols-3 gap-2.5 text-xs">
        {(['concept_gap', 'misread_prompt', 'careless_error'] as const).map((tag) => {
          const meta = BLUNDER_TAG_META[tag];
          return (
            <div
              key={tag}
              className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: meta.color }}>
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: meta.color }} />
                {meta.label}
              </div>
              <div className="mt-1 flex items-baseline gap-1.5 font-mono">
                <span className="text-lg font-bold text-white">{totals[tag]}</span>
                <span className="text-[11px] text-slate-400">({pct(totals[tag])}%)</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stacked SVG Bar Chart */}
      {buckets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 py-8 text-center text-xs text-slate-500">
          Chưa có lỗi sai nào được gắn thẻ. Làm bài ở Tầng 2 để hệ thống bắt đầu vẽ xu hướng!
        </div>
      ) : (
        <div id="blunder-trend-chart" className="rounded-xl border border-slate-800 bg-slate-950/50 p-4">
          <div className="flex h-44 items-end justify-around gap-3">
            {buckets.map((b) => {
              const total = b.concept_gap + b.misread_prompt + b.careless_error;
              const hPct = (total / maxBucket) * 100;
              return (
                <div key={b.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                  <span className="font-mono text-[10px] text-slate-400">{total}</span>
                  <div
                    className="flex w-full max-w-[44px] flex-col-reverse overflow-hidden rounded-t-md bg-slate-900"
                    style={{ height: `${Math.max(12, hPct)}%` }}
                  >
                    {b.concept_gap > 0 && (
                      <div
                        style={{
                          height: `${(b.concept_gap / total) * 100}%`,
                          backgroundColor: BLUNDER_TAG_META.concept_gap.color,
                        }}
                        title={`Hổng bản chất: ${b.concept_gap}`}
                      />
                    )}
                    {b.misread_prompt > 0 && (
                      <div
                        style={{
                          height: `${(b.misread_prompt / total) * 100}%`,
                          backgroundColor: BLUNDER_TAG_META.misread_prompt.color,
                        }}
                        title={`Đọc lỗi đề: ${b.misread_prompt}`}
                      />
                    )}
                    {b.careless_error > 0 && (
                      <div
                        style={{
                          height: `${(b.careless_error / total) * 100}%`,
                          backgroundColor: BLUNDER_TAG_META.careless_error.color,
                        }}
                        title={`Sai nhẩm/Đơ não: ${b.careless_error}`}
                      />
                    )}
                  </div>
                  <span className="font-mono text-[10px] text-slate-400">{b.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
