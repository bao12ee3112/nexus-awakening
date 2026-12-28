import {
  Archive,
  ArrowRight,
  Award,
  CheckCircle2,
  CloudFog,
  Compass,
  Flame,
  KeyRound,
  Lock,
  Plus,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import {
  getActiveSubjects,
  getArchivedSubjectIds,
  getArchivedSubjects,
} from '../data/subjects';
import { nodeProgressKey } from '../db/database';
import {
  calculateCombatStats,
  checkProfileGoldenAura,
  expRequiredForLevel,
  getTodayDateString,
} from '../services/statCalculator';
import {
  evaluateDailySpProgress,
  getDungeonBudgetMinutes,
  getEffectiveCoreStats,
  getSubjectDecayFogStatus,
} from '../utils/progressionEngine';
import { useHeroStore } from '../store/useHeroStore';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';
import { PomodoroPanel } from '../components/PomodoroPanel';
import { SubjectIcon } from '../components/SubjectIcon';

export function CommandHubPage() {
  const openSubject = useSystemStore((s) => s.openSubject);
  const setRoute = useSystemStore((s) => s.setRoute);
  const setCreateSubjectModalOpen = useSystemStore((s) => s.setCreateSubjectModalOpen);
  const setRabbitHoleOpen = useSystemStore((s) => s.setRabbitHoleOpen);
  const settings = useSystemStore((s) => s.settings);

  const profile = useHeroStore((s) => s.profile);
  const dailyQuests = useHeroStore((s) => s.dailyQuests);
  const claimQuest = useHeroStore((s) => s.claimQuest);

  const customSubjects = useStudyStore((s) => s.customSubjects);
  const nodeProgressMap = useStudyStore((s) => s.nodeProgressMap);
  const rabbitHoles = useStudyStore((s) => s.rabbitHoles);
  const deleteCustomSubject = useStudyStore((s) => s.deleteCustomSubject);

  const activeSubjects = getActiveSubjects(customSubjects);
  const archivedSubjects = getArchivedSubjects(customSubjects);
  const archivedIds = getArchivedSubjectIds(customSubjects);

  const dailyTargetSp = settings.dailyTargetSp || profile.dailyTargetSp || 100;
  const spEval = evaluateDailySpProgress({
    todaySpBySubject: profile.todaySpBySubject || {},
    dailyTargetSp,
    singleSubjectExamMode: settings.singleSubjectExamMode,
    archivedSubjectIds: archivedIds,
    fallbackTotalSp: profile.todaySp || 0,
  });

  const goldenAuraActive = checkProfileGoldenAura(profile);
  const visualPct = Math.min(100, (spEval.effectiveSp / Math.max(1, spEval.limitBreakSp)) * 100);
  const expNeeded = expRequiredForLevel(profile.level);
  const expPct = Math.min(100, Math.round((profile.exp / Math.max(1, expNeeded)) * 100));
  const effectiveCore = getEffectiveCoreStats(profile);
  const combat = calculateCombatStats(
    effectiveCore,
    profile.level,
    goldenAuraActive,
    profile.legacyCombatFlatBonus
  );

  const gloryPassActive = profile.gloryPassDate === getTodayDateString();
  const dungeonMinutesTotal = getDungeonBudgetMinutes(
    spEval.unlockedDungeon || gloryPassActive,
    profile.limitBreakTriggeredToday
  );
  const dungeonMinutesUsed = Math.round(profile.dungeonSecondsUsedToday / 60);
  const dungeonMinutesLeft = Math.max(0, dungeonMinutesTotal - dungeonMinutesUsed);
  const dungeonUnlocked = spEval.unlockedDungeon || gloryPassActive || settings.devPreview3D;

  const recentParked = rabbitHoles.filter((r) => r.status === 'parked').slice(0, 3);

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-6">
      {/* Hero Status Banner */}
      <section
        className={`hud-panel-glow hud-bracket relative overflow-hidden p-6 ${
          goldenAuraActive ? 'border-amber-400/70 shadow-hud-gold' : ''
        }`}
      >
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-center">
          {/* Left: Hero Identity & EXP */}
          <div className="space-y-3 xl:col-span-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-cyan-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-300 ring-1 ring-cyan-400/30">
                LV.{profile.level} · {profile.activeTitle}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/12 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300 ring-1 ring-amber-400/30">
                <Flame className="h-3 w-3" />
                {profile.streakDays} ngày
              </span>
              {goldenAuraActive && (
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/25 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-200 ring-1 ring-amber-300/60">
                  LIMIT BREAK · x2 EXP
                </span>
              )}
              {spEval.multiSubjectBonusLabel && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/35">
                  {spEval.multiSubjectBonusLabel}
                </span>
              )}
              {profile.scholarshipTitle && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/18 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200 ring-1 ring-emerald-400/40">
                  <Award className="h-3 w-3" /> {profile.scholarshipTitle} (+{Math.round((profile.scholarshipExpBonus || 0) * 100)}% EXP)
                </span>
              )}
              {(profile.realLifeBadges || []).map((badge) => (
                <span
                  key={badge}
                  className="inline-flex items-center gap-1 rounded-md bg-fuchsia-500/18 px-2 py-0.5 font-mono text-[10px] font-bold text-fuchsia-200 ring-1 ring-fuchsia-400/40"
                >
                  <Sparkles className="h-3 w-3" /> {badge}
                </span>
              ))}
            </div>

            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-white">
                {profile.name}
              </h1>
              <p className="mt-0.5 text-sm text-slate-400">
                Sức mạnh:{' '}
                <span className="font-mono font-semibold text-cyan-300">
                  {combat.combatPower.toLocaleString('vi-VN')} CP
                </span>{' '}
                · Tổng SP:{' '}
                <span className="font-mono font-semibold text-amber-300">
                  {profile.sp ?? 0}
                </span>{' '}
                · Học kỳ: <span className="font-semibold text-slate-200">HK2 HCMUT</span>
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-300">Thanh EXP Cấp độ</span>
                <span className="font-mono text-cyan-300">
                  {profile.exp} / {expNeeded} ({expPct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-sky-400 to-violet-400 transition-all duration-500"
                  style={{ width: `${expPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* Middle: Daily SP Target 0 -> 100 -> 160% Limit Break */}
          <div className="space-y-3 border-t border-slate-800/80 pt-4 xl:col-span-4 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Chỉ Tiêu SP Hôm Nay ({dailyTargetSp} → {spEval.limitBreakSp} SP)
              </span>
              <span
                className={`font-mono text-sm font-bold ${
                  spEval.limitBreakReached
                    ? 'text-amber-300'
                    : spEval.unlockedDungeon
                    ? 'text-emerald-300'
                    : 'text-cyan-300'
                }`}
              >
                {spEval.progressPercent}%
              </span>
            </div>

            <div className="relative pt-1">
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    spEval.limitBreakReached
                      ? 'bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-400'
                      : spEval.unlockedDungeon
                      ? 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                      : 'bg-gradient-to-r from-cyan-500 to-sky-400'
                  }`}
                  style={{ width: `${visualPct}%` }}
                />
              </div>
              <div
                className="absolute top-0 h-5 w-0.5 bg-emerald-300/90"
                style={{ left: '62.5%' }}
                title={`Mốc 100% (${dailyTargetSp} SP): Mở Khóa Hầm Ngục 3D`}
              />
              <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span>0 SP</span>
                <span className="text-emerald-300" style={{ marginLeft: '24%' }}>
                  {dailyTargetSp} SP (Mở Cổng)
                </span>
                <span className="text-amber-300">{spEval.limitBreakSp} SP (160%)</span>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              {settings.singleSubjectExamMode ? (
                <span className="font-semibold text-amber-300">
                  Đang bật "Ôn Thi 1 Môn" (không trần 70%).
                </span>
              ) : (
                <>
                  Trần mỗi môn để mở khóa: <strong className="font-mono text-slate-200">{spEval.capPerSubject} SP</strong> (70%) · Thực học: <strong className="font-mono text-cyan-300">{spEval.rawActiveSp} SP</strong>.
                </>
              )}
            </p>
          </div>

          {/* Right: 3D Dungeon Time Budget 0 / 15 / 20p */}
          <div className="border-t border-slate-800/80 pt-4 xl:col-span-3 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Quỹ Hầm Ngục 3D
                </span>
                {dungeonUnlocked ? (
                  <KeyRound className="h-4 w-4 text-emerald-300" />
                ) : (
                  <Lock className="h-4 w-4 text-slate-500" />
                )}
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-bold text-white">
                  {dungeonMinutesLeft}
                </span>
                <span className="text-xs text-slate-400">/ {dungeonMinutesTotal} phút (0/15/20p)</span>
              </div>
              <div className="mt-2 flex items-center gap-1.5 text-[11px]">
                {gloryPassActive && !spEval.unlockedDungeon ? (
                  <span className="font-medium text-fuchsia-300">
                    Đang mở 15p bằng Ấn Ký Vinh Quang (Ăn mừng)
                  </span>
                ) : settings.devPreview3D && !spEval.unlockedDungeon ? (
                  <span className="font-medium text-amber-300">
                    Đang bật Dev Preview 3D trong Cài đặt
                  </span>
                ) : spEval.limitBreakReached ? (
                  <span className="font-medium text-amber-300">
                    Đã mở +5p Limit Break (tối đa 20p/ngày)
                  </span>
                ) : spEval.unlockedDungeon ? (
                  <span className="font-medium text-emerald-300">
                    Đã mở 15p · Đạt {spEval.limitBreakSp} SP để +5p
                  </span>
                ) : (
                  <span className="text-slate-400">
                    Cần thêm <strong className="font-mono text-cyan-300">{Math.max(0, dailyTargetSp - spEval.cappedUnlockSp)} SP</strong> hợp lệ
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 12-column desktop layout */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 8 cols: Active HK2 Subject Grid + Di Sản HK1 + Rabbit-hole preview */}
        <div className="space-y-6 xl:col-span-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Môn Học Đang Hoạt Động — HK2 HCMUT ({activeSubjects.length})
              </h2>
              <p className="text-xs text-slate-400">
                4 môn chủ lực: PH1005 · MT1005 · MT1007 · ME1007 (học đa môn để nhận +15% đến +25% EXP).
              </p>
            </div>
            <button
              id="btn-create-subject-top"
              type="button"
              onClick={() => setCreateSubjectModalOpen(true)}
              className="hud-btn-primary py-2 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Gọi AI / Tạo Môn Mới
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {activeSubjects.map((subject) => {
              const totalNodes = subject.nodes.length;
              const masteredCount = subject.nodes.filter(
                (n) => nodeProgressMap[nodeProgressKey(subject.id, n.id)]?.status === 'mastered'
              ).length;
              const learningCount = subject.nodes.filter(
                (n) => nodeProgressMap[nodeProgressKey(subject.id, n.id)]?.status === 'learning'
              ).length;
              const masteryPct =
                totalNodes > 0 ? Math.round(((masteredCount + learningCount * 0.35) / totalNodes) * 100) : 0;

              const todaySubjectSp = profile.todaySpBySubject?.[subject.id] || 0;
              const isCapped = spEval.cappedSubjectIds.includes(subject.id);
              const fog = getSubjectDecayFogStatus(profile.subjectLastStudied?.[subject.id], false);

              return (
                <article
                  key={subject.id}
                  className="hud-panel group flex flex-col justify-between p-5 transition-all hover:border-slate-600/80"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1"
                          style={{
                            backgroundColor: `${subject.accentColor}1f`,
                            color: subject.accentColor,
                            boxShadow: `inset 0 0 0 1px ${subject.accentColor}40`,
                          }}
                        >
                          <SubjectIcon name={subject.iconName} className="h-5 w-5" />
                        </div>
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-cyan-200">
                              {subject.code}
                            </span>
                            <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                              {subject.semester || 'HK2'}
                            </span>
                            {todaySubjectSp > 0 && (
                              <span
                                className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold ${
                                  isCapped
                                    ? 'bg-amber-500/20 text-amber-200'
                                    : 'bg-emerald-500/15 text-emerald-300'
                                }`}
                              >
                                +{todaySubjectSp} SP{isCapped ? ' (Trần 70%)' : ''}
                              </span>
                            )}
                          </div>
                          <h3 className="font-display text-base font-bold text-white transition-colors group-hover:text-cyan-200">
                            {subject.name}
                          </h3>
                        </div>
                      </div>
                      {subject.isCustom && (
                        <button
                          type="button"
                          onClick={() => deleteCustomSubject(subject.id)}
                          title="Xóa môn tùy chỉnh"
                          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>

                    {fog.inFog && (
                      <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg border border-violet-400/35 bg-violet-500/12 px-2.5 py-1 text-[11px] font-medium text-violet-200">
                        <CloudFog className="h-3.5 w-3.5" />
                        Sương Mù Suy Giảm ({fog.daysIdle} ngày nghỉ) · x1.25 EXP
                      </div>
                    )}

                    <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-400">
                      {subject.description}
                    </p>

                    {/* Mastery bar */}
                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">
                          Làm chủ: <strong className="text-slate-200">{masteredCount}/{totalNodes}</strong> node
                        </span>
                        <span className="font-mono font-semibold" style={{ color: subject.accentColor }}>
                          {masteryPct}%
                        </span>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${masteryPct}%`,
                            backgroundColor: subject.accentColor,
                          }}
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Swords className="h-3.5 w-3.5 text-rose-400" />
                        Boss: <span className="text-slate-200">{subject.boss.name}</span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Shield className="h-3.5 w-3.5 text-cyan-400" />
                        {subject.skills.length} Kỹ năng
                      </span>
                    </div>
                  </div>

                  <button
                    id={`open-subject-${subject.id}`}
                    type="button"
                    onClick={() => openSubject(subject.id)}
                    className="hud-btn-ghost mt-5 w-full justify-between"
                  >
                    <span>Vào Không Gian 4 Tầng</span>
                    <ArrowRight className="h-4 w-4 text-cyan-300 transition-transform group-hover:translate-x-0.5" />
                  </button>
                </article>
              );
            })}

            {/* Add Subject Card */}
            <button
              type="button"
              onClick={() => setCreateSubjectModalOpen(true)}
              className="group flex min-h-[210px] flex-col items-center justify-center gap-3 rounded-[14px] border border-dashed border-slate-700/90 bg-slate-900/30 p-6 text-center transition-all hover:border-cyan-400/55 hover:bg-cyan-500/5"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-800 text-cyan-300 transition-transform group-hover:scale-105 group-hover:bg-cyan-500/20">
                <Plus className="h-6 w-6" />
              </div>
              <div>
                <div className="font-display text-sm font-bold text-white">
                  Gọi AI / Thêm Môn Học Mới
                </div>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  Dán đề cương môn học hoặc nạp file JSON chuẩn Subject Registry.
                </p>
              </div>
            </button>
          </div>

          {/* Legacy Archive: Di Sản HK1 */}
          {archivedSubjects.length > 0 && (
            <section id="legacy-hk1-section" className="hud-panel space-y-3 border-slate-800/80 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Archive className="h-4 w-4 text-amber-300" />
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-100">
                      Di Sản HK1 ({archivedSubjects.length} môn đã lưu trữ)
                    </h3>
                    <span className="font-mono text-[10px] text-slate-500">
                      archived: true · Không tính chỉ tiêu ngày &amp; không báo Sương Mù
                    </span>
                  </div>
                </div>
                <button
                  id="btn-open-reality-from-hub"
                  type="button"
                  onClick={() => setRoute('reality')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200 transition-colors hover:bg-amber-500/25"
                >
                  <ScrollText className="h-3.5 w-3.5" />
                  Khế Ước Hiện Thực · Thánh Vật &amp; Điểm Thật
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {archivedSubjects.map((subj) => {
                  const masteredCount = subj.nodes.filter(
                    (n) => nodeProgressMap[nodeProgressKey(subj.id, n.id)]?.status === 'mastered'
                  ).length;
                  return (
                    <button
                      key={subj.id}
                      id={`open-subject-${subj.id}`}
                      type="button"
                      onClick={() => openSubject(subj.id)}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3 text-left transition-colors hover:border-slate-600"
                    >
                      <div className="flex items-center gap-3">
                        <SubjectIcon name={subj.iconName} className="h-4 w-4 text-slate-400" />
                        <div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {subj.code} · {masteredCount}/{subj.nodes.length} node nền tảng
                          </div>
                          <div className="text-xs font-semibold text-slate-200">{subj.name}</div>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Parked Rabbit-Hole Preview */}
          <section className="hud-panel p-5">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-violet-300" />
                <h3 className="font-display text-sm font-bold text-white">
                  Ẩn Nhiệm Vụ Gần Đây (Bãi Đậu Hố Thỏ)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setRabbitHoleOpen(true)}
                className="text-xs font-medium text-cyan-300 transition-colors hover:text-cyan-200"
              >
                Mở toàn bộ (Ctrl+K) →
              </button>
            </div>
            {recentParked.length === 0 ? (
              <p className="text-xs text-slate-400">
                Nhấn <kbd className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-[10px]">Ctrl + K</kbd> bất cứ lúc nào để cất nhanh ý tưởng ngoài lề!
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                {recentParked.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRabbitHoleOpen(true)}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-left transition-colors hover:border-violet-400/40"
                  >
                    <div className="line-clamp-1 text-xs font-semibold text-slate-100">
                      {item.title}
                    </div>
                    <p className="mt-1 line-clamp-1 text-[11px] text-slate-400">
                      {item.detail || 'Chờ khám phá sau giờ học'}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right 4 cols: Pomodoro + Daily Quests */}
        <div className="space-y-6 xl:col-span-4">
          <PomodoroPanel />

          <section className="hud-panel p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-bold text-white">
                  Nhiệm Vụ Hằng Ngày
                </h3>
                <p className="text-[11px] text-slate-400">
                  Mục tiêu nhỏ giữ nhịp Streak &amp; cộng EXP thưởng
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-cyan-300">
                {dailyQuests.filter((q) => q.claimed).length}/{dailyQuests.length}
              </span>
            </div>

            <div className="space-y-3">
              {dailyQuests.map((quest) => {
                const pct = Math.min(100, Math.round((quest.progress / Math.max(1, quest.target)) * 100));
                return (
                  <div
                    key={quest.id}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      quest.claimed
                        ? 'border-emerald-500/25 bg-emerald-500/5 opacity-75'
                        : quest.completed
                        ? 'border-cyan-400/45 bg-cyan-500/8'
                        : 'border-slate-800 bg-slate-950/55'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                          {quest.claimed && <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />}
                          <span className={quest.claimed ? 'line-through text-slate-400' : ''}>
                            {quest.title}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                          {quest.description}
                        </p>
                      </div>
                      <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                        +{quest.expReward}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900">
                        <div
                          className={`h-full rounded-full transition-all ${
                            quest.completed ? 'bg-emerald-400' : 'bg-cyan-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {quest.completed && !quest.claimed ? (
                        <button
                          type="button"
                          onClick={() => claimQuest(quest.id)}
                          className="rounded-md bg-cyan-400 px-2.5 py-1 text-[11px] font-bold text-slate-950 transition-colors hover:bg-cyan-300"
                        >
                          Nhận thưởng
                        </button>
                      ) : (
                        <span className="font-mono text-[10px] text-slate-400">
                          {quest.progress}/{quest.target}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
