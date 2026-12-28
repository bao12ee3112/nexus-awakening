import { useMemo } from 'react';
import { Award, Flame, KeyRound, Lock, ScrollText, Sparkles, Timer } from 'lucide-react';
import { getActiveSubjects, getArchivedSubjectIds } from '../data/subjects';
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
  getStreakMultiplier,
  getSubjectDecayFogStatus,
} from '../utils/progressionEngine';
import { useHeroStore } from '../store/useHeroStore';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';
import { ActivityHeatmap } from '../components/analytics/ActivityHeatmap';
import { AiDiagnosisPanel } from '../components/analytics/AiDiagnosisPanel';
import { BloomMasteryMatrix } from '../components/analytics/BloomMasteryMatrix';
import { BlunderTrendChart } from '../components/analytics/BlunderTrendChart';
import { RadarStatsChart } from '../components/analytics/RadarStatsChart';
import { Hero3DShowcase } from '../components/dungeon/Hero3DShowcase';

export function StatusPage() {
  const profile = useHeroStore((s) => s.profile);
  const dailyActivityLogs = useHeroStore((s) => s.dailyActivityLogs);
  const settings = useSystemStore((s) => s.settings);
  const openSubject = useSystemStore((s) => s.openSubject);
  const setRoute = useSystemStore((s) => s.setRoute);

  const customSubjects = useStudyStore((s) => s.customSubjects);
  const nodeProgressMap = useStudyStore((s) => s.nodeProgressMap);
  const quizAttempts = useStudyStore((s) => s.quizAttempts);
  const blunderLogs = useStudyStore((s) => s.blunderLogs);
  const feynmanLogs = useStudyStore((s) => s.feynmanLogs);
  const flashcards = useStudyStore((s) => s.flashcards);

  const activeSubjects = useMemo(() => getActiveSubjects(customSubjects), [customSubjects]);
  const archivedIds = useMemo(() => getArchivedSubjectIds(customSubjects), [customSubjects]);

  const dailyTargetSp = settings.dailyTargetSp || profile.dailyTargetSp || 100;
  const spEval = evaluateDailySpProgress({
    todaySpBySubject: profile.todaySpBySubject || {},
    dailyTargetSp,
    singleSubjectExamMode: settings.singleSubjectExamMode,
    archivedSubjectIds: archivedIds,
    fallbackTotalSp: profile.todaySp || 0,
  });

  const goldenAuraActive = checkProfileGoldenAura(profile);
  const effectiveCoreStats = getEffectiveCoreStats(profile);
  const combatStats = calculateCombatStats(
    effectiveCoreStats,
    profile.level,
    goldenAuraActive,
    profile.legacyCombatFlatBonus
  );
  const equippedWeaponObj = profile.unlockedEquipment.find((e) => e.id === profile.equippedWeapon);
  const expNeeded = expRequiredForLevel(profile.level);
  const expPct = Math.min(100, Math.round((profile.exp / Math.max(1, expNeeded)) * 100));
  const gloryPassActive = profile.gloryPassDate === getTodayDateString();
  const dungeonBudget = getDungeonBudgetMinutes(
    spEval.unlockedDungeon || gloryPassActive,
    profile.limitBreakTriggeredToday
  );
  const streakMult = getStreakMultiplier(profile.streakDays);
  const honorGlowLabel =
    profile.realLifeBadges?.includes('Hạng S Hiện Thực')
      ? 'Hào Quang Vũ Khí Hạng S'
      : profile.realLifeBadges?.includes('Kỹ Sư Mô Phỏng')
      ? 'Ánh Sáng Kỹ Sư Mô Phỏng'
      : profile.realLifeBadges?.includes('Bàn Tay Vàng Phòng Lab')
      ? 'Ánh Sáng Bàn Tay Vàng Lab'
      : null;

  const diagnosisSnapshot = useMemo(() => {
    const blunderTotals = { concept_gap: 0, misread_prompt: 0, careless_error: 0 };
    for (const b of blunderLogs) blunderTotals[b.tag] += 1;

    return {
      heroName: profile.name,
      level: profile.level,
      streakDays: profile.streakDays,
      coreStats: effectiveCoreStats,
      blunderTotals,
      subjectSummaries: activeSubjects.map((s) => {
        const mastered = s.nodes.filter(
          (n) => nodeProgressMap[nodeProgressKey(s.id, n.id)]?.status === 'mastered'
        ).length;
        const fog = getSubjectDecayFogStatus(profile.subjectLastStudied?.[s.id], s.archived);
        return {
          code: s.code,
          name: s.name,
          masteryPct: Math.round((mastered / Math.max(1, s.nodes.length)) * 100),
          todaySp: profile.todaySpBySubject?.[s.id] || 0,
          inFog: fog.inFog,
        };
      }),
      totalQuizAttempts: quizAttempts.length,
      totalFeynmanLogs: feynmanLogs.length,
      totalFlashcards: flashcards.length,
    };
  }, [profile, effectiveCoreStats, activeSubjects, nodeProgressMap, blunderLogs, quizAttempts, feynmanLogs, flashcards]);

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-6">
      {/* Hero Status Card with 3D Interactive Showcase */}
      <section
        className={`hud-panel-glow hud-bracket p-6 ${
          goldenAuraActive ? 'border-amber-400/70 shadow-hud-gold' : ''
        }`}
      >
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-center">
          <div className="flex flex-wrap items-center gap-5 xl:col-span-5">
            <Hero3DShowcase
              weaponName={equippedWeaponObj?.name || 'Bút Thức Tỉnh'}
              weaponGlowColor={equippedWeaponObj?.glowColor || '#00F0FF'}
              secondaryWeaponGlowColor={profile.weaponHonorGlow}
              honorGlowLabel={honorGlowLabel}
              goldenAuraActive={goldenAuraActive}
            />
            <div className="min-w-[180px] flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold uppercase text-cyan-300">
                  LV.{profile.level} · {profile.activeTitle}
                </span>
                {goldenAuraActive && (
                  <span className="inline-flex items-center gap-1 rounded bg-amber-400/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/50">
                    <Sparkles className="h-3 w-3" /> Golden Aura
                  </span>
                )}
              </div>
              <h1 className="truncate font-display text-2xl font-bold text-white">
                {profile.name}
              </h1>

              {/* Scholarship + Real-Life Honor Badges */}
              {(profile.scholarshipTitle || (profile.realLifeBadges && profile.realLifeBadges.length > 0)) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {profile.scholarshipTitle && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/18 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-200 ring-1 ring-emerald-400/40">
                      <Award className="h-3 w-3" /> {profile.scholarshipTitle} (+{Math.round((profile.scholarshipExpBonus || 0) * 100)}% EXP)
                    </span>
                  )}
                  {(profile.realLifeBadges || []).map((badge) => (
                    <span
                      key={badge}
                      className="inline-flex items-center gap-1 rounded-md bg-fuchsia-500/15 px-2 py-0.5 font-mono text-[10px] font-bold text-fuchsia-200 ring-1 ring-fuchsia-400/40"
                    >
                      <Sparkles className="h-2.5 w-2.5" /> {badge}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1 text-amber-300">
                  <Flame className="h-3.5 w-3.5" /> Streak {profile.streakDays} ngày (x{streakMult})
                </span>
                <span>
                  Điểm tiến hóa KN: <strong className="font-mono text-emerald-300">{profile.skillEvolutionPoints}</strong>
                </span>
                <span>
                  Vé Raid: <strong className="font-mono text-amber-300">{profile.raidBossTickets || 0}</strong>
                </span>
                <span>
                  Ấn Ký Vinh Quang: <strong className="font-mono text-fuchsia-300">{profile.glorySeals || 0}</strong>
                </span>
              </div>

              <button
                id="btn-open-reality-from-status"
                type="button"
                onClick={() => setRoute('reality')}
                className="hud-btn-ghost mt-1 py-1.5 text-xs text-amber-200 hover:border-amber-400/50"
              >
                <ScrollText className="h-3.5 w-3.5 text-amber-300" />
                Khế Ước Hiện Thực · Điểm Thật &amp; Di Sản HK1
              </button>
            </div>
          </div>

          {/* EXP & SP bars */}
          <div className="space-y-3 border-t border-slate-800/80 pt-4 xl:col-span-4 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">EXP Cấp {profile.level}</span>
                <span className="font-mono text-cyan-300">
                  {profile.exp} / {expNeeded} ({expPct}%)
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-900">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-violet-400 transition-all"
                  style={{ width: `${expPct}%` }}
                />
              </div>
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-300">SP Hôm nay (Mốc {spEval.limitBreakSp} Limit Break)</span>
                <span className={`font-mono font-bold ${spEval.limitBreakReached ? 'text-amber-300' : 'text-emerald-300'}`}>
                  {spEval.rawActiveSp} / {dailyTargetSp} SP ({spEval.progressPercent}%)
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-900">
                <div
                  className={`h-full rounded-full transition-all ${
                    spEval.limitBreakReached
                      ? 'bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-400'
                      : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                  }`}
                  style={{ width: `${Math.min(100, (spEval.effectiveSp / spEval.limitBreakSp) * 100)}%` }}
                />
              </div>
            </div>
          </div>

          {/* CP & Dungeon Budget */}
          <div className="grid grid-cols-2 gap-3 border-t border-slate-800/80 pt-4 xl:col-span-3 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0">
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="font-mono text-[10px] uppercase text-slate-400">Combat Power</div>
              <div className="mt-1 font-mono text-xl font-bold text-amber-300">
                {combatStats.combatPower.toLocaleString('vi-VN')}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase text-slate-400">
                <span>Hầm Ngục 3D</span>
                {dungeonBudget > 0 ? (
                  <KeyRound className="h-3.5 w-3.5 text-emerald-300" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-slate-500" />
                )}
              </div>
              <div className="mt-1 flex items-baseline gap-1 font-mono text-xl font-bold text-white">
                <Timer className="h-3.5 w-3.5 text-cyan-300" />
                {dungeonBudget}
                <span className="text-[11px] font-normal text-slate-400">phút</span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                {gloryPassActive && !spEval.unlockedDungeon ? 'Ấn Ký Vinh Quang' : '0 / 15 / 20p'}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Radar 6 Stats + 3D Combat Conversion */}
      <RadarStatsChart
        coreStats={profile.coreStats}
        legacyFlatBonus={profile.legacyFlatBonus}
        legacyCombatFlatBonus={profile.legacyCombatFlatBonus}
        combatStats={combatStats}
        goldenAuraActive={goldenAuraActive}
      />

      {/* Heatmap + Blunder Trend */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ActivityHeatmap logs={dailyActivityLogs} dailyTargetSp={dailyTargetSp} />
        </div>
        <div className="xl:col-span-5">
          <BlunderTrendChart blunders={blunderLogs} />
        </div>
      </div>

      {/* 4x6 HK2 Bloom Mastery Matrix */}
      <BloomMasteryMatrix
        activeSubjects={activeSubjects}
        quizAttempts={quizAttempts}
        onOpenSubjectBloom={(subjectId) => openSubject(subjectId, null, 'bloom')}
      />

      {/* AI Diagnosis */}
      <AiDiagnosisPanel snapshot={diagnosisSnapshot} />
    </div>
  );
}
