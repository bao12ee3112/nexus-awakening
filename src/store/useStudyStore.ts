import { create } from 'zustand';
import { SP_REWARDS } from '../config/gameBalance';
import { getAllSubjects } from '../data/subjects';
import { db, nodeProgressKey, syncSubjectNodes } from '../db/database';
import { createNewFlashcard, reviewFlashcardSM2 } from '../services/sm2Service';
import { soundService } from '../services/soundService';
import { getTodayDateString } from '../services/statCalculator';
import {
  getAntiBlunderMultiplier,
  getBloomMultiplier,
} from '../utils/progressionEngine';
import type {
  AiDiagnosisReport,
  BloomQuestion,
  BlunderRecord,
  BlunderTag,
  FeynmanRecord,
  FlashcardItem,
  GeneratedQuestionRecord,
  NodeProgressRecord,
  NodeStatus,
  QuizAttemptRecord,
  RabbitHoleNote,
  SM2Rating,
  StudySessionLog,
  SubjectDefinition,
} from '../types';
import { useHeroStore } from './useHeroStore';
import { useSystemStore } from './useSystemStore';

export type TimerMode = 'pomodoro' | 'flow';

interface StudyState {
  customSubjects: SubjectDefinition[];
  nodeProgressMap: Record<string, NodeProgressRecord>;
  rabbitHoles: RabbitHoleNote[];
  studySessions: StudySessionLog[];

  // Stage 2 & 3 collections
  blunderLogs: BlunderRecord[];
  quizAttempts: QuizAttemptRecord[];
  generatedQuestions: GeneratedQuestionRecord[];
  feynmanLogs: FeynmanRecord[];
  flashcards: FlashcardItem[];
  aiDiagnosisLogs: AiDiagnosisReport[];

  // Pomodoro + Flow Mode
  timerMode: TimerMode;
  timerRunning: boolean;
  timerSubjectId: string;
  pomodoroSecondsRemaining: number;
  pomodoroDurationMinutes: number;
  flowElapsedSeconds: number;
  sessionStartedAt: string | null;

  hydrate: () => Promise<void>;
  updateNodeStatus: (subjectId: string, nodeId: string, status: NodeStatus) => Promise<void>;
  addCustomSubject: (subject: SubjectDefinition) => Promise<void>;
  deleteCustomSubject: (subjectId: string) => Promise<void>;

  // Stage 2 & 3 Actions
  saveGeneratedQuestions: (subjectId: string, questions: BloomQuestion[]) => Promise<void>;
  recordQuizAttempt: (attempt: QuizAttemptRecord, blunders: BlunderRecord[]) => Promise<void>;
  updateBlunderTag: (blunderId: string, tag: BlunderTag) => Promise<void>;
  saveFeynmanRecord: (record: FeynmanRecord) => Promise<void>;
  saveAiDiagnosis: (report: AiDiagnosisReport) => Promise<void>;
  addFlashcard: (input: {
    subjectId: string;
    nodeId: string;
    frontMarkdown: string;
    backMarkdown: string;
    source: 'blunder' | 'user' | 'ai';
    sourceQuestionId?: string;
  }) => Promise<boolean>;
  generateFlashcardsFromBlunders: (subject: SubjectDefinition) => Promise<number>;
  reviewFlashcard: (cardId: string, rating: SM2Rating) => Promise<void>;
  deleteFlashcard: (cardId: string) => Promise<void>;

  // Rabbit-Hole Parking Lot (Ctrl+K)
  addRabbitHole: (input: { title: string; detail: string; subjectId?: string }) => Promise<void>;
  toggleRabbitHoleExplored: (id: string) => Promise<void>;
  deleteRabbitHole: (id: string) => Promise<void>;

  // Timer Actions
  setTimerSubject: (subjectId: string) => void;
  setPomodoroDuration: (minutes: number) => void;
  startTimer: () => void;
  pauseTimer: () => void;
  resetTimer: () => void;
  tickTimer: () => void;
  enterFlowMode: () => void;
  finishAndClaimSession: () => Promise<void>;
}

function buildProgressMap(records: NodeProgressRecord[]): Record<string, NodeProgressRecord> {
  const map: Record<string, NodeProgressRecord> = {};
  for (const r of records) {
    map[r.key] = r;
  }
  return map;
}

export const useStudyStore = create<StudyState>((set, get) => ({
  customSubjects: [],
  nodeProgressMap: {},
  rabbitHoles: [],
  studySessions: [],

  blunderLogs: [],
  quizAttempts: [],
  generatedQuestions: [],
  feynmanLogs: [],
  flashcards: [],
  aiDiagnosisLogs: [],

  timerMode: 'pomodoro',
  timerRunning: false,
  timerSubjectId: 'calculus-2',
  pomodoroSecondsRemaining: 25 * 60,
  pomodoroDurationMinutes: 25,
  flowElapsedSeconds: 0,
  sessionStartedAt: null,

  hydrate: async () => {
    const [
      customSubjects,
      progressList,
      rabbitHoles,
      rawSessions,
      blunderLogs,
      quizAttempts,
      generatedQuestions,
      feynmanLogs,
      flashcards,
      aiDiagnosisLogs,
    ] = await Promise.all([
      db.customSubjects.toArray(),
      db.nodeProgress.toArray(),
      db.rabbitHoles.orderBy('createdAt').reverse().toArray(),
      db.studySessions.toArray(),
      db.blunderLogs.orderBy('createdAt').reverse().toArray(),
      db.quizAttempts.orderBy('createdAt').reverse().toArray(),
      db.generatedQuestions.toArray(),
      db.feynmanLogs.orderBy('createdAt').reverse().toArray(),
      db.flashcards.toArray(),
      db.aiDiagnosisLogs.orderBy('createdAt').reverse().toArray(),
    ]);

    const studySessions = [...rawSessions]
      .sort((a, b) => (b.startedAt || '').localeCompare(a.startedAt || ''))
      .slice(0, 100);

    const settings = useSystemStore.getState().settings;
    const defaultMin = settings.defaultPomodoroMinutes || 25;

    set({
      customSubjects,
      nodeProgressMap: buildProgressMap(progressList),
      rabbitHoles,
      studySessions,
      blunderLogs,
      quizAttempts,
      generatedQuestions,
      feynmanLogs,
      flashcards,
      aiDiagnosisLogs,
      pomodoroDurationMinutes: defaultMin,
      pomodoroSecondsRemaining: defaultMin * 60,
    });
  },

  updateNodeStatus: async (subjectId, nodeId, status) => {
    const subjects = getAllSubjects(get().customSubjects);
    const subject = subjects.find((s) => s.id === subjectId);
    if (!subject) return;

    const key = nodeProgressKey(subjectId, nodeId);
    const current = get().nodeProgressMap[key];
    const now = new Date().toISOString();

    const updatedRecord: NodeProgressRecord = {
      key,
      subjectId,
      nodeId,
      status,
      masteryScore:
        status === 'mastered'
          ? 100
          : status === 'review_due'
          ? Math.max(55, current?.masteryScore || 55)
          : status === 'learning'
          ? Math.max(40, current?.masteryScore || 0)
          : current?.masteryScore || 0,
      studyCount: (current?.studyCount || 0) + 1,
      lastStudiedAt: now,
    };

    const recordsToPut: NodeProgressRecord[] = [updatedRecord];

    if (status === 'mastered') {
      for (const candidate of subject.nodes) {
        if (candidate.id === nodeId) continue;
        if (!candidate.prerequisites.includes(nodeId)) continue;
        const cKey = nodeProgressKey(subjectId, candidate.id);
        const cRec = get().nodeProgressMap[cKey];
        if (!cRec || cRec.status === 'locked') {
          const allPrereqsMet = candidate.prerequisites.every((pid) => {
            if (pid === nodeId) return true;
            return get().nodeProgressMap[nodeProgressKey(subjectId, pid)]?.status === 'mastered';
          });
          if (allPrereqsMet) {
            recordsToPut.push({
              key: cKey,
              subjectId,
              nodeId: candidate.id,
              status: 'available',
              masteryScore: cRec?.masteryScore || 0,
              studyCount: cRec?.studyCount || 0,
              lastStudiedAt: cRec?.lastStudiedAt || '',
            });
          }
        }
      }
    }

    await db.nodeProgress.bulkPut(recordsToPut);
    set((s) => {
      const nextMap = { ...s.nodeProgressMap };
      for (const rec of recordsToPut) {
        nextMap[rec.key] = rec;
      }
      return { nodeProgressMap: nextMap };
    });

    const hero = useHeroStore.getState();
    const becameMastered = current?.status !== 'mastered' && status === 'mastered';
    const becameLearning =
      (!current || current.status === 'available' || current.status === 'locked') &&
      status === 'learning';

    if (becameMastered) {
      await hero.awardStudyActivity({
        sp: SP_REWARDS.nodeMastered,
        subjectId,
        isArchivedSubject: subject.archived,
        mBloom: 1.35,
        emaTargets: { int: 85, str: 70 },
        reason: `Tinh thông node "${subject.nodes.find((n) => n.id === nodeId)?.title || nodeId}"`,
      });
      await hero.advanceQuestType('node_mastery', 1);
    } else if (becameLearning) {
      await hero.awardStudyActivity({
        sp: SP_REWARDS.nodeLearning,
        subjectId,
        isArchivedSubject: subject.archived,
        emaTargets: { int: 62 },
        reason: `Khởi động node "${subject.nodes.find((n) => n.id === nodeId)?.title || nodeId}"`,
      });
      await hero.advanceQuestType('node_mastery', 1);
    }
  },

  addCustomSubject: async (subject) => {
    const normalized: SubjectDefinition = { ...subject, isCustom: true, archived: false, semester: 'CUSTOM' };
    await db.customSubjects.put(normalized);
    await syncSubjectNodes([normalized]);
    const progressList = await db.nodeProgress.toArray();
    set((s) => ({
      customSubjects: [...s.customSubjects.filter((c) => c.id !== normalized.id), normalized],
      nodeProgressMap: buildProgressMap(progressList),
    }));
    useSystemStore.getState().pushNotification(
      'ĐÃ ĐĂNG KÝ MÔN HỌC MỚI',
      `Môn "${normalized.name}" đã được thêm vào Subject Registry (${normalized.nodes.length} node).`,
      'quest',
      5000
    );
  },

  deleteCustomSubject: async (subjectId) => {
    await db.customSubjects.delete(subjectId);
    await db.nodeProgress.where('subjectId').equals(subjectId).delete();
    set((s) => {
      const nextMap = { ...s.nodeProgressMap };
      for (const k of Object.keys(nextMap)) {
        if (nextMap[k].subjectId === subjectId) delete nextMap[k];
      }
      return {
        customSubjects: s.customSubjects.filter((c) => c.id !== subjectId),
        nodeProgressMap: nextMap,
      };
    });
  },

  saveGeneratedQuestions: async (subjectId, questions) => {
    const now = new Date().toISOString();
    const records: GeneratedQuestionRecord[] = questions.map((q) => ({
      ...q,
      subjectId,
      isAiGenerated: true,
      createdAt: now,
    }));
    await db.generatedQuestions.bulkPut(records);
    set((s) => ({
      generatedQuestions: [
        ...records,
        ...s.generatedQuestions.filter((old) => !records.some((r) => r.id === old.id)),
      ],
    }));
  },

  recordQuizAttempt: async (attempt, blunders) => {
    const subject = getAllSubjects(get().customSubjects).find((s) => s.id === attempt.subjectId);

    // Exact Stage 3 SP from Bloom breakdown: B1-2 = +3, B3-4 = +6, B5-6 = +12, wrong tagged = +1
    let spFromCorrect = 0;
    let weightedBloomSum = 0;
    let totalWeighted = 0;
    for (const [lvlStr, counts] of Object.entries(attempt.bloomBreakdown)) {
      const lvl = Number(lvlStr);
      const unitSp = lvl >= 5 ? SP_REWARDS.bloom56 : lvl >= 3 ? SP_REWARDS.bloom34 : SP_REWARDS.bloom12;
      spFromCorrect += counts.correct * unitSp;
      weightedBloomSum += getBloomMultiplier(lvl) * counts.total;
      totalWeighted += counts.total;
    }
    const mBloom = totalWeighted > 0 ? Number((weightedBloomSum / totalWeighted).toFixed(2)) : 1.0;
    const totalSp = spFromCorrect + blunders.length * SP_REWARDS.bloomWrongTagged;

    const avgSec = attempt.durationSeconds / Math.max(1, attempt.totalQuestions);
    const agiScore = avgSec <= 25 ? 92 : avgSec <= 40 ? 78 : avgSec <= 65 ? 60 : 42;

    const hero = useHeroStore.getState();
    const reward = await hero.awardStudyActivity({
      sp: totalSp,
      subjectId: attempt.subjectId,
      isArchivedSubject: subject?.archived,
      mBloom,
      mAntiBlunder: getAntiBlunderMultiplier(attempt.accuracyPercent, 0),
      questionsDelta: attempt.totalQuestions,
      emaTargets: {
        str: Math.min(100, Math.max(25, attempt.accuracyPercent * 0.9 + attempt.correctCount * 4)),
        dex: Math.max(25, attempt.accuracyPercent),
        agi: agiScore,
      },
      reason: `Hoàn thành Lò Rèn Bloom (${attempt.correctCount}/${attempt.totalQuestions} đúng)`,
    });

    const enrichedAttempt: QuizAttemptRecord = {
      ...attempt,
      spEarned: reward.spAwarded,
      expEarned: reward.expAwarded,
    };

    await db.transaction('rw', [db.quizAttempts, db.blunderLogs], async () => {
      await db.quizAttempts.put(enrichedAttempt);
      if (blunders.length > 0) {
        await db.blunderLogs.bulkPut(blunders);
      }
    });

    set((s) => ({
      quizAttempts: [enrichedAttempt, ...s.quizAttempts],
      blunderLogs: [...blunders, ...s.blunderLogs],
    }));

    await hero.recordQuestionsCompleted(attempt.totalQuestions);
  },

  updateBlunderTag: async (blunderId, tag) => {
    const existing = get().blunderLogs.find((b) => b.id === blunderId);
    if (!existing) return;
    const updated: BlunderRecord = { ...existing, tag };
    await db.blunderLogs.put(updated);
    set((s) => ({
      blunderLogs: s.blunderLogs.map((b) => (b.id === blunderId ? updated : b)),
    }));

    if (tag === 'concept_gap') {
      const key = nodeProgressKey(existing.subjectId, existing.nodeId);
      const rec = get().nodeProgressMap[key];
      if (rec && rec.status === 'mastered') {
        await get().updateNodeStatus(existing.subjectId, existing.nodeId, 'review_due');
      }
    } else {
      // Đánh dấu lỗi chủ quan -> hạ nhẹ DEX EMA để phản ánh trung thực trên Radar
      const hero = useHeroStore.getState();
      await hero.awardStudyActivity({
        sp: 0,
        emaTargets: { dex: tag === 'careless_error' ? 35 : 42 },
        silent: true,
      });
    }
  },

  saveFeynmanRecord: async (record) => {
    await db.feynmanLogs.put(record);
    set((s) => ({ feynmanLogs: [record, ...s.feynmanLogs] }));

    const subject = getAllSubjects(get().customSubjects).find((s) => s.id === record.subjectId);
    const spEarned = record.score >= 75 ? SP_REWARDS.feynmanPass75 : SP_REWARDS.feynmanEffort;

    await useHeroStore.getState().awardStudyActivity({
      sp: spEarned,
      subjectId: record.subjectId,
      isArchivedSubject: subject?.archived,
      mBloom: record.score >= 85 ? 1.8 : 1.35,
      emaTargets: { int: Math.max(25, record.score), wis: Math.max(30, record.score - 10) },
      reason: `Phòng Luyện Feynman: ${record.score}/100 điểm`,
    });

    if (record.score >= 85) {
      await get().updateNodeStatus(record.subjectId, record.nodeId, 'mastered');
    } else if (record.score >= 55) {
      const cur = get().nodeProgressMap[nodeProgressKey(record.subjectId, record.nodeId)];
      if (!cur || cur.status === 'available' || cur.status === 'locked') {
        await get().updateNodeStatus(record.subjectId, record.nodeId, 'learning');
      }
    }
  },

  saveAiDiagnosis: async (report) => {
    await db.aiDiagnosisLogs.put(report);
    set((s) => ({
      aiDiagnosisLogs: [report, ...s.aiDiagnosisLogs.filter((r) => r.id !== report.id)],
    }));
  },

  addFlashcard: async (input) => {
    const existingDup =
      input.sourceQuestionId &&
      get().flashcards.some(
        (c) => c.subjectId === input.subjectId && c.sourceQuestionId === input.sourceQuestionId
      );
    if (existingDup) return false;

    const card = createNewFlashcard(input);
    await db.flashcards.put(card);
    set((s) => ({ flashcards: [card, ...s.flashcards] }));
    return true;
  },

  generateFlashcardsFromBlunders: async (subject) => {
    const subjectBlunders = get().blunderLogs.filter((b) => b.subjectId === subject.id);
    const existingQIds = new Set(
      get()
        .flashcards.filter((c) => c.subjectId === subject.id && c.sourceQuestionId)
        .map((c) => c.sourceQuestionId as string)
    );
    const existingFronts = new Set(
      get()
        .flashcards.filter((c) => c.subjectId === subject.id)
        .map((c) => c.frontMarkdown.trim().toLowerCase())
    );

    const newCards: FlashcardItem[] = [];
    for (const blunder of subjectBlunders) {
      if (existingQIds.has(blunder.questionId)) continue;
      const question =
        subject.questions.find((q) => q.id === blunder.questionId) ||
        get().generatedQuestions.find((q) => q.id === blunder.questionId);

      const front = (blunder.promptMarkdown || question?.promptMarkdown || '').trim();
      const answer = blunder.correctAnswer || question?.correctAnswer || '';
      const explain = blunder.explanationMarkdown || question?.explanationMarkdown || '';
      if (!front || existingFronts.has(front.toLowerCase())) continue;

      const back = `**Đáp án đúng:** ${answer}\n\n${explain}${
        question?.commonBlunderHint ? `\n\n> **Bẫy sai ngu:** ${question.commonBlunderHint}` : ''
      }`;

      newCards.push(
        createNewFlashcard({
          subjectId: subject.id,
          nodeId: blunder.nodeId,
          frontMarkdown: front,
          backMarkdown: back,
          source: 'blunder',
          sourceQuestionId: blunder.questionId,
        })
      );
      existingQIds.add(blunder.questionId);
      existingFronts.add(front.toLowerCase());
    }

    if (newCards.length > 0) {
      await db.flashcards.bulkPut(newCards);
      set((s) => ({ flashcards: [...newCards, ...s.flashcards] }));
      useSystemStore.getState().pushNotification(
        `ĐÃ TẠO ${newCards.length} FLASHCARD SM-2`,
        'Tự động gom các câu từng làm sai thành thẻ ôn tập ngắt quãng.',
        'quest',
        4200
      );
    }

    return newCards.length;
  },

  reviewFlashcard: async (cardId, rating) => {
    const target = get().flashcards.find((c) => c.id === cardId);
    if (!target) return;
    const updated = reviewFlashcardSM2(target, rating);
    await db.flashcards.put(updated);
    set((s) => ({
      flashcards: s.flashcards.map((c) => (c.id === cardId ? updated : c)),
    }));
    await useHeroStore.getState().recordFlashcardReviewReward(target.subjectId, rating);
  },

  deleteFlashcard: async (cardId) => {
    await db.flashcards.delete(cardId);
    set((s) => ({ flashcards: s.flashcards.filter((c) => c.id !== cardId) }));
  },

  addRabbitHole: async ({ title, detail, subjectId }) => {
    const cleanTitle = title.trim();
    if (!cleanTitle) return;
    const note: RabbitHoleNote = {
      id: `rh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      detail: detail.trim(),
      subjectId,
      status: 'parked',
      createdAt: new Date().toISOString(),
    };
    await db.rabbitHoles.put(note);
    set((s) => ({ rabbitHoles: [note, ...s.rabbitHoles] }));
    await useHeroStore.getState().advanceQuestType('rabbit_hole_clear', 1);
    useSystemStore.getState().pushNotification(
      'ĐÃ ĐẬU "ẨN NHIỆM VỤ"',
      `"${cleanTitle}" đã được cất vào Bãi Đậu Hố Thỏ. Quay lại học sâu ngay nào!`,
      'info',
      3800
    );
  },

  toggleRabbitHoleExplored: async (id) => {
    const target = get().rabbitHoles.find((r) => r.id === id);
    if (!target) return;
    const nextStatus = target.status === 'parked' ? 'explored' : 'parked';
    const updated: RabbitHoleNote = {
      ...target,
      status: nextStatus,
      exploredAt: nextStatus === 'explored' ? new Date().toISOString() : undefined,
    };
    await db.rabbitHoles.put(updated);
    set((s) => ({
      rabbitHoles: s.rabbitHoles.map((r) => (r.id === id ? updated : r)),
    }));
    if (nextStatus === 'explored') {
      await useHeroStore.getState().awardStudyActivity({
        sp: 2,
        subjectId: target.subjectId,
        emaTargets: { wis: 68 },
        reason: `Giải mã Ẩn Nhiệm Vụ "${target.title}"`,
      });
    }
  },

  deleteRabbitHole: async (id) => {
    await db.rabbitHoles.delete(id);
    set((s) => ({ rabbitHoles: s.rabbitHoles.filter((r) => r.id !== id) }));
  },

  setTimerSubject: (subjectId) => set({ timerSubjectId: subjectId }),

  setPomodoroDuration: (minutes) => {
    const clamped = Math.max(5, Math.min(90, Math.round(minutes)));
    set((s) => ({
      pomodoroDurationMinutes: clamped,
      pomodoroSecondsRemaining: s.timerRunning ? s.pomodoroSecondsRemaining : clamped * 60,
    }));
  },

  startTimer: () => {
    const s = get();
    set({
      timerRunning: true,
      sessionStartedAt: s.sessionStartedAt || new Date().toISOString(),
    });
  },

  pauseTimer: () => set({ timerRunning: false }),

  resetTimer: () => {
    const min = get().pomodoroDurationMinutes;
    set({
      timerRunning: false,
      timerMode: 'pomodoro',
      pomodoroSecondsRemaining: min * 60,
      flowElapsedSeconds: 0,
      sessionStartedAt: null,
    });
  },

  tickTimer: () => {
    const s = get();
    if (!s.timerRunning) return;

    if (s.timerMode === 'pomodoro') {
      if (s.pomodoroSecondsRemaining > 1) {
        set({ pomodoroSecondsRemaining: s.pomodoroSecondsRemaining - 1 });
      } else {
        const { soundEnabled } = useSystemStore.getState().settings;
        soundService.playPomodoroComplete(soundEnabled);
        set({
          pomodoroSecondsRemaining: 0,
          timerMode: 'flow',
          flowElapsedSeconds: 0,
        });
        useSystemStore.getState().pushNotification(
          'HOÀN THÀNH PHIÊN 25 PHÚT — VÀO FLOW MODE!',
          'Đã sẵn sàng +30 SP! Tiếp tục học quá tải để cộng +10 SP mỗi 10 phút Flow.',
          'quest',
          6500
        );
      }
    } else {
      set({ flowElapsedSeconds: s.flowElapsedSeconds + 1 });
    }
  },

  enterFlowMode: () => {
    const s = get();
    const alreadyStudied = Math.max(0, s.pomodoroDurationMinutes * 60 - s.pomodoroSecondsRemaining);
    set({
      timerMode: 'flow',
      timerRunning: true,
      flowElapsedSeconds: s.timerMode === 'flow' ? s.flowElapsedSeconds : alreadyStudied,
      sessionStartedAt: s.sessionStartedAt || new Date().toISOString(),
    });
    useSystemStore.getState().pushNotification(
      'KÍCH HOẠT CHẾ ĐỘ QUÁ TẢI (FLOW MODE)',
      'Đồng hồ đếm xuôi không giới hạn: +10 SP cho mỗi 10 phút Flow Mode!',
      'info',
      4000
    );
  },

  finishAndClaimSession: async () => {
    const s = get();
    const totalSeconds =
      s.timerMode === 'flow'
        ? s.pomodoroDurationMinutes * 60 +
          (s.pomodoroSecondsRemaining === 0
            ? s.flowElapsedSeconds
            : Math.max(0, s.flowElapsedSeconds - s.pomodoroDurationMinutes * 60))
        : Math.max(0, s.pomodoroDurationMinutes * 60 - s.pomodoroSecondsRemaining);

    const effectiveMinutes = Math.max(1, Math.round(totalSeconds / 60));
    const flowOvertimeMin = Math.max(0, effectiveMinutes - s.pomodoroDurationMinutes);
    const spEarned =
      effectiveMinutes >= s.pomodoroDurationMinutes
        ? SP_REWARDS.pomodoro25 + Math.floor(flowOvertimeMin / 10) * SP_REWARDS.flowPer10Min
        : Math.max(2, Math.round((effectiveMinutes / 25) * SP_REWARDS.pomodoro25));

    const subject = getAllSubjects(s.customSubjects).find((x) => x.id === s.timerSubjectId);
    const nowIso = new Date().toISOString();

    const hero = useHeroStore.getState();
    const res = await hero.awardStudyActivity({
      sp: spEarned,
      subjectId: s.timerSubjectId,
      isArchivedSubject: subject?.archived,
      minutesDelta: effectiveMinutes,
      emaTargets: { vit: Math.min(95, 55 + effectiveMinutes * 1.1) },
      reason: `Hoàn thành ${effectiveMinutes}p ${s.timerMode === 'flow' ? 'Flow Mode' : 'Pomodoro'}`,
    });

    const log: StudySessionLog = {
      id: `sess-${Date.now()}`,
      subjectId: s.timerSubjectId,
      date: getTodayDateString(),
      startedAt: s.sessionStartedAt || nowIso,
      endedAt: nowIso,
      durationMinutes: effectiveMinutes,
      mode: s.timerMode,
      expEarned: res.expAwarded,
    };

    await db.studySessions.put(log);
    set({
      studySessions: [log, ...s.studySessions],
      timerRunning: false,
      timerMode: 'pomodoro',
      pomodoroSecondsRemaining: s.pomodoroDurationMinutes * 60,
      flowElapsedSeconds: 0,
      sessionStartedAt: null,
    });

    await hero.recordStudyMinutes(effectiveMinutes);
  },
}));
