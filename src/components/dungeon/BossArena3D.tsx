import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Lock,
  LogOut,
  Shield,
  Sparkles,
  Swords,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { RARITY_META } from '../../data/equipmentPool';
import { useHeroStore } from '../../store/useHeroStore';
import { useSystemStore } from '../../store/useSystemStore';
import type { CombatStats, EquipmentItem, SubjectDefinition } from '../../types';
import { BossArenaEngine, type ArenaHudSnapshot } from './arenaEngine3D';

interface BossArena3DProps {
  subject: SubjectDefinition;
  tier: 1 | 2 | 3;
  isRaid: boolean;
  bossMaxHp: number;
  combatStats: CombatStats;
  skillUnlocked: [boolean, boolean, boolean, boolean];
  skillRanks: [number, number, number, number];
  weaponGlowColor: string;
  secondaryWeaponGlowColor?: string | null;
  goldenAuraActive: boolean;
  remainingSeconds: number;
  devPreview: boolean;
  onExit: (reason: 'exit' | 'timeup' | 'finished') => void;
}

function formatClock(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function BossArena3D({
  subject,
  tier,
  isRaid,
  bossMaxHp,
  combatStats,
  skillUnlocked,
  skillRanks,
  weaponGlowColor,
  secondaryWeaponGlowColor = null,
  goldenAuraActive,
  remainingSeconds,
  devPreview,
  onExit,
}: BossArena3DProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<BossArenaEngine | null>(null);
  const sessionSecRef = useRef(0);

  const settings = useSystemStore((s) => s.settings);
  const updateSettings = useSystemStore((s) => s.updateSettings);
  const recordBossVictory = useHeroStore((s) => s.recordBossVictory);
  const consumeDungeonSeconds = useHeroStore((s) => s.consumeDungeonSeconds);
  const equipItem = useHeroStore((s) => s.equipItem);

  const [timeLeft, setTimeLeft] = useState(Math.max(10, remainingSeconds));
  const [hud, setHud] = useState<ArenaHudSnapshot>({
    heroHp: combatStats.maxHp,
    heroMaxHp: combatStats.maxHp,
    heroMp: combatStats.maxMp,
    heroMaxMp: combatStats.maxMp,
    bossHp: bossMaxHp,
    bossTrailHp: bossMaxHp,
    bossMaxHp,
    bossPhase: 1,
    bossStunnedSec: 0,
    comboStep: 0,
    dashCd: 0,
    skillCds: [0, 0, 0, 0],
    arenaRadius: 14.5,
    activeMechanicBanner: null,
    status: 'playing',
    damageTaken: 0,
    elapsedSeconds: 0,
  });

  const [outcome, setOutcome] = useState<{
    kind: 'victory' | 'defeat' | 'timeup';
    clearTimeSeconds: number;
    damageTaken: number;
    droppedItem?: EquipmentItem;
    bonusExp?: number;
    isDuplicate?: boolean;
  } | null>(null);

  // Mount / dispose 3D Arena Engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new BossArenaEngine(canvas, {
      subjectId: subject.id,
      boss: subject.boss,
      bossMaxHp,
      isRaid,
      combatStats,
      skills: subject.skills,
      skillUnlocked,
      skillRanks,
      weaponGlowColor,
      secondaryWeaponGlowColor,
      goldenAuraActive,
      soundEnabled: settings.soundEnabled,
      onHudUpdate: (snap) => setHud(snap),
      onFinish: async (res) => {
        if (res.status === 'victory') {
          const loot = await recordBossVictory({
            subjectId: subject.id,
            bossId: subject.boss.id,
            tier,
            isRaid,
            clearTimeSeconds: res.clearTimeSeconds,
            damageTaken: res.damageTaken,
            devPreview,
          });
          setOutcome({
            kind: 'victory',
            clearTimeSeconds: res.clearTimeSeconds,
            damageTaken: res.damageTaken,
            ...loot,
          });
        } else {
          setOutcome({
            kind: 'defeat',
            clearTimeSeconds: res.clearTimeSeconds,
            damageTaken: res.damageTaken,
          });
        }
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      if (!devPreview && sessionSecRef.current > 0) {
        void consumeDungeonSeconds(sessionSecRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep sound toggle live inside engine
  useEffect(() => {
    engineRef.current?.setSoundEnabled(settings.soundEnabled);
  }, [settings.soundEnabled]);

  // Strict Discipline Countdown Timer
  useEffect(() => {
    if (outcome) return;
    const id = window.setInterval(() => {
      sessionSecRef.current += 1;
      setTimeLeft((prev) => {
        if (prev <= 1) {
          if (!devPreview) {
            void consumeDungeonSeconds(sessionSecRef.current);
            sessionSecRef.current = 0;
          }
          setOutcome({
            kind: 'timeup',
            clearTimeSeconds: hud.elapsedSeconds,
            damageTaken: hud.damageTaken,
          });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outcome, devPreview]);

  const bossHpPct = Math.max(0, Math.min(100, (hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100));
  const bossTrailPct = Math.max(0, Math.min(100, (hud.bossTrailHp / Math.max(1, hud.bossMaxHp)) * 100));
  const heroHpPct = Math.max(0, Math.min(100, (hud.heroHp / Math.max(1, hud.heroMaxHp)) * 100));
  const heroMpPct = Math.max(0, Math.min(100, (hud.heroMp / Math.max(1, hud.heroMaxMp)) * 100));

  return (
    <div id="boss-arena-3d-root" className="fixed inset-0 z-[90] flex flex-col bg-[#060912]">
      {/* Canvas Layer */}
      <canvas ref={canvasRef} className="block h-full w-full flex-1" />

      {/* Top HUD: Boss 2-layer HP + Countdown + Sound/Exit */}
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-5">
        {/* Left: Exit & Controls Hint */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            id="btn-arena-exit"
            type="button"
            onClick={() => onExit('exit')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950/85 px-3 py-2 text-xs font-semibold text-slate-200 backdrop-blur transition-colors hover:border-rose-400/60 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5 text-rose-400" />
            Thoát Đấu Trường
          </button>
          <button
            id="btn-arena-sound-toggle"
            type="button"
            onClick={() => void updateSettings({ soundEnabled: !settings.soundEnabled })}
            className="inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-950/85 p-2 text-slate-200 backdrop-blur hover:border-cyan-400/50"
            title={settings.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            {settings.soundEnabled ? <Volume2 className="h-4 w-4 text-cyan-300" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
          </button>
        </div>

        {/* Center: Boss Name + 2-layer HP Bar */}
        <div className="w-full max-w-2xl space-y-1.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                  isRaid ? 'bg-amber-400 text-slate-950' : 'bg-rose-500/25 text-rose-200 ring-1 ring-rose-400/40'
                }`}
              >
                {isRaid ? 'RAID BÍ MẬT' : `TIER ${tier}`}
              </span>
              <span className="font-display text-base font-bold tracking-wide text-white drop-shadow">
                {subject.boss.name}
              </span>
              <span className="hidden text-xs text-slate-400 sm:inline">· {subject.boss.title}</span>
              {hud.bossPhase === 2 && (
                <span className="rounded bg-rose-600 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  PHASE 2
                </span>
              )}
              {hud.bossStunnedSec > 0 && (
                <span className="rounded bg-amber-400 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-950">
                  CHOÁNG {hud.bossStunnedSec}s
                </span>
              )}
            </div>
            <span id="arena-boss-hp-text" className="font-mono text-xs font-bold text-white drop-shadow">
              {hud.bossHp.toLocaleString('vi-VN')} / {hud.bossMaxHp.toLocaleString('vi-VN')}
            </span>
          </div>

          <div className="relative h-4 overflow-hidden rounded-full border border-slate-700/90 bg-slate-950/90 shadow-lg">
            {/* Trailing Damage Layer */}
            <div
              className="absolute inset-y-0 left-0 bg-amber-400/90 transition-all duration-300"
              style={{ width: `${bossTrailPct}%` }}
            />
            {/* Live HP Layer */}
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-rose-600 via-red-500 to-rose-400 transition-all duration-100"
              style={{ width: `${bossHpPct}%` }}
            />
            {/* 40% Phase 2 Threshold Marker */}
            <div className="absolute inset-y-0 w-0.5 bg-white/80" style={{ left: '40%' }} title="Phase 2 (40% HP)" />
          </div>

          {hud.activeMechanicBanner && (
            <div className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-amber-400/70 bg-amber-950/85 px-4 py-1.5 font-mono text-xs font-bold text-amber-200 shadow-hud-gold backdrop-blur">
              <AlertTriangle className="h-4 w-4 text-amber-300" />
              {hud.activeMechanicBanner}
            </div>
          )}
        </div>

        {/* Right: Discipline Timer */}
        <div
          className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-bold backdrop-blur ${
            timeLeft <= 60
              ? 'border-rose-400/70 bg-rose-950/85 text-rose-200'
              : 'border-cyan-400/40 bg-slate-950/85 text-cyan-200'
          }`}
        >
          <Timer className="h-4 w-4" />
          <span>{formatClock(timeLeft)}</span>
          {devPreview && <span className="rounded bg-amber-400/25 px-1.5 py-0.5 text-[9px] text-amber-200">DEV</span>}
        </div>
      </div>

      {/* Bottom HUD: Hero HP/MP + Dash + Combo + 4 Academic Skills */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5">
        {/* Hero Vitals */}
        <div className="pointer-events-auto w-72 space-y-2 rounded-xl border border-slate-800/90 bg-slate-950/85 p-3.5 backdrop-blur">
          <div className="flex items-center justify-between text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-white">
              <Shield className="h-3.5 w-3.5 text-emerald-400" /> HP
            </span>
            <span className="font-mono font-bold text-emerald-300">
              {hud.heroHp} / {hud.heroMaxHp}
            </span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-slate-900">
            <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all" style={{ width: `${heroHpPct}%` }} />
          </div>

          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-sky-300">MP</span>
            <span className="font-mono font-bold text-sky-300">
              {hud.heroMp} / {hud.heroMaxMp}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-900">
            <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300 transition-all" style={{ width: `${heroMpPct}%` }} />
          </div>

          <div className="flex items-center justify-between pt-1 font-mono text-[10px] text-slate-400">
            <span>WASD Di chuyển · Q/E Xoay</span>
            <span className="text-amber-300">Combo {hud.comboStep}/3</span>
          </div>
        </div>

        {/* Action Bar: Dash + Attack + 4 Academic Skills */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-xl border border-slate-800/90 bg-slate-950/85 p-2.5 backdrop-blur">
          <button
            type="button"
            onClick={() => engineRef.current?.triggerDash()}
            className={`flex h-16 w-16 flex-col items-center justify-center rounded-xl border font-mono text-[10px] font-bold transition-colors ${
              hud.dashCd > 0
                ? 'border-slate-700 bg-slate-900 text-slate-500'
                : 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
            }`}
          >
            <span>SPACE</span>
            <span className="mt-0.5 text-[11px]">{hud.dashCd > 0 ? `${hud.dashCd}s` : 'LƯỚT'}</span>
          </button>

          <button
            type="button"
            onClick={() => engineRef.current?.triggerNormalAttack()}
            className="flex h-16 w-16 flex-col items-center justify-center rounded-xl border border-slate-600 bg-slate-800/80 font-mono text-[10px] font-bold text-white transition-colors hover:border-amber-400/60"
          >
            <Swords className="h-4 w-4 text-amber-300" />
            <span className="mt-0.5">CHÉM [J]</span>
          </button>

          {subject.skills.slice(0, 4).map((skill, idx) => {
            const unlocked = skillUnlocked[idx];
            const cd = hud.skillCds[idx];
            const rank = skillRanks[idx] || 1;
            const cantAfford = hud.heroMp < skill.mpCost;

            return (
              <button
                key={skill.id}
                id={`arena-skill-${idx + 1}`}
                type="button"
                onClick={() => engineRef.current?.castSkill(idx as 0 | 1 | 2 | 3)}
                className={`relative flex h-16 w-32 flex-col items-start justify-between rounded-xl border p-2 text-left transition-all ${
                  !unlocked
                    ? 'border-slate-800 bg-slate-950/90 text-slate-500'
                    : cd > 0 || cantAfford
                    ? 'border-slate-700 bg-slate-900/90 text-slate-400'
                    : 'border-slate-600 bg-slate-900/80 text-white hover:border-white/70'
                }`}
                style={unlocked && cd === 0 && !cantAfford ? { borderColor: `${skill.colorHex}aa` } : undefined}
              >
                <div className="flex w-full items-center justify-between font-mono text-[10px]">
                  <span
                    className="rounded px-1 font-bold text-slate-950"
                    style={{ backgroundColor: unlocked ? skill.colorHex : '#475569' }}
                  >
                    {skill.hotkey}
                  </span>
                  {unlocked ? (
                    <span className="text-[9px] text-slate-300">Lv.{rank} · {skill.mpCost}MP</span>
                  ) : (
                    <Lock className="h-3 w-3 text-slate-500" />
                  )}
                </div>
                <div className="line-clamp-1 text-[10.5px] font-bold leading-tight">
                  {skill.name}
                </div>
                {cd > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-xl bg-black/70 font-mono text-sm font-bold text-amber-300">
                    {cd.toFixed(1)}s
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Outcome Modal (Victory / Defeat / Time-Up) */}
      {outcome && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-md">
          <div className="hud-panel-glow hud-bracket w-full max-w-lg space-y-5 p-7 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/50">
              {outcome.kind === 'victory' ? <Award className="h-8 w-8" /> : <Timer className="h-8 w-8 text-rose-300" />}
            </div>

            <div>
              <div className="font-mono text-xs font-bold uppercase tracking-widest text-cyan-300">
                {outcome.kind === 'victory'
                  ? 'CHIẾN THẮNG ĐẤU TRƯỜNG 3D'
                  : outcome.kind === 'timeup'
                  ? 'HẾT QUỸ THỜI GIAN HẦM NGỤC'
                  : 'THẤT BẠI — THỬ LẠI'}
              </div>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">
                {subject.boss.name}
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Thời gian: {outcome.clearTimeSeconds}s · Sát thương đã nhận: {outcome.damageTaken} HP
              </p>
            </div>

            {outcome.droppedItem && (
              <div
                className={`rounded-xl border p-4 text-left ${RARITY_META[outcome.droppedItem.rarity].border} ${RARITY_META[outcome.droppedItem.rarity].badgeBg}`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono uppercase">
                  <span style={{ color: RARITY_META[outcome.droppedItem.rarity].color }}>
                    {RARITY_META[outcome.droppedItem.rarity].label} · {outcome.droppedItem.slot}
                  </span>
                  <span className="text-emerald-300">+{outcome.bonusExp} EXP</span>
                </div>
                <div className="mt-1 flex items-center gap-2 font-display text-base font-bold text-white">
                  <Sparkles className="h-4 w-4 text-amber-300" />
                  {outcome.droppedItem.name}
                  {outcome.isDuplicate && <span className="text-[10px] font-normal text-slate-300">(Đã có)</span>}
                </div>
                <p className="mt-1 text-xs text-slate-200">{outcome.droppedItem.description}</p>
                {!outcome.isDuplicate && (
                  <button
                    type="button"
                    onClick={() => void equipItem(outcome.droppedItem!.id)}
                    className="mt-3 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
                  >
                    Trang bị ngay
                  </button>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => onExit(outcome.kind === 'timeup' ? 'timeup' : 'finished')}
              className="hud-btn-primary w-full"
            >
              {outcome.kind === 'timeup' ? 'Về Trang Chủ Học Tiếp' : 'Quay lại Bản Đồ Hầm Ngục'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
