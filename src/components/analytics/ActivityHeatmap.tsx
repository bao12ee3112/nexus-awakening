import { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import type { DailyActivityLog } from '../../types';

interface ActivityHeatmapProps {
  logs: DailyActivityLog[];
  dailyTargetSp: number;
}

function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function ActivityHeatmap({ logs, dailyTargetSp }: ActivityHeatmapProps) {
  const [hovered, setHovered] = useState<{ date: string; log?: DailyActivityLog } | null>(null);

  const byDate = useMemo(() => {
    const map = new Map<string, DailyActivityLog>();
    for (const l of logs) map.set(l.date, l);
    return map;
  }, [logs]);

  // 12 weeks = 84 days
  const days = useMemo(() => {
    const list: Array<{ date: string; log?: DailyActivityLog }> = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 83; i >= 0; i -= 1) {
      const dt = new Date(today);
      dt.setDate(today.getDate() - i);
      const key = toDateStr(dt);
      list.push({ date: key, log: byDate.get(key) });
    }
    return list;
  }, [byDate]);

  const limitBreakDays = logs.filter((l) => l.limitBreak).length;
  const activeDays = logs.filter((l) => l.totalSp > 0).length;

  const getCellClass = (log?: DailyActivityLog) => {
    if (!log || log.totalSp <= 0) return 'bg-slate-900 border-slate-800/90';
    if (log.limitBreak) {
      return 'bg-amber-400 border-amber-200 shadow-[0_0_10px_rgba(245,158,11,0.7)]';
    }
    const ratio = log.totalSp / Math.max(1, dailyTargetSp);
    if (ratio >= 1) return 'bg-emerald-400 border-emerald-200';
    if (ratio >= 0.5) return 'bg-cyan-400/80 border-cyan-300/60';
    return 'bg-cyan-800/90 border-cyan-600/50';
  };

  return (
    <section className="hud-panel space-y-4 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold text-white">
            Biểu Đồ Nhiệt Học Tập 84 Ngày (GitHub Heatmap)
          </h2>
          <p className="text-xs text-slate-400">
            Ngày đạt <strong className="text-amber-300">Limit Break ≥ 160% SP</strong> sẽ phát sáng Vàng Kim.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="rounded bg-slate-900 px-2.5 py-1 font-mono text-slate-300">
            Ngày học: <strong className="text-white">{activeDays}</strong>
          </span>
          <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2.5 py-1 font-mono text-amber-200 ring-1 ring-amber-400/35">
            <Flame className="h-3 w-3" /> Limit Break: <strong>{limitBreakDays}</strong>
          </span>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div id="activity-heatmap-grid" className="grid w-max grid-flow-col grid-rows-7 gap-1.5">
          {days.map((item) => (
            <button
              key={item.date}
              type="button"
              onMouseEnter={() => setHovered(item)}
              onMouseLeave={() => setHovered(null)}
              aria-label={`${item.date}: ${item.log?.totalSp || 0} SP`}
              className={`h-4 w-4 rounded-[4px] border transition-transform hover:scale-125 ${getCellClass(item.log)}`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-400">
        <div>
          {hovered ? (
            <span className="font-mono text-slate-200">
              {hovered.date}: <strong className="text-cyan-300">{hovered.log?.totalSp || 0} SP</strong> ·{' '}
              {hovered.log?.expEarned || 0} EXP · {hovered.log?.minutesStudied || 0}p
              {hovered.log?.limitBreak && <strong className="ml-1.5 text-amber-300">★ LIMIT BREAK</strong>}
            </span>
          ) : (
            'Rê chuột vào từng ô ngày để xem chi tiết SP và EXP.'
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <span>Ít</span>
          <span className="h-3 w-3 rounded-[3px] border border-slate-800 bg-slate-900" />
          <span className="h-3 w-3 rounded-[3px] bg-cyan-800" />
          <span className="h-3 w-3 rounded-[3px] bg-cyan-400/80" />
          <span className="h-3 w-3 rounded-[3px] bg-emerald-400" />
          <span className="h-3 w-3 rounded-[3px] bg-amber-400 shadow-[0_0_6px_rgba(245,158,11,0.7)]" />
          <span>160%+</span>
        </div>
      </div>
    </section>
  );
}
