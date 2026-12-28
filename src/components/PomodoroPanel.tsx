import { Check, Flame, Pause, Play, RotateCcw, Zap } from 'lucide-react';
import { getAllSubjects } from '../data/subjects';
import { useStudyStore } from '../store/useStudyStore';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function PomodoroPanel() {
  const customSubjects = useStudyStore((s) => s.customSubjects);
  const timerMode = useStudyStore((s) => s.timerMode);
  const timerRunning = useStudyStore((s) => s.timerRunning);
  const timerSubjectId = useStudyStore((s) => s.timerSubjectId);
  const remaining = useStudyStore((s) => s.pomodoroSecondsRemaining);
  const durationMin = useStudyStore((s) => s.pomodoroDurationMinutes);
  const flowElapsed = useStudyStore((s) => s.flowElapsedSeconds);
  const sessionStartedAt = useStudyStore((s) => s.sessionStartedAt);

  const setTimerSubject = useStudyStore((s) => s.setTimerSubject);
  const startTimer = useStudyStore((s) => s.startTimer);
  const pauseTimer = useStudyStore((s) => s.pauseTimer);
  const resetTimer = useStudyStore((s) => s.resetTimer);
  const enterFlowMode = useStudyStore((s) => s.enterFlowMode);
  const finishAndClaim = useStudyStore((s) => s.finishAndClaimSession);

  const subjects = getAllSubjects(customSubjects);
  const isFlow = timerMode === 'flow';
  const progress = isFlow
    ? 100
    : Math.min(100, Math.max(0, ((durationMin * 60 - remaining) / Math.max(1, durationMin * 60)) * 100));

  const displayTime = isFlow ? formatClock(flowElapsed) : formatClock(remaining);
  const hasProgress = Boolean(sessionStartedAt) || (isFlow ? flowElapsed > 0 : remaining < durationMin * 60);

  return (
    <div
      className={`hud-panel overflow-hidden p-5 transition-colors ${
        isFlow ? 'border-amber-400/50 shadow-hud-gold' : ''
      }`}
    >
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              isFlow
                ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                : 'bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/30'
            }`}
          >
            {isFlow ? <Flame className="h-4 w-4" /> : <Zap className="h-4 w-4" />}
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-white">
              {isFlow ? 'Chế Độ Quá Tải (Flow Mode)' : `Phiên Tập Trung ${durationMin}p`}
            </h3>
            <p className="text-[11px] text-slate-400">
              {isFlow ? 'Đếm xuôi không giới hạn · +20 EXP thưởng' : 'Nhịp Pomodoro chuẩn khoa học'}
            </p>
          </div>
        </div>
        <span
          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider ${
            timerRunning
              ? isFlow
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-cyan-500/20 text-cyan-300'
              : 'bg-slate-800 text-slate-400'
          }`}
        >
          {timerRunning ? (isFlow ? 'FLOW' : 'ĐANG CHẠY') : 'TẠM DỪNG'}
        </span>
      </div>

      <select
        value={timerSubjectId}
        onChange={(e) => setTimerSubject(e.target.value)}
        aria-label="Chọn môn học cho phiên tập trung"
        className="hud-input mb-4 py-2 text-xs"
      >
        {subjects.map((s) => (
          <option key={s.id} value={s.id}>
            {s.code} — {s.name}
          </option>
        ))}
      </select>

      <div className="mb-4 rounded-xl border border-slate-800/80 bg-slate-950/75 p-5 text-center">
        <div
          className={`font-mono text-5xl font-semibold tracking-wider ${
            isFlow ? 'text-amber-300' : 'text-white'
          }`}
        >
          {displayTime}
        </div>
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isFlow
                ? 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500'
                : 'bg-gradient-to-r from-cyan-500 to-sky-300'
            }`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        {timerRunning ? (
          <button type="button" onClick={pauseTimer} className="hud-btn-ghost w-full">
            <Pause className="h-4 w-4" />
            Tạm dừng
          </button>
        ) : (
          <button type="button" onClick={startTimer} className="hud-btn-primary w-full">
            <Play className="h-4 w-4" />
            {hasProgress ? 'Tiếp tục' : 'Bắt đầu'}
          </button>
        )}

        {!isFlow ? (
          <button
            type="button"
            onClick={enterFlowMode}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/25"
          >
            <Flame className="h-3.5 w-3.5" />
            Flow Mode
          </button>
        ) : (
          <button
            type="button"
            onClick={finishAndClaim}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500/90 px-3 py-2 text-xs font-semibold text-slate-950 transition-colors hover:bg-emerald-400"
          >
            <Check className="h-4 w-4" />
            Nhận EXP
          </button>
        )}
      </div>

      {hasProgress && (
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={resetTimer}
            className="inline-flex items-center gap-1 text-xs text-slate-400 transition-colors hover:text-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại
          </button>
          {!isFlow && (
            <button
              type="button"
              onClick={finishAndClaim}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-300 transition-colors hover:text-emerald-200"
            >
              <Check className="h-3.5 w-3.5" />
              Hoàn thành sớm &amp; Lưu phiên
            </button>
          )}
        </div>
      )}
    </div>
  );
}
