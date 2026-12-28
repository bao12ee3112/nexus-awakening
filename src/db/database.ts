import Dexie, { type Table } from 'dexie';
import type {
  AiDiagnosisReport,
  AppSettings,
  BlunderRecord,
  BossDefeatRecord,
  DailyActivityLog,
  DailyQuest,
  FeynmanRecord,
  FlashcardItem,
  GeneratedQuestionRecord,
  HeroProfile,
  LegacyRelic,
  NodeProgressRecord,
  QuizAttemptRecord,
  RabbitHoleNote,
  RealGradeEntry,
  StudySessionLog,
  SubjectDefinition,
  SubjectGradeMeta,
} from '../types';
import {
  createZeroCoreStats,
  createZeroLegacyCombatBonus,
  DEFAULT_HK1_RELICS,
} from '../config/realLifeRewards';
import { BUILT_IN_SUBJECTS } from '../data/subjects';
import { getTodayDateString, isYesterday } from '../services/statCalculator';

export const DEFAULT_HERO_PROFILE = (todayDate: string): HeroProfile => ({
  id: 'hero',
  name: 'Thức Tỉnh Giả',
  level: 1,
  exp: 0,
  sp: 0,
  streakDays: 1,
  lastStudyDate: todayDate,
  coreStats: {
    int: 28,
    str: 24,
    dex: 30,
    agi: 26,
    vit: 32,
    wis: 25,
  },
  dailyTargetMinutes: 50,
  dailyTargetQuestions: 6,
  dailyTargetSp: 100,
  todaySp: 0,
  todaySpBySubject: {},
  todayMindPurgeCount: 0,
  todayFlashcardSp: 0,
  todayFlashcardCount: 0,
  todayOrtho3dClaimed: false,
  subjectLastStudied: {},
  todayMinutes: 0,
  todayQuestions: 0,
  todayDate,
  dungeonSecondsUsedToday: 0,
  limitBreakTriggeredToday: false,
  limitBreakCount: 0,
  unlockedTitles: ['Người Tập Sự'],
  activeTitle: 'Người Tập Sự',
  unlockedEquipment: [
    {
      id: 'eq-starter-blade',
      name: 'Bút Thức Tỉnh Khởi Nguyên',
      rarity: 'common',
      slot: 'weapon',
      bonusStat: 'int',
      bonusValue: 2,
      glowColor: '#00F0FF',
      description: 'Vũ khí khởi đầu của mọi Anh Hùng tri thức.',
    },
  ],
  equippedWeapon: 'eq-starter-blade',
  skillLevels: {},
  skillEvolutionPoints: 0,
  raidBossTickets: 0,
  legacyFlatBonus: createZeroCoreStats(),
  legacyCombatFlatBonus: createZeroLegacyCombatBonus(),
  sealShards: 0,
  glorySeals: 0,
  gloryPassDate: undefined,
  realLifeBadges: [],
  scholarshipTitle: null,
  scholarshipExpBonus: 0,
  gpaTarget: 3.8,
  weaponHonorGlow: null,
});

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'app-settings',
  geminiApiKey: '',
  geminiModel: 'gemini-2.5-flash',
  aiMode: 'auto',
  dailyTargetSp: 100,
  singleSubjectExamMode: false,
  dailyDungeonLimitMinutes: 15,
  devPreview3D: false,
  soundEnabled: true,
  defaultPomodoroMinutes: 25,
  autoFocusMode: true,
};

export function createDefaultDailyQuests(todayDate: string): DailyQuest[] {
  return [
    {
      id: `quest-${todayDate}-pomodoro`,
      date: todayDate,
      title: 'Phiên Tập Trung Khởi Động',
      description: 'Hoàn thành 1 phiên Pomodoro 25 phút (+30 SP).',
      type: 'study_minutes',
      target: 25,
      progress: 0,
      expReward: 60,
      completed: false,
      claimed: false,
    },
    {
      id: `quest-${todayDate}-node`,
      date: todayDate,
      title: 'Khai Mở Bản Chất HK2',
      description: 'Đánh dấu đang học hoặc tinh thông 1 node trong 4 môn HK2.',
      type: 'node_mastery',
      target: 1,
      progress: 0,
      expReward: 45,
      completed: false,
      claimed: false,
    },
    {
      id: `quest-${todayDate}-questions`,
      date: todayDate,
      title: 'Rèn Luyện Phản Xạ Bloom',
      description: 'Hoàn thành 3 câu hỏi nhận thức từ Lò Rèn Bloom.',
      type: 'questions',
      target: 3,
      progress: 0,
      expReward: 55,
      completed: false,
      claimed: false,
    },
    {
      id: `quest-${todayDate}-focus`,
      date: todayDate,
      title: 'Kỷ Luật Không Phân Tâm',
      description: 'Lưu lại hoặc giải mã 1 Ẩn Nhiệm Vụ trong Bãi Đậu "Hố Thỏ" (Ctrl+K).',
      type: 'rabbit_hole_clear',
      target: 1,
      progress: 0,
      expReward: 35,
      completed: false,
      claimed: false,
    },
  ];
}

export class NexusAwakeningDB extends Dexie {
  heroProfile!: Table<HeroProfile, string>;
  settings!: Table<AppSettings, string>;
  nodeProgress!: Table<NodeProgressRecord, string>;
  customSubjects!: Table<SubjectDefinition, string>;
  rabbitHoles!: Table<RabbitHoleNote, string>;
  dailyQuests!: Table<DailyQuest, string>;
  studySessions!: Table<StudySessionLog, string>;
  blunderLogs!: Table<BlunderRecord, string>;
  feynmanLogs!: Table<FeynmanRecord, string>;
  flashcards!: Table<FlashcardItem, string>;
  bossRecords!: Table<BossDefeatRecord, string>;
  quizAttempts!: Table<QuizAttemptRecord, string>;
  generatedQuestions!: Table<GeneratedQuestionRecord, string>;
  dailyActivityLogs!: Table<DailyActivityLog, string>;
  aiDiagnosisLogs!: Table<AiDiagnosisReport, string>;
  realGradeEntries!: Table<RealGradeEntry, string>;
  legacyRelics!: Table<LegacyRelic, string>;
  subjectGradeMeta!: Table<SubjectGradeMeta, string>;

  constructor() {
    super('NexusAwakeningDB');

    this.version(1).stores({
      heroProfile: 'id',
      settings: 'id',
      nodeProgress: 'key, subjectId, nodeId, status',
      customSubjects: 'id, category',
      rabbitHoles: 'id, status, subjectId, createdAt',
      dailyQuests: 'id, date, type',
      studySessions: 'id, subjectId, date',
      blunderLogs: 'id, subjectId, nodeId, tag, createdAt',
      feynmanLogs: 'id, subjectId, nodeId, createdAt',
      flashcards: 'id, subjectId, nodeId, dueDate',
      bossRecords: 'id, subjectId, bossId, defeatedAt',
    });

    this.version(2)
      .stores({
        heroProfile: 'id',
        settings: 'id',
        nodeProgress: 'key, subjectId, nodeId, status',
        customSubjects: 'id, category',
        rabbitHoles: 'id, status, subjectId, createdAt',
        dailyQuests: 'id, date, type',
        studySessions: 'id, subjectId, date',
        blunderLogs: 'id, subjectId, nodeId, tag, createdAt',
        feynmanLogs: 'id, subjectId, nodeId, createdAt',
        flashcards: 'id, subjectId, nodeId, nextReviewDate',
        bossRecords: 'id, subjectId, bossId, defeatedAt',
        quizAttempts: 'id, subjectId, createdAt',
        generatedQuestions: 'id, subjectId, nodeId, bloomLevel',
      })
      .upgrade(async (tx) => {
        const today = getTodayDateString();
        await tx
          .table('flashcards')
          .toCollection()
          .modify((card: Record<string, unknown>) => {
            if (typeof card.interval !== 'number') {
              card.interval = typeof card.intervalDays === 'number' ? card.intervalDays : 1;
            }
            if (typeof card.nextReviewDate !== 'string') {
              card.nextReviewDate = typeof card.dueDate === 'string' ? card.dueDate : today;
            }
            if (typeof card.easeFactor !== 'number') card.easeFactor = 2.5;
            if (typeof card.repetitions !== 'number') card.repetitions = 0;
          });
      });

    // Version 3: Thêm dailyActivityLogs (Heatmap) và aiDiagnosisLogs (Giám Định AI)
    this.version(3)
      .stores({
        heroProfile: 'id',
        settings: 'id',
        nodeProgress: 'key, subjectId, nodeId, status',
        customSubjects: 'id, category',
        rabbitHoles: 'id, status, subjectId, createdAt',
        dailyQuests: 'id, date, type',
        studySessions: 'id, subjectId, date',
        blunderLogs: 'id, subjectId, nodeId, tag, createdAt',
        feynmanLogs: 'id, subjectId, nodeId, createdAt',
        flashcards: 'id, subjectId, nodeId, nextReviewDate',
        bossRecords: 'id, subjectId, bossId, defeatedAt',
        quizAttempts: 'id, subjectId, createdAt',
        generatedQuestions: 'id, subjectId, nodeId, bloomLevel',
        dailyActivityLogs: 'date',
        aiDiagnosisLogs: 'id, createdAt',
      })
      .upgrade(async (tx) => {
        await tx
          .table('heroProfile')
          .toCollection()
          .modify((hero: Record<string, unknown>) => {
            if (typeof hero.dailyTargetSp !== 'number') hero.dailyTargetSp = 100;
            if (typeof hero.todaySp !== 'number') hero.todaySp = 0;
            if (!hero.todaySpBySubject) hero.todaySpBySubject = {};
            if (typeof hero.todayMindPurgeCount !== 'number') hero.todayMindPurgeCount = 0;
            if (typeof hero.todayFlashcardSp !== 'number') hero.todayFlashcardSp = 0;
            if (typeof hero.todayFlashcardCount !== 'number') hero.todayFlashcardCount = 0;
            if (typeof hero.todayOrtho3dClaimed !== 'boolean') hero.todayOrtho3dClaimed = false;
            if (!hero.subjectLastStudied) hero.subjectLastStudied = {};
          });

        await tx
          .table('settings')
          .toCollection()
          .modify((s: Record<string, unknown>) => {
            if (typeof s.dailyTargetSp !== 'number') s.dailyTargetSp = 100;
            if (typeof s.singleSubjectExamMode !== 'boolean') s.singleSubjectExamMode = false;
          });
      });

    // Version 4: Khế Ước Hiện Thực — realGradeEntries, legacyRelics, subjectGradeMeta
    this.version(4)
      .stores({
        heroProfile: 'id',
        settings: 'id',
        nodeProgress: 'key, subjectId, nodeId, status',
        customSubjects: 'id, category',
        rabbitHoles: 'id, status, subjectId, createdAt',
        dailyQuests: 'id, date, type',
        studySessions: 'id, subjectId, date',
        blunderLogs: 'id, subjectId, nodeId, tag, createdAt',
        feynmanLogs: 'id, subjectId, nodeId, createdAt',
        flashcards: 'id, subjectId, nodeId, nextReviewDate',
        bossRecords: 'id, subjectId, bossId, defeatedAt',
        quizAttempts: 'id, subjectId, createdAt',
        generatedQuestions: 'id, subjectId, nodeId, bloomLevel',
        dailyActivityLogs: 'date',
        aiDiagnosisLogs: 'id, createdAt',
        realGradeEntries: 'id, semester, subjectId, assessmentType',
        legacyRelics: 'id, semester, subjectId',
        subjectGradeMeta: 'id, semester, subjectId',
      })
      .upgrade(async (tx) => {
        await tx
          .table('heroProfile')
          .toCollection()
          .modify((hero: Record<string, unknown>) => {
            if (!hero.legacyFlatBonus) hero.legacyFlatBonus = createZeroCoreStats();
            if (!hero.legacyCombatFlatBonus) hero.legacyCombatFlatBonus = createZeroLegacyCombatBonus();
            if (typeof hero.sealShards !== 'number') hero.sealShards = 0;
            if (typeof hero.glorySeals !== 'number') hero.glorySeals = 0;
            if (!Array.isArray(hero.realLifeBadges)) hero.realLifeBadges = [];
            if (typeof hero.scholarshipExpBonus !== 'number') hero.scholarshipExpBonus = 0;
            if (typeof hero.gpaTarget !== 'number') hero.gpaTarget = 3.8;
            if (hero.scholarshipTitle === undefined) hero.scholarshipTitle = null;
            if (hero.weaponHonorGlow === undefined) hero.weaponHonorGlow = null;
          });
      });
  }
}

export const db = new NexusAwakeningDB();

export function nodeProgressKey(subjectId: string, nodeId: string): string {
  return `${subjectId}::${nodeId}`;
}

export async function syncSubjectNodes(subjects: SubjectDefinition[]): Promise<void> {
  const existing = await db.nodeProgress.toArray();
  const existingKeys = new Set(existing.map((r) => r.key));
  const toAdd: NodeProgressRecord[] = [];

  for (const subject of subjects) {
    for (const node of subject.nodes) {
      const key = nodeProgressKey(subject.id, node.id);
      if (!existingKeys.has(key)) {
        toAdd.push({
          key,
          subjectId: subject.id,
          nodeId: node.id,
          status: node.prerequisites.length === 0 ? 'available' : 'locked',
          masteryScore: 0,
          studyCount: 0,
          lastStudiedAt: '',
        });
      }
    }
  }

  if (toAdd.length > 0) {
    await db.nodeProgress.bulkPut(toAdd);
  }
}

export async function ensureDefaultHk1Relics(): Promise<void> {
  const existing = await db.legacyRelics.toArray();
  const existingIds = new Set(existing.map((r) => r.id));
  const missing = DEFAULT_HK1_RELICS.filter((r) => !existingIds.has(r.id));
  if (missing.length > 0) {
    await db.legacyRelics.bulkPut(missing);
  }
}

let initPromise: Promise<void> | null = null;

export async function initializeDatabase(): Promise<void> {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const today = getTodayDateString();

    let hero = await db.heroProfile.get('hero');
    if (!hero) {
      hero = DEFAULT_HERO_PROFILE(today);
      await db.heroProfile.put(hero);
    } else {
      let needsPut = false;
      const defaults = DEFAULT_HERO_PROFILE(today);
      const patched: HeroProfile = {
        ...defaults,
        ...hero,
        coreStats: {
          int: Math.min(100, Math.max(10, hero.coreStats?.int ?? 28)),
          str: Math.min(100, Math.max(10, hero.coreStats?.str ?? 24)),
          dex: Math.min(100, Math.max(10, hero.coreStats?.dex ?? 30)),
          agi: Math.min(100, Math.max(10, hero.coreStats?.agi ?? 26)),
          vit: Math.min(100, Math.max(10, hero.coreStats?.vit ?? 32)),
          wis: Math.min(100, Math.max(10, hero.coreStats?.wis ?? 25)),
        },
        todaySpBySubject: hero.todaySpBySubject || {},
        subjectLastStudied: hero.subjectLastStudied || {},
        skillLevels: hero.skillLevels || {},
        raidBossTickets: hero.raidBossTickets ?? 0,
        legacyFlatBonus: {
          ...createZeroCoreStats(),
          ...(hero.legacyFlatBonus || {}),
        },
        legacyCombatFlatBonus: {
          ...createZeroLegacyCombatBonus(),
          ...(hero.legacyCombatFlatBonus || {}),
        },
        sealShards: hero.sealShards ?? 0,
        glorySeals: hero.glorySeals ?? 0,
        realLifeBadges: Array.isArray(hero.realLifeBadges) ? hero.realLifeBadges : [],
        scholarshipTitle: hero.scholarshipTitle ?? null,
        scholarshipExpBonus: hero.scholarshipExpBonus ?? 0,
        gpaTarget: hero.gpaTarget ?? 3.8,
        weaponHonorGlow: hero.weaponHonorGlow ?? null,
      };
      if (
        hero.dailyTargetSp === undefined ||
        hero.todaySp === undefined ||
        hero.todaySpBySubject === undefined ||
        hero.subjectLastStudied === undefined ||
        hero.todayMindPurgeCount === undefined ||
        hero.todayFlashcardSp === undefined ||
        hero.todayFlashcardCount === undefined ||
        hero.todayOrtho3dClaimed === undefined ||
        hero.skillLevels === undefined ||
        hero.raidBossTickets === undefined ||
        hero.legacyFlatBonus === undefined ||
        hero.legacyCombatFlatBonus === undefined ||
        hero.sealShards === undefined ||
        hero.glorySeals === undefined ||
        hero.realLifeBadges === undefined ||
        hero.scholarshipExpBonus === undefined ||
        hero.gpaTarget === undefined
      ) {
        needsPut = true;
      }

      if (patched.todayDate !== today) {
        const studiedYesterday =
          isYesterday(patched.lastStudyDate, today) &&
          (patched.todaySp > 0 || patched.todayMinutes > 0 || patched.todayQuestions > 0);
        patched.todayDate = today;
        patched.todaySp = 0;
        patched.todaySpBySubject = {};
        patched.todayMindPurgeCount = 0;
        patched.todayFlashcardSp = 0;
        patched.todayFlashcardCount = 0;
        patched.todayOrtho3dClaimed = false;
        patched.todayMinutes = 0;
        patched.todayQuestions = 0;
        patched.dungeonSecondsUsedToday = 0;
        patched.limitBreakTriggeredToday = false;
        patched.streakDays = studiedYesterday ? patched.streakDays + 1 : 0;
        needsPut = true;
      }

      if (needsPut) {
        await db.heroProfile.put(patched);
      }
    }

    const existingSettings = await db.settings.get('app-settings');
    if (!existingSettings) {
      await db.settings.put(DEFAULT_SETTINGS);
    } else if (
      existingSettings.dailyTargetSp === undefined ||
      existingSettings.singleSubjectExamMode === undefined
    ) {
      await db.settings.put({
        ...DEFAULT_SETTINGS,
        ...existingSettings,
      });
    }

    const customSubjects = await db.customSubjects.toArray();
    await syncSubjectNodes([...BUILT_IN_SUBJECTS, ...customSubjects]);
    await ensureDefaultHk1Relics();

    const todaysQuests = await db.dailyQuests.where('date').equals(today).toArray();
    if (todaysQuests.length === 0) {
      await db.dailyQuests.bulkPut(createDefaultDailyQuests(today));
    }
  })();

  try {
    await initPromise;
  } finally {
    initPromise = null;
  }
}
