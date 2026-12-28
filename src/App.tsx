import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, ShieldCheck } from 'lucide-react';
import { initializeDatabase } from './db/database';
import { useHeroStore } from './store/useHeroStore';
import { useRealityStore } from './store/useRealityStore';
import { useStudyStore } from './store/useStudyStore';
import { useSystemStore } from './store/useSystemStore';
import { DesktopGuard } from './components/DesktopGuard';
import { Sidebar } from './components/Sidebar';
import { TopHudBar } from './components/TopHudBar';
import { SystemNotificationStack } from './components/SystemNotificationStack';
import { RabbitHoleModal } from './components/RabbitHoleModal';
import { CreateSubjectModal } from './components/CreateSubjectModal';
import { LimitBreakOverlay } from './components/LimitBreakOverlay';
import { RealityHonorModal } from './components/reality/RealityHonorModal';
import { CommandHubPage } from './pages/CommandHubPage';
import { SubjectWorkspacePage } from './pages/SubjectWorkspacePage';
import { StatusPage } from './pages/StatusPage';
import { RealityPactPage } from './pages/RealityPactPage';
import { DungeonPage } from './pages/DungeonPage';
import { SettingsPage } from './pages/SettingsPage';

export function App() {
  const initialized = useSystemStore((s) => s.initialized);
  const route = useSystemStore((s) => s.route);
  const rabbitHoleOpen = useSystemStore((s) => s.rabbitHoleOpen);
  const setRabbitHoleOpen = useSystemStore((s) => s.setRabbitHoleOpen);
  const createSubjectModalOpen = useSystemStore((s) => s.createSubjectModalOpen);
  const setCreateSubjectModalOpen = useSystemStore((s) => s.setCreateSubjectModalOpen);
  const toggleFocusMode = useSystemStore((s) => s.toggleFocusMode);
  const pushNotification = useSystemStore((s) => s.pushNotification);
  const hydrateSystem = useSystemStore((s) => s.hydrate);

  const hydrateHero = useHeroStore((s) => s.hydrate);
  const hydrateStudy = useStudyStore((s) => s.hydrate);
  const hydrateReality = useRealityStore((s) => s.hydrate);
  const tickTimer = useStudyStore((s) => s.tickTimer);
  const timerRunning = useStudyStore((s) => s.timerRunning);

  // Hydrate Dexie -> Zustand
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        await initializeDatabase();
        await hydrateSystem();
        await Promise.all([hydrateHero(), hydrateStudy(), hydrateReality()]);
        if (active) {
          pushNotification(
            'HỆ THỐNG ĐÃ THỨC TỈNH',
            'Chào mừng trở lại NEXUS AWAKENING. Nhấn Ctrl+K bất cứ lúc nào để cất nhanh "Ẩn Nhiệm Vụ".',
            'info',
            4200
          );
        }
      } catch (err) {
        console.error('Lỗi khởi tạo/đồng bộ IndexedDB:', err);
      }
    })();
    return () => {
      active = false;
    };
  }, [hydrateSystem, hydrateHero, hydrateStudy, hydrateReality, pushNotification]);

  // Global Pomodoro / Flow Mode ticker
  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      tickTimer();
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, tickTimer]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setRabbitHoleOpen(!rabbitHoleOpen);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        toggleFocusMode();
        return;
      }
      if (e.key === 'Escape') {
        if (rabbitHoleOpen) setRabbitHoleOpen(false);
        if (createSubjectModalOpen) setCreateSubjectModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    rabbitHoleOpen,
    createSubjectModalOpen,
    setRabbitHoleOpen,
    setCreateSubjectModalOpen,
    toggleFocusMode,
  ]);

  if (!initialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas text-slate-200">
        <div className="hud-panel-glow flex flex-col items-center gap-4 px-10 py-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 ring-1 ring-cyan-400/40">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-cyan-200">
            <Loader2 className="h-4 w-4 animate-spin" />
            Đang đồng bộ Hệ Thống NEXUS...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen bg-canvas text-slate-100">
      {/* Subtle atmospheric dark glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-[420px] w-[420px] rounded-full bg-cyan-500/6 blur-[120px]" />
        <div className="absolute -bottom-48 -right-40 h-[460px] w-[460px] rounded-full bg-violet-500/6 blur-[140px]" />
      </div>

      <DesktopGuard />
      <Sidebar />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <TopHudBar />
        <main className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
            >
              {route === 'hub' && <CommandHubPage />}
              {route === 'subject' && <SubjectWorkspacePage />}
              {route === 'status' && <StatusPage />}
              {route === 'reality' && <RealityPactPage />}
              {route === 'dungeon' && <DungeonPage />}
              {route === 'settings' && <SettingsPage />}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <RabbitHoleModal />
      <CreateSubjectModal />
      <LimitBreakOverlay />
      <RealityHonorModal />
      <SystemNotificationStack />
    </div>
  );
}

export default App;
