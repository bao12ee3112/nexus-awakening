import { create } from 'zustand';
import { db, DEFAULT_SETTINGS } from '../db/database';
import { soundService } from '../services/soundService';
import type {
  AppRoute,
  AppSettings,
  NotificationVariant,
  SubjectTierTab,
  SystemNotification,
} from '../types';

interface SystemState {
  initialized: boolean;
  route: AppRoute;
  selectedSubjectId: string;
  selectedNodeId: string | null;
  subjectTierTab: SubjectTierTab;
  focusMode: boolean;
  rabbitHoleOpen: boolean;
  createSubjectModalOpen: boolean;
  limitBreakOverlayOpen: boolean;
  settings: AppSettings;
  notifications: SystemNotification[];

  hydrate: () => Promise<void>;
  setRoute: (route: AppRoute) => void;
  openSubject: (subjectId: string, nodeId?: string | null, tab?: SubjectTierTab) => void;
  setSelectedNodeId: (nodeId: string | null) => void;
  setSubjectTierTab: (tab: SubjectTierTab) => void;
  setFocusMode: (value: boolean) => void;
  toggleFocusMode: () => void;
  setRabbitHoleOpen: (open: boolean) => void;
  setCreateSubjectModalOpen: (open: boolean) => void;
  setLimitBreakOverlayOpen: (open: boolean) => void;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  pushNotification: (
    title: string,
    message: string,
    variant?: NotificationVariant,
    durationMs?: number
  ) => void;
  dismissNotification: (id: string) => void;
}

export const useSystemStore = create<SystemState>((set, get) => ({
  initialized: false,
  route: 'hub',
  selectedSubjectId: 'calculus-2',
  selectedNodeId: null,
  subjectTierTab: 'knowledge',
  focusMode: false,
  rabbitHoleOpen: false,
  createSubjectModalOpen: false,
  limitBreakOverlayOpen: false,
  settings: DEFAULT_SETTINGS,
  notifications: [],

  hydrate: async () => {
    const saved = await db.settings.get('app-settings');
    set({
      settings: saved ? { ...DEFAULT_SETTINGS, ...saved } : DEFAULT_SETTINGS,
      initialized: true,
    });
  },

  setRoute: (route) => set({ route }),

  openSubject: (subjectId, nodeId = null, tab = 'knowledge') =>
    set({
      route: 'subject',
      selectedSubjectId: subjectId,
      selectedNodeId: nodeId,
      subjectTierTab: tab,
    }),

  setSelectedNodeId: (nodeId) => set({ selectedNodeId: nodeId }),

  setSubjectTierTab: (tab) => set({ subjectTierTab: tab }),

  setFocusMode: (value) => set({ focusMode: value }),

  toggleFocusMode: () => set((s) => ({ focusMode: !s.focusMode })),

  setRabbitHoleOpen: (open) => set({ rabbitHoleOpen: open }),

  setCreateSubjectModalOpen: (open) => set({ createSubjectModalOpen: open }),

  setLimitBreakOverlayOpen: (open) => set({ limitBreakOverlayOpen: open }),

  updateSettings: async (patch) => {
    const next: AppSettings = { ...get().settings, ...patch, id: 'app-settings' };
    await db.settings.put(next);
    set({ settings: next });
  },

  pushNotification: (title, message, variant = 'info', durationMs = 4600) => {
    const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const { soundEnabled } = get().settings;

    if (variant === 'level_up') {
      soundService.playLevelUpFanfare(soundEnabled);
    } else if (variant === 'limit_break') {
      soundService.playLimitBreakAlert(soundEnabled);
    } else {
      soundService.playNotificationChime(soundEnabled);
    }

    const item: SystemNotification = {
      id,
      title,
      message,
      variant,
      durationMs,
      createdAt: Date.now(),
    };

    set((s) => ({ notifications: [...s.notifications.slice(-3), item] }));

    if (durationMs > 0) {
      window.setTimeout(() => {
        get().dismissNotification(id);
      }, durationMs);
    }
  },

  dismissNotification: (id) =>
    set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),
}));
