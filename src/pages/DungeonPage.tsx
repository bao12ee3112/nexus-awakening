import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Eye,
  Flame,
  KeyRound,
  Lock,
  Maximize2,
  Minimize2,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Ticket,
  Timer,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { RARITY_META } from '../data/equipmentPool';
import { getActiveSubjects, getArchivedSubjectIds } from '../data/subjects';
import {
  AETHELGARD_REGIONS,
  buildAethelgardBridge,
} from '../game3d/aethelgard/runeBridge';
import { getTodayDateString } from '../services/statCalculator';
import { useHeroStore } from '../store/useHeroStore';
import { useRealityStore } from '../store/useRealityStore';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';
import {
  evaluateDailySpProgress,
  getDungeonBudgetMinutes,
} from '../utils/progressionEngine';

export function DungeonPage() {
  const settings = useSystemStore((s) => s.settings);
  const setRoute = useSystemStore((s) => s.setRoute);
  const pushNotification = useSystemStore((s) => s.pushNotification);

  const profile = useHeroStore((s) => s.profile);
  const bossRecords = useHeroStore((s) => s.bossRecords);
  const equipItem = useHeroStore((s) => s.equipItem);
  const activateGlorySeal = useHeroStore((s) => s.activateGlorySeal);
  const consumeDungeonSeconds = useHeroStore((s) => s.consumeDungeonSeconds);
  const recordBossVictory = useHeroStore((s) => s.recordBossVictory);

  const customSubjects = useStudyStore((s) => s.customSubjects);
  const nodeProgressMap = useStudyStore((s) => s.nodeProgressMap);
  const blunderLogs = useStudyStore((s) => s.blunderLogs);

  const relics = useRealityStore((s) => s.relics);

  const activeSubjects = useMemo(() => getActiveSubjects(customSubjects), [customSubjects]);
  const archivedIds = useMemo(() => getArchivedSubjectIds(customSubjects), [customSubjects]);

  const [selectedStage, setSelectedStage] = useState(0);
  const [inArena, setInArena] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const arenaHostRef = useRef<HTMLDivElement | null>(null);

  const spEval = evaluateDailySpProgress({
    todaySpBySubject: profile.todaySpBySubject || {},
    dailyTargetSp: settings.dailyTargetSp || profile.dailyTargetSp || 100,
    singleSubjectExamMode: settings.singleSubjectExamMode,
    archivedSubjectIds: archivedIds,
    fallbackTotalSp: profile.todaySp || 0,
  });

  const gloryPassActive = profile.gloryPassDate === getTodayDateString();
  const realGateUnlocked = spEval.unlockedDungeon || gloryPassActive;
  const budgetMinutes = getDungeonBudgetMinutes(realGateUnlocked, profile.limitBreakTriggeredToday);
  const usedSec = profile.dungeonSecondsUsedToday || 0;
  const isDevOnlyPreview = settings.devPreview3D && !realGateUnlocked;
  const remainingSec = isDevOnlyPreview
    ? 15 * 60
    : Math.max(0, budgetMinutes * 60 - usedSec);

  const gateOpen = (realGateUnlocked && remainingSec > 0) || settings.devPreview3D;

  const bridge = useMemo(
    () =>
      buildAethelgardBridge({
        profile,
        activeSubjects,
        nodeProgressMap,
        blunderLogs,
        relics,
        bossRecords,
        remainingSeconds: remainingSec,
        devPreview: isDevOnlyPreview,
        initialStage: selectedStage,
      }),
    [
      profile,
      activeSubjects,
      nodeProgressMap,
      blunderLogs,
      relics,
      bossRecords,
      remainingSec,
      isDevOnlyPreview,
      selectedStage,
    ]
  );

  const selectedRegion = AETHELGARD_REGIONS[selectedStage] || AETHELGARD_REGIONS[0];
  const stageUnlocked = selectedStage < bridge.config.unlockedStages;
  const canLaunch = gateOpen && stageUnlocked;

  const pushConfigToIframe = useCallback(() => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage({ type: 'NEXUS_CONFIG', payload: bridge.config }, '*');
  }, [bridge.config]);

  useEffect(() => {
    if (!inArena) return;
    const onMessage = (ev: MessageEvent) => {
      const data = ev.data;
      if (!data || typeof data !== 'object' || data.type !== 'NEXUS_EVENT') return;

      if (data.event === 'NEXUS_READY') {
        pushConfigToIframe();
      } else if (data.event === 'tick_time' && !isDevOnlyPreview) {
        const secs = Number(data.payload?.seconds) || 0;
        if (secs > 0) void consumeDungeonSeconds(secs);
      } else if (data.event === 'stage_clear') {
        const stageIdx = Number(data.payload?.stage) || 0;
        const reg = AETHELGARD_REGIONS[stageIdx] || AETHELGARD_REGIONS[0];
        const tier: 1 | 2 | 3 = stageIdx >= 4 ? 3 : stageIdx >= 2 ? 2 : 1;
        void recordBossVictory({
          subjectId: reg.subjectId,
          bossId: reg.bossId,
          tier,
          isRaid: false,
          clearTimeSeconds: Number(data.payload?.clearTimeSec) || 60,
          damageTaken: Number(data.payload?.damageTaken) || 0,
          devPreview: isDevOnlyPreview,
        }).then((res) => {
          pushNotification(
            `CHINH PHỤC ${reg.code}: ${reg.bossName}`,
            `+${res.bonusExp} EXP · Chiến lợi phẩm: ${res.droppedItem.name}${res.isDuplicate ? ' (Đã sở hữu)' : ''}`,
            'quest',
            6000
          );
        });
      } else if (data.event === 'timeup') {
        setInArena(false);
        setRoute('hub');
        pushNotification(
          'HẾT QUỸ THỜI GIAN HẦM NGỤC HÔM NAY',
          'Quay lại học tập để bảo toàn kỷ luật và tích lũy SP cho ngày mai.',
          'info',
          5000
        );
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [
    inArena,
    isDevOnlyPreview,
    pushConfigToIframe,
    consumeDungeonSeconds,
    recordBossVictory,
    pushNotification,
    setRoute,
  ]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await arenaHostRef.current?.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial inside nested iframe preview
    }
  };

  if (inArena) {
    return (
      <div
        ref={arenaHostRef}
        className="flex h-[calc(100vh-56px)] w-full flex-col bg-[#060911]"
      >
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-950/95 px-4 py-2 text-xs">
          <div className="flex items-center gap-3">
            <button
              id="btn-exit-aethelgard"
              type="button"
              onClick={() => setInArena(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 font-semibold text-slate-200 transition-colors hover:border-cyan-400/60 hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Rời Lục Địa Aethelgard
            </button>
            <span className="font-display font-bold text-amber-300">
              AETHELGARD FPV · {selectedRegion.code}: {selectedRegion.name}
            </span>
            <span className="hidden font-mono text-[11px] text-slate-400 md:inline">
              HP {bridge.config.maxHp} · ATK {bridge.config.atk} · MATK {bridge.config.matk} · Nhãn Quan {bridge.config.perception}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isDevOnlyPreview && (
              <span className="rounded bg-amber-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/40">
                DEV PREVIEW
              </span>
            )}
            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-slate-200 hover:border-cyan-400/60"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
              {isFullscreen ? 'Thu gọn' : 'Toàn màn hình'}
            </button>
          </div>
        </div>

        <iframe
          ref={iframeRef}
          title="AETHELGARD — Lục Địa Bị Phong Ấn (FPV)"
          src={`./aethelgard/index.html?autostart=1&stage=${selectedStage}`}
          onLoad={pushConfigToIframe}
          allow="pointer-lock; fullscreen; autoplay"
          className="h-full w-full flex-1 border-0 bg-[#060911]"
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-6">
      {/* Discipline Gate Banner */}
      <section
        id="discipline-gate-banner"
        className={`hud-panel hud-bracket p-6 ${
          gateOpen
            ? bridge.goldenAuraActive
              ? 'border-amber-400/70 shadow-hud-gold'
              : 'border-emerald-400/50'
            : 'border-rose-400/45'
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
                <span className="text-amber-300">Lục Địa Bị Phong Ấn: AETHELGARD 2.0 (FPV)</span>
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
                  ? isDevOnlyPreview
                    ? 'Cổng Aethelgard Đang Mở Thử Nghiệm (Dev Preview 3D)'
                    : `Cổng Aethelgard Đã Mở (${Math.floor(remainingSec / 60)}p ${remainingSec % 60}s còn lại)`
                  : `Cổng Aethelgard Đang Khóa — Còn thiếu ${Math.max(0, spEval.dailyTargetSp - spEval.cappedUnlockSp)} SP`}
              </h1>
              <p className="mt-1 text-xs text-slate-300">
                Tiến độ hôm nay:{' '}
                <strong className="font-mono text-cyan-300">
                  {spEval.rawActiveSp}/{spEval.dailyTargetSp} SP
                </strong>{' '}
                ({spEval.progressPercent}%) · Tinh thông HK2:{' '}
                <strong className="font-mono text-amber-300">
                  {bridge.masteredNodes}/{bridge.totalNodes} node ({bridge.hk2MasteryPercent}%)
                </strong>{' '}
                · Di Sản HK1:{' '}
                <strong className="font-mono text-emerald-300">
                  {bridge.legacyRelicCount} Thánh Vật
                </strong>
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
              Ấn Ký: {profile.glorySeals || 0}
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/12 px-3 py-2 font-mono text-xs font-bold text-amber-200">
              <Ticket className="h-4 w-4" />
              Vé Raid: {profile.raidBossTickets || 0}
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-3 py-2 font-mono text-xs font-bold text-cyan-200">
              <TrendingUp className="h-4 w-4" />
              Lực Chiến: {bridge.combatPower.toLocaleString('vi-VN')}
            </div>
            <button type="button" onClick={() => setRoute('settings')} className="hud-btn-ghost text-xs">
              <Settings className="h-4 w-4" />
              Cài đặt Dev Preview
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Left 8 cols: 6-Region Aethelgard Map + Launch Panel */}
        <div className="space-y-6 xl:col-span-8">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-display text-base font-bold text-white">
                <Compass className="h-4 w-4 text-amber-300" />
                Bản Đồ 6 Vùng Lãnh Thổ Aethelgard (Cố Định Góc Nhìn Thứ Nhất)
              </h2>
              <span className="font-mono text-[11px] text-emerald-300/90">
                Toàn bộ 6 Vùng Aethelgard đã hoàn thiện (Đợt 1 + Đợt 2)
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {AETHELGARD_REGIONS.map((region) => {
                const selected = region.index === selectedStage;
                const unlocked = region.index < bridge.config.unlockedStages;
                const clearCount = bossRecords.filter((r) => r.bossId === region.bossId).length;
                return (
                  <button
                    key={region.id}
                    id={`aethelgard-region-${region.index + 1}`}
                    type="button"
                    onClick={() => setSelectedStage(region.index)}
                    className={`hud-panel flex flex-col justify-between p-5 text-left transition-all ${
                      selected
                        ? 'border-cyan-400/75 bg-cyan-500/10 shadow-hud-cyan ring-1 ring-cyan-400/40'
                        : unlocked
                        ? 'hover:border-slate-600'
                        : 'opacity-70 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-mono text-[10px] font-bold uppercase tracking-wider"
                          style={{ color: region.accentColor }}
                        >
                          {region.code} · {region.timeLabel}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                              region.statusTag === 'wave1'
                                ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/40'
                                : 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/40'
                            }`}
                          >
                            {region.statusTag === 'wave1' ? 'Đợt 1 Hoàn Thiện' : 'Đợt 2 Hoàn Thiện'}
                          </span>
                          {!unlocked ? (
                            <Lock className="h-3.5 w-3.5 text-slate-400" />
                          ) : (
                            <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                              Đã hạ: {clearCount}
                            </span>
                          )}
                        </div>
                      </div>
                      <h3 className="mt-1.5 font-display text-lg font-bold text-white">
                        {region.name}
                      </h3>
                      <div className="text-xs font-semibold text-amber-200/90">
                        {region.bossName}
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">
                        {region.summary}
                      </p>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {region.tactics.map((tac) => (
                        <span
                          key={tac}
                          className="rounded bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] text-cyan-200 ring-1 ring-cyan-500/25"
                        >
                          {tac}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Real Study -> FPV Combat Power Bar & Launch CTA */}
          <section className="hud-panel space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-white">
                  Thông Số Truyền Vào Aethelgard (Từ Dữ Liệu Học Tập Thật)
                </h2>
                <p className="text-xs text-slate-400">
                  VIT → Sinh Lực &amp; Thể Lực · WIS → Ma Lực · STR/INT → ATK/MATK · DEX → Nhãn Quan Điểm Yếu
                </p>
              </div>
              {bridge.config.holySwordUnlocked && (
                <span className="rounded bg-amber-500/20 px-2.5 py-1 font-mono text-[11px] font-bold text-amber-200 ring-1 ring-amber-400/50">
                  Thánh Kiếm Khai Mở (+{Math.round((0.2 + bridge.legacyRelicCount * 0.08) * 100)}% Kiếm)
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="font-mono text-[10px] text-slate-400">SINH LỰC</div>
                <div className="mt-1 font-mono text-base font-bold text-rose-300">
                  {bridge.config.maxHp}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="font-mono text-[10px] text-slate-400">THỂ LỰC</div>
                <div className="mt-1 font-mono text-base font-bold text-emerald-300">
                  {bridge.config.maxStamina}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="font-mono text-[10px] text-slate-400">MA LỰC</div>
                <div className="mt-1 font-mono text-base font-bold text-sky-300">
                  {bridge.config.maxMana}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="font-mono text-[10px] text-slate-400">ATK KIẾM/CUNG</div>
                <div className="mt-1 font-mono text-base font-bold text-cyan-300">
                  {bridge.config.atk}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="font-mono text-[10px] text-slate-400">MATK PHÉP</div>
                <div className="mt-1 font-mono text-base font-bold text-violet-300">
                  {bridge.config.matk}
                </div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
                <div className="font-mono text-[10px] text-slate-400">NHÃN QUAN</div>
                <div className="mt-1 font-mono text-base font-bold text-amber-300">
                  {bridge.config.perception}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-800 pt-4">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                <span className="inline-flex items-center gap-1 font-mono text-cyan-300">
                  <Eye className="h-3.5 w-3.5" /> F Tâm Nhãn 0.3x
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-amber-300">
                  <Swords className="h-3.5 w-3.5" /> 1/2/3 Kiếm·Cung·Gậy
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-violet-300">
                  <Zap className="h-3.5 w-3.5" /> Z/X/C/V + E 4 Nguyên Tố
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-rose-300">
                  <Flame className="h-3.5 w-3.5" /> Hitbox 3D Thật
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
                  : !stageUnlocked
                  ? `Cần ${selectedRegion.unlockPercent}% Tinh Thông HK2`
                  : `Bước Vào ${selectedRegion.code}: ${selectedRegion.name}`}
              </button>
            </div>
          </section>
        </div>

        {/* Right 4 cols: Study Runes & Equipment Locker */}
        <div className="space-y-6 xl:col-span-4">
          {/* Mảnh Cổ Ngữ từ Lịch Sử Lỗi Sai */}
          <section className="hud-panel space-y-3 p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-sm font-bold text-white">
                  Mảnh Cổ Ngữ Học Thuật (3 Trụ Cột)
                </h2>
                <p className="text-[11px] text-slate-400">
                  Tự động mở khóa khi bạn giảm 3 nhóm lỗi sai &amp; tinh thông node HK2
                </p>
              </div>
              <Shield className="h-4 w-4 text-cyan-400" />
            </div>

            <div className="space-y-2.5">
              {bridge.runes.map((rune) => (
                <div
                  key={rune.id}
                  className={`rounded-xl border p-3 text-xs ${
                    rune.unlocked
                      ? 'border-cyan-400/45 bg-cyan-500/10'
                      : 'border-slate-800 bg-slate-950/60 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-white">{rune.name}</span>
                    <span
                      className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                        rune.unlocked
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {rune.unlocked ? 'ĐÃ KÍCH HOẠT' : 'CHƯA MỞ'}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[10px] text-amber-300/90">
                    {rune.sourceLabel}
                  </div>
                  <p className="mt-1 text-[11px] text-slate-300">{rune.effect}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Equipment Locker (Preserved 100%) */}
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
