import { KeyRound, Lock, Settings, ShieldAlert, Swords } from 'lucide-react';
import { getActiveSubjects, getArchivedSubjectIds } from '../data/subjects';
import {
  evaluateDailySpProgress,
  getDungeonBudgetMinutes,
} from '../utils/progressionEngine';
import { useHeroStore } from '../store/useHeroStore';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';
import { RichContent } from '../components/RichContent';

export function DungeonPlaceholderPage() {
  const profile = useHeroStore((s) => s.profile);
  const settings = useSystemStore((s) => s.settings);
  const setRoute = useSystemStore((s) => s.setRoute);
  const customSubjects = useStudyStore((s) => s.customSubjects);

  const subjects = getActiveSubjects(customSubjects);
  const spEval = evaluateDailySpProgress({
    todaySpBySubject: profile.todaySpBySubject || {},
    dailyTargetSp: settings.dailyTargetSp || profile.dailyTargetSp || 100,
    singleSubjectExamMode: settings.singleSubjectExamMode,
    archivedSubjectIds: getArchivedSubjectIds(customSubjects),
    fallbackTotalSp: profile.todaySp || 0,
  });
  const dailyPct = spEval.progressPercent;
  const budgetMin = getDungeonBudgetMinutes(spEval.unlockedDungeon, profile.limitBreakTriggeredToday);
  const isUnlocked = spEval.unlockedDungeon || settings.devPreview3D;

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-6">
      <section className={`hud-panel hud-bracket p-6 ${isUnlocked ? 'border-emerald-400/40' : 'border-rose-400/35'}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ${
                isUnlocked
                  ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/40'
                  : 'bg-rose-500/15 text-rose-300 ring-rose-400/40'
              }`}
            >
              {isUnlocked ? <KeyRound className="h-7 w-7" /> : <Lock className="h-7 w-7" />}
            </div>
            <div>
              <div className="font-mono text-xs font-bold uppercase tracking-wider text-slate-400">
                Khế Ước Kỷ Luật Hệ Thống
              </div>
              <h1 className="font-display text-2xl font-bold text-white">
                {isUnlocked
                  ? settings.devPreview3D && !spEval.unlockedDungeon
                    ? 'Cổng Hầm Ngục Đang Mở (Dev Preview 3D)'
                    : `Chìa Khóa Hầm Ngục Đã Kích Hoạt (${budgetMin} phút)`
                  : 'Cổng Hầm Ngục Đang Bị Khóa (0 phút)'}
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Tiến độ chỉ tiêu ngày hiện tại:{' '}
                <strong className="font-mono text-cyan-300">{dailyPct}%</strong> ({spEval.rawActiveSp}/{spEval.dailyTargetSp} SP · Quỹ 0 / 15 / 20 phút).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setRoute('settings')}
            className="hud-btn-ghost text-xs"
          >
            <Settings className="h-4 w-4" />
            Quản lý Dev Preview 3D
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {subjects.map((subj) => (
          <div key={subj.id} className="hud-panel space-y-3 p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-mono text-[10px] font-bold uppercase tracking-wider" style={{ color: subj.accentColor }}>
                  Tầng Hầm Ngục · {subj.code}
                </div>
                <h2 className="font-display text-lg font-bold text-white">{subj.boss.name}</h2>
                <div className="text-xs text-slate-400">{subj.boss.title}</div>
              </div>
              <div className="rounded-lg bg-rose-500/15 px-2.5 py-1 font-mono text-xs font-bold text-rose-300 ring-1 ring-rose-400/30">
                HP {subj.boss.maxHp}
              </div>
            </div>
            <RichContent content={subj.boss.lore} className="text-xs leading-relaxed text-slate-300" />
            <div className="flex flex-wrap gap-2 pt-1">
              {subj.boss.attacks.map((atk) => (
                <span
                  key={atk.id}
                  className="inline-flex items-center gap-1 rounded bg-slate-900 px-2 py-1 font-mono text-[10px] text-slate-300 ring-1 ring-slate-800"
                >
                  <Swords className="h-3 w-3 text-rose-400" />
                  {atk.name} (P{atk.phase})
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-amber-400/30 bg-amber-500/8 p-4 text-xs leading-relaxed text-amber-100">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
        <span>
          <strong>Đấu Trường 3D Thực Thụ (Three.js / React Three Fiber)</strong> với điều khiển{' '}
          <code className="font-mono">WASD</code> + <code className="font-mono">Space Dash</code> + Combo + 4 Kỹ năng học thuật (<code className="font-mono">1-4</code>), Boss 2 Phase có vùng cảnh báo AoE đỏ, Camera Shake, Floating Damage Numbers và âm thanh Web Audio sẽ được dựng hoàn chỉnh ở <strong>Giai đoạn 4</strong>.
        </span>
      </div>
    </div>
  );
}
