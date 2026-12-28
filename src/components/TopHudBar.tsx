import {
  Compass,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Lock,
  Sparkles,
  Timer,
} from 'lucide-react';
import {
  calculateDailyProgressPercent,
  expRequiredForLevel,
  getTodayDateString,
} from '../services/statCalculator';
import { getArchivedSubjectIds } from '../data/subjects';
import { useHeroStore } from '../store/useHeroStore';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';

function formatMiniClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function TopHudBar() {
  const route = useSystemStore((s) => s.route);
  const focusMode = useSystemStore((s) => s.focusMode);
  const toggleFocusMode = useSystemStore((s) => s.toggleFocusMode);
  const setRabbitHoleOpen = useSystemStore((s) => s.setRabbitHoleOpen);
  const setRoute = useSystemStore((s) => s.setRoute);
  const settings = useSystemStore((s) => s.settings);

  const profile = useHeroStore((s) => s.profile);

  const timerRunning = useStudyStore((s) => s.timerRunning);
  const timerMode = useStudyStore((s) => s.timerMode);
  const remaining = useStudyStore((s) => s.pomodoroSecondsRemaining);
  const flowElapsed = useStudyStore((s) => s.flowElapsedSeconds);

  const customSubjects = useStudyStore((s) => s.customSubjects);
  const dailyPct = calculateDailyProgressPercent(
    profile,
    getArchivedSubjectIds(customSubjects),
    settings.singleSubjectExamMode
  );
  const expNeeded = expRequiredForLevel(profile.level);
  const expPct = Math.min(100, Math.round((profile.exp / Math.max(1, expNeeded)) * 100));
  const aiLive = settings.aiMode !== 'demo' && settings.geminiApiKey.trim().length > 10;
  const gloryPassActive = profile.gloryPassDate === getTodayDateString();
  const dungeonReady = dailyPct >= 100 || gloryPassActive || settings.devPreview3D;

  const pageTitleMap: Record<string, string> = {
    hub: 'Trung Tâm Điều Khiển',
    subject: 'Không Gian Học Tập 4 Tầng',
    status: 'Bảng Trạng Thái Anh Hùng',
    reality: 'Khế Ước Hiện Thực — Di Sản HK1 & Điểm Thật',
    dungeon: 'Khế Ước & Hầm Ngục 3D',
    settings: 'Cài Đặt Hệ Thống',
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 bg-[#0D1322]/75 px-6 backdrop-blur-xl">
      <div className="flex items-center gap-4">
        <div className="font-display text-sm font-semibold tracking-wide text-white">
          {pageTitleMap[route] || 'NEXUS AWAKENING'}
        </div>

        {/* Mini live timer */}
        {timerRunning && (
          <button
            type="button"
            onClick={() => setRoute('hub')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-xs font-semibold transition-colors ${
              timerMode === 'flow'
                ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                : 'bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-400/30'
            }`}
          >
            {timerMode === 'flow' ? <Flame className="h-3.5 w-3.5" /> : <Timer className="h-3.5 w-3.5" />}
            {timerMode === 'flow' ? `FLOW ${formatMiniClock(flowElapsed)}` : formatMiniClock(remaining)}
          </button>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        {/* AI mode status */}
        <button
          type="button"
          onClick={() => setRoute('settings')}
          className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition-colors xl:inline-flex ${
            aiLive
              ? 'bg-emerald-500/12 text-emerald-300 ring-1 ring-emerald-400/30'
              : 'bg-slate-800/80 text-slate-300 ring-1 ring-slate-700'
          }`}
        >
          <Sparkles className="h-3 w-3" />
          {aiLive ? 'Gemini Live' : 'Demo Thông minh'}
        </button>

        {/* Dungeon key indicator */}
        <button
          type="button"
          onClick={() => setRoute('dungeon')}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-semibold transition-colors ${
            profile.limitBreakTriggeredToday
              ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/45'
              : dungeonReady
              ? 'bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/35'
              : 'bg-slate-800/80 text-slate-300 ring-1 ring-slate-700'
          }`}
        >
          {profile.limitBreakTriggeredToday ? (
            <Flame className="h-3 w-3 text-amber-300" />
          ) : dungeonReady ? (
            <KeyRound className="h-3 w-3 text-emerald-300" />
          ) : (
            <Lock className="h-3 w-3 text-slate-400" />
          )}
          {profile.limitBreakTriggeredToday ? 'LIMIT BREAK' : `${dailyPct}%`}
        </button>

        {/* Rabbit-hole button */}
        <button
          id="btn-open-rabbit-hole"
          type="button"
          onClick={() => setRabbitHoleOpen(true)}
          className="hud-btn-ghost py-1.5 text-xs"
          title="Mở Bãi Đậu Hố Thỏ (Ctrl + K)"
        >
          <Compass className="h-3.5 w-3.5 text-violet-300" />
          <span className="hidden lg:inline">Hố Thỏ</span>
          <kbd className="rounded border border-slate-700 bg-slate-950 px-1 py-0.5 font-mono text-[10px] text-slate-400">
            Ctrl+K
          </kbd>
        </button>

        {/* Focus mode toggle */}
        <button
          id="btn-toggle-focus-mode"
          type="button"
          onClick={toggleFocusMode}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
            focusMode
              ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
              : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-600 hover:text-white'
          }`}
          title="Chế độ Tĩnh Lặng (Ctrl + Shift + F)"
        >
          {focusMode ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {focusMode ? 'Thoát Tĩnh Lặng' : 'Tĩnh Lặng'}
        </button>

        {/* Mini hero level pill */}
        <button
          type="button"
          onClick={() => setRoute('status')}
          className="flex items-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1 transition-colors hover:border-cyan-400/40"
        >
          <span className="font-mono text-[11px] font-bold text-cyan-300">
            LV.{profile.level}
          </span>
          <div className="h-1.5 w-14 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-violet-400 transition-all"
              style={{ width: `${expPct}%` }}
            />
          </div>
        </button>
      </div>
    </header>
  );
}
