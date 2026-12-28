import { BLOOM_LEVEL_META, type BloomLevel, type QuizAttemptRecord, type SubjectDefinition } from '../../types';

interface BloomMasteryMatrixProps {
  activeSubjects: SubjectDefinition[];
  quizAttempts: QuizAttemptRecord[];
  onOpenSubjectBloom: (subjectId: string) => void;
}

export function BloomMasteryMatrix({
  activeSubjects,
  quizAttempts,
  onOpenSubjectBloom,
}: BloomMasteryMatrixProps) {
  const levels: BloomLevel[] = [1, 2, 3, 4, 5, 6];

  const getCell = (subjectId: string, level: BloomLevel) => {
    let correct = 0;
    let total = 0;
    for (const att of quizAttempts) {
      if (att.subjectId !== subjectId) continue;
      const b = att.bloomBreakdown?.[level];
      if (b) {
        correct += b.correct;
        total += b.total;
      }
    }
    if (total === 0) return { pct: null as number | null, text: '—', bg: 'bg-slate-900/70 text-slate-500 border-slate-800' };
    const pct = Math.round((correct / total) * 100);
    if (pct >= 80) return { pct, text: `${pct}%`, bg: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40' };
    if (pct >= 50) return { pct, text: `${pct}%`, bg: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/40' };
    return { pct, text: `${pct}%`, bg: 'bg-rose-500/20 text-rose-200 border-rose-400/40' };
  };

  return (
    <section className="hud-panel space-y-4 p-6">
      <div>
        <h2 className="font-display text-base font-bold text-white">
          Ma Trận Làm Chủ Thang Bloom — 4 Môn HK2 HCMUT
        </h2>
        <p className="text-xs text-slate-400">
          Nhấn vào bất kỳ môn nào để nhảy thẳng tới Lò Rèn Bloom tương ứng.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table id="bloom-mastery-matrix" className="w-full min-w-[600px] border-separate border-spacing-1.5 text-xs">
          <thead>
            <tr>
              <th className="px-2 py-1.5 text-left font-mono text-[10px] uppercase text-slate-400">
                Môn HK2
              </th>
              {levels.map((lvl) => (
                <th
                  key={lvl}
                  className="px-2 py-1.5 text-center font-mono text-[10px] uppercase"
                  style={{ color: BLOOM_LEVEL_META[lvl].color }}
                >
                  B{lvl} · {BLOOM_LEVEL_META[lvl].shortLabel}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {activeSubjects.map((subj) => (
              <tr key={subj.id}>
                <td className="pr-2">
                  <button
                    type="button"
                    onClick={() => onOpenSubjectBloom(subj.id)}
                    className="flex w-full items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-left transition-colors hover:border-cyan-400/45"
                  >
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: subj.accentColor }} />
                    <span className="min-w-0">
                      <span className="block font-mono text-[10px] font-bold text-slate-400">{subj.code}</span>
                      <span className="block truncate text-xs font-semibold text-white">{subj.name}</span>
                    </span>
                  </button>
                </td>
                {levels.map((lvl) => {
                  const cell = getCell(subj.id, lvl);
                  return (
                    <td key={lvl} className="text-center">
                      <button
                        type="button"
                        onClick={() => onOpenSubjectBloom(subj.id)}
                        className={`w-full rounded-lg border py-2.5 font-mono text-xs font-bold transition-colors hover:brightness-125 ${cell.bg}`}
                      >
                        {cell.text}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
