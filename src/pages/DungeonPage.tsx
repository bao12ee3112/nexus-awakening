import { useMemo, useState } from 'react';
import {
  Crown,
  Flame,
  KeyRound,
  Lock,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Ticket,
  Timer,
  TrendingUp,
} from 'lucide-react';
import { RARITY_META } from '../data/equipmentPool';
import { getActiveSubjects, getArchivedSubjectIds } from '../data/subjects';
import { nodeProgressKey } from '../db/database';
import { checkProfileGoldenAura, getTodayDateString } from '../services/statCalculator';
import {
  calculateCombatStats3D,
  evaluateDailySpProgress,
  getDungeonBudgetMinutes,
  getEffectiveCoreStats,
} from '../utils/progressionEngine';
import { useHeroStore } from '../store/useHeroStore';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';
import { BossArena3D } from '../components/dungeon/BossArena3D';

type DifficultyOption =
  | { id: 'tier1'; label: string; tier: 1; isRaid: false; hp: 1500; desc: 'Cơ bản · Làm quen né đòn AoE' }
  | { id: 'tier2'; label: string; tier: 2; isRaid: false; hp: 5000; desc: 'Giữa kỳ · Thử thách Phase 2 đầy đủ' }
  | { id: 'tier3'; label: string; tier: 3; isRaid: false; hp: 14000; desc: 'Cuối kỳ · Sát thương & rơi đồ cao' }
  | { id: 'raid'; label: string; tier: 3; isRaid: true; hp: 18000; desc: 'Cần Vé Raid Limit Break · Rơi đồ hiếm x3' };

const DIFFICULTIES: DifficultyOption[] = [
  { id: 'tier1', label: 'Tier 1 — Cơ bản', tier: 1, isRaid: false, hp: 1500, desc: 'Cơ bản · Làm quen né đòn AoE' },
  { id: 'tier2', label: 'Tier 2 — Giữa kỳ', tier: 2, isRaid: false, hp: 5000, desc: 'Giữa kỳ · Thử thách Phase 2 đầy đủ' },
  { id: 'tier3', label: 'Tier 3 — Cuối kỳ', tier: 3, isRaid: false, hp: 14000, desc: 'Cuối kỳ · Sát thương & rơi đồ cao' },
  { id: 'raid', label: 'Raid Boss Bí Mật', tier: 3, isRaid: true, hp: 18000, desc: 'Cần Vé Raid Limit Break · Rơi đồ hiếm x3' },
];

export function DungeonPage() {
  const settings = useSystemStore((s) => s.settings);
  const setRoute = useSystemStore((s) => s.setRoute);

  const profile = useHeroStore((s) => s.profile);
  const bossRecords = useHeroStore((s) => s.bossRecords);
  const upgradeAcademicSkill = useHeroStore((s) => s.upgradeAcademicSkill);
  const equipItem = useHeroStore((s) => s.equipItem);
  const activateGlorySeal = useHeroStore((s) => s.activateGlorySeal);

  const customSubjects = useStudyStore((s) => s.customSubjects);
  const nodeProgressMap = useStudyStore((s) => s.nodeProgressMap);

  const activeSubjects = useMemo(() => getActiveSubjects(customSubjects), [customSubjects]);
  const archivedIds = useMemo(() => getArchivedSubjectIds(customSubjects), [customSubjects]);

  const [selectedSubjectId, setSelectedSubjectId] = useState(activeSubjects[0]?.id || 'physics-2');
  const [difficultyId, setDifficultyId] = useState<DifficultyOption['id']>('tier1');
  const [inArena, setInArena] = useState(false);

  const subject = activeSubjects.find((s) => s.id === selectedSubjectId) || activeSubjects[0];
  const difficulty = DIFFICULTIES.find((d) => d.id === difficultyId) || DIFFICULTIES[0];

  const spEval = evaluateDailySpProgress({
    todaySpBySubject: profile.todaySpBySubject || {},
    dailyTargetSp: settings.dailyTargetSp || profile.dailyTargetSp || 100,
    singleSubjectExamMode: settings.singleSubjectExamMode,
    archivedSubjectIds: archivedIds,
    fallbackTotalSp: profile.todaySp || 0,
  });

  const goldenAuraActive = checkProfileGoldenAura(profile);
  const effectiveCore = getEffectiveCoreStats(profile);
  const combatStats = calculateCombatStats3D(
    effectiveCore,
    profile.level,
    goldenAuraActive,
    profile.legacyCombatFlatBonus
  );

  const gloryPassActive = profile.gloryPassDate === getTodayDateString();
  const realGateUnlocked = spEval.unlockedDungeon || gloryPassActive;
  const budgetMinutes = getDungeonBudgetMinutes(realGateUnlocked, profile.limitBreakTriggeredToday);
  const usedSec = profile.dungeonSecondsUsedToday || 0;
  const remainingSec = settings.devPreview3D && !realGateUnlocked
    ? 15 * 60
    : Math.max(0, budgetMinutes * 60 - usedSec);

  const gateOpen = (realGateUnlocked && remainingSec > 0) || settings.devPreview3D;
  const canEnterRaid = (profile.raidBossTickets || 0) > 0 || settings.devPreview3D;
  const canLaunch = gateOpen && (!difficulty.isRaid || canEnterRaid);

  const equippedWeaponObj = profile.unlockedEquipment.find((e) => e.id === profile.equippedWeapon);
  const weaponGlowColor = equippedWeaponObj?.glowColor || '#00F0FF';

  const skillUnlocked = [0, 1, 2, 3].map((i) => {
    const sk = subject.skills[i];
    if (!sk) return false;
    const rec = nodeProgressMap[nodeProgressKey(subject.id, sk.requiredNodeId)];
    return rec?.status === 'learning' || rec?.status === 'mastered' || rec?.status === 'review_due' || settings.devPreview3D;
  }) as [boolean, boolean, boolean, boolean];

  const skillRanks = [0, 1, 2, 3].map((i) => {
    const sk = subject.skills[i];
    return sk ? profile.skillLevels?.[sk.id] || 1 : 1;
  }) as [number, number, number, number];

  if (inArena) {
    return (
      <BossArena3D
        subject={subject}
        tier={difficulty.tier}
        isRaid={difficulty.isRaid}
        bossMaxHp={difficulty.hp}
        combatStats={combatStats}
        skillUnlocked={skillUnlocked}
        skillRanks={skillRanks}
        weaponGlowColor={weaponGlowColor}
        secondaryWeaponGlowColor={profile.weaponHonorGlow}
        goldenAuraActive={goldenAuraActive}
        remainingSeconds={remainingSec}
        devPreview={settings.devPreview3D && !realGateUnlocked}
        onExit={(reason) => {
          setInArena(false);
          if (reason === 'timeup') {
            setRoute('hub');
          }
        }}
      />
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-6">
      {/* Discipline Gate Banner */}
      <section
        id="discipline-gate-banner"
        className={`hud-panel hud-bracket p-6 ${
          gateOpen ? (goldenAuraActive ? 'border-amber-400/70 shadow-hud-gold' : 'border-emerald-400/50') : 'border-rose-400/45'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div
              className={`flex h-14 w-14 items-center justify-center rounded-2xl ring-1 ${
                gateOpen
                  ? 'bg-emerald-500/15 text-emerald-300 ring-emerald-400/40'
                  : 'bg-rose-500/15 text-rose-300 ring-rose-400/40'
              }`}
            >
              {gateOpen ? <KeyRound className="h-7 w-7" /> : <Lock className="h-7 w-7" />}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider">
                <span className="text-slate-400">Khế Ước Kỷ Luật · Cổng Hầm Ngục 3D</span>
                {gloryPassActive && (
                  <span className="rounded bg-fuchsia-500/20 px-2 py-0.5 text-fuchsia-200 ring-1 ring-fuchsia-400/50">
                    ẤN KÝ VINH QUANG (15P ĂN MỪNG)
                  </span>
                )}
                {settings.devPreview3D && (
                  <span className="rounded bg-amber-400/20 px-2 py-0.5 text-amber-200 ring-1 ring-amber-400/50">
                    DEV PREVIEW 3D BẬT
                  </span>
                )}
              </div>
              <h1 className="font-display text-2xl font-bold text-white">
                {gateOpen
                  ? settings.devPreview3D && !realGateUnlocked
                    ? 'Cổng Đang Mở Thử Nghiệm (Dev Preview 3D)'
                    : `Cổng Hầm Ngục Đã Mở (${Math.floor(remainingSec / 60)}p ${remainingSec % 60}s còn lại)`
                  : `Cổng Hầm Ngục Đang Khóa — Còn thiếu ${Math.max(0, spEval.dailyTargetSp - spEval.cappedUnlockSp)} SP`}
              </h1>
              <p className="mt-1 text-xs text-slate-300">
                Tiến độ hôm nay: <strong className="font-mono text-cyan-300">{spEval.rawActiveSp}/{spEval.dailyTargetSp} SP</strong> ({spEval.progressPercent}%) ·
                100%: <strong>15p/ngày</strong> · ≥160% Limit Break: <strong>20p/ngày</strong> (trần cứng) + Golden Aura +15%.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!realGateUnlocked && (profile.glorySeals || 0) > 0 && (
              <button
                id="btn-use-glory-seal"
                type="button"
                onClick={() => void activateGlorySeal()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-400/60 bg-fuchsia-500/20 px-3 py-2 font-mono text-xs font-bold text-fuchsia-100 transition-colors hover:bg-fuchsia-500/30"
              >
                <Sparkles className="h-4 w-4 text-fuchsia-300" />
                Dùng 1 Ấn Ký Vinh Quang (Mở 15p)
              </button>
            )}
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-400/35 bg-fuchsia-500/10 px-3 py-2 font-mono text-xs font-bold text-fuchsia-200">
              <Sparkles className="h-4 w-4" />
              Ấn Ký Vinh Quang: {profile.glorySeals || 0}
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/12 px-3 py-2 font-mono text-xs font-bold text-amber-200">
              <Ticket className="h-4 w-4" />
              Vé Raid: {profile.raidBossTickets || 0}
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 font-mono text-xs font-bold text-cyan-200">
              <TrendingUp className="h-4 w-4" />
              Điểm Tiến Hóa: {profile.skillEvolutionPoints || 0}
            </div>
            <button type="button" onClick={() => setRoute('settings')} className="hud-btn-ghost text-xs">
              <Settings className="h-4 w-4" />
              Cài đặt Dev Preview
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 8 cols: 4 Boss Roster + Difficulty Selector + Launch */}
        <div className="space-y-6 xl:col-span-8">
          {/* 4 HK2 Boss Cards */}
          <div>
            <h2 className="mb-3 font-display text-base font-bold text-white">
              Chọn Tầng Hầm Ngục HK2 (4 Boss 3D Độc Bản)
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {activeSubjects.map((subj) => {
                const selected = subj.id === subject.id;
                const clearCount = bossRecords.filter((r) => r.bossId === subj.boss.id).length;
                return (
                  <button
                    key={subj.id}
                    id={`dungeon-boss-card-${subj.id}`}
                    type="button"
                    onClick={() => setSelectedSubjectId(subj.id)}
                    className={`hud-panel flex flex-col justify-between p-5 text-left transition-all ${
                      selected
                        ? 'border-cyan-400/70 bg-cyan-500/10 shadow-hud-cyan ring-1 ring-cyan-400/40'
                        : 'hover:border-slate-600'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] font-bold uppercase" style={{ color: subj.accentColor }}>
                          {subj.code} · {subj.name}
                        </span>
                        <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                          Đã hạ: {clearCount}
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                        {subj.boss.name}
                      </h3>
                      <div className="text-xs text-slate-400">{subj.boss.title}</div>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                        {subj.boss.lore}
                      </p>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {subj.boss.attacks.map((atk) => (
                        <span
                          key={atk.id}
                          className="rounded bg-slate-950/80 px-2 py-0.5 font-mono text-[10px] text-rose-200 ring-1 ring-rose-500/25"
                        >
                          {atk.name} (P{atk.phase})
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3 Difficulty Tiers + Secret Raid Boss */}
          <section className="hud-panel space-y-4 p-5">
            <h2 className="font-display text-base font-bold text-white">
              Chọn Độ Khó Đấu Trường
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {DIFFICULTIES.map((diff) => {
                const selected = difficulty.id === diff.id;
                const locked = diff.isRaid && !canEnterRaid;
                return (
                  <button
                    key={diff.id}
                    id={`btn-tier-${diff.isRaid ? 'raid' : diff.tier}`}
                    type="button"
                    onClick={() => setDifficultyId(diff.id)}
                    className={`rounded-xl border p-3.5 text-left transition-all ${
                      selected
                        ? diff.isRaid
                          ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-300/50'
                          : 'border-cyan-400 bg-cyan-500/15 ring-1 ring-cyan-300/50'
                        : locked
                        ? 'border-slate-800 bg-slate-950/50 opacity-70'
                        : 'border-slate-800 bg-slate-950/70 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className={`font-display text-xs font-bold ${diff.isRaid ? 'text-amber-300' : 'text-white'}`}>
                        {diff.isRaid && <Crown className="mr-1 inline h-3.5 w-3.5" />}
                        {diff.label}
                      </span>
                      {locked && <Lock className="h-3.5 w-3.5 text-slate-500" />}
                    </div>
                    <div className="mt-1.5 font-mono text-lg font-bold text-rose-300">
                      {diff.hp.toLocaleString('vi-VN')} HP
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-slate-400">{diff.desc}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-4">
              <div className="flex items-center gap-3 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1 font-mono text-cyan-300">
                  <Swords className="h-3.5 w-3.5" /> ATK {combatStats.atk}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-violet-300">
                  <Sparkles className="h-3.5 w-3.5" /> MATK {combatStats.matk}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-emerald-300">
                  <Shield className="h-3.5 w-3.5" /> DEF {combatStats.def}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-amber-300">
                  <Flame className="h-3.5 w-3.5" /> CRIT {combatStats.critRate}%
                </span>
              </div>

              <button
                id="btn-enter-arena-3d"
                type="button"
                disabled={!canLaunch}
                onClick={() => setInArena(true)}
                className="hud-btn-primary px-6 py-2.5 text-sm"
              >
                <Swords className="h-4 w-4" />
                {!gateOpen
                  ? 'Cổng Đang Khóa (Thiếu SP)'
                  : difficulty.isRaid && !canEnterRaid
                  ? 'Cần Vé Raid Boss'
                  : `Vào Đánh ${subject.boss.name}`}
              </button>
            </div>
          </section>
        </div>

        {/* Right 4 cols: Skills 1-4 Evolution & Equipment Locker */}
        <div className="space-y-6 xl:col-span-4">
          {/* Skills 1-4 Evolution */}
          <section className="hud-panel space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-bold text-white">
                  Kỹ Năng Học Thuật ({subject.code})
                </h2>
                <p className="text-[11px] text-slate-400">
                  Mở theo node kiến thức · Nâng bậc bằng Điểm Tiến Hóa
                </p>
              </div>
              <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                {profile.skillEvolutionPoints || 0} điểm
              </span>
            </div>

            <div className="space-y-2.5">
              {subject.skills.map((skill, idx) => {
                const unlocked = skillUnlocked[idx];
                const rank = skillRanks[idx];
                return (
                  <div
                    key={skill.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="flex h-6 w-6 items-center justify-center rounded font-mono text-[11px] font-bold text-slate-950"
                          style={{ backgroundColor: unlocked ? skill.colorHex : '#475569' }}
                        >
                          {skill.hotkey}
                        </span>
                        <span className="font-bold text-white">{skill.name}</span>
                      </div>
                      <span className="font-mono text-[10px] text-cyan-300">
                        {unlocked ? `Lv.${rank}/5` : 'Khóa'}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{skill.description}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-mono text-[10px] text-slate-500">
                        {skill.mpCost} MP · CD {skill.cooldownSec}s · x{skill.damageMultiplier} MATK
                      </span>
                      {unlocked && rank < 5 && (profile.skillEvolutionPoints || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => void upgradeAcademicSkill(skill.id)}
                          className="rounded bg-amber-400 px-2 py-0.5 text-[10px] font-bold text-slate-950 hover:bg-amber-300"
                        >
                          Tiến hóa +18%
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Equipment Locker */}
          <section className="hud-panel space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-sm font-bold text-white">
                Kho Trang Bị &amp; Chiến Lợi Phẩm ({profile.unlockedEquipment.length})
              </h2>
              <Timer className="h-4 w-4 text-slate-500" />
            </div>
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {profile.unlockedEquipment.map((item) => {
                const rarity = RARITY_META[item.rarity];
                const isEquipped =
                  item.id === profile.equippedWeapon ||
                  item.id === profile.equippedArmor ||
                  item.id === profile.equippedRelic;
                return (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-xs ${rarity.border} ${rarity.badgeBg}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: item.glowColor }}
                        />
                        <span className="truncate font-bold text-white">{item.name}</span>
                      </div>
                      <div className="mt-0.5 font-mono text-[10px] text-slate-300">
                        {rarity.label} · {item.slot} · +{item.bonusValue} {item.bonusStat.toUpperCase()}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isEquipped}
                      onClick={() => void equipItem(item.id)}
                      className={`shrink-0 rounded-lg px-2.5 py-1 text-[10px] font-bold transition-colors ${
                        isEquipped
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-900 text-white hover:bg-cyan-500 hover:text-slate-950'
                      }`}
                    >
                      {isEquipped ? 'Đang mặc' : 'Trang bị'}
                    </button>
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
