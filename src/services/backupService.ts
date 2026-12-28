import { db, initializeDatabase } from '../db/database';
import type { BackupPayload } from '../types';
import { getTodayDateString } from './statCalculator';

export async function createBackupPayload(): Promise<BackupPayload> {
  const [
    heroProfile,
    settings,
    nodeProgress,
    customSubjects,
    rabbitHoles,
    dailyQuests,
    studySessions,
    blunderLogs,
    feynmanLogs,
    flashcards,
    bossRecords,
    quizAttempts,
    generatedQuestions,
    dailyActivityLogs,
    aiDiagnosisLogs,
    realGradeEntries,
    legacyRelics,
    subjectGradeMeta,
  ] = await Promise.all([
    db.heroProfile.toArray(),
    db.settings.toArray(),
    db.nodeProgress.toArray(),
    db.customSubjects.toArray(),
    db.rabbitHoles.toArray(),
    db.dailyQuests.toArray(),
    db.studySessions.toArray(),
    db.blunderLogs.toArray(),
    db.feynmanLogs.toArray(),
    db.flashcards.toArray(),
    db.bossRecords.toArray(),
    db.quizAttempts.toArray(),
    db.generatedQuestions.toArray(),
    db.dailyActivityLogs.toArray(),
    db.aiDiagnosisLogs.toArray(),
    db.realGradeEntries.toArray(),
    db.legacyRelics.toArray(),
    db.subjectGradeMeta.toArray(),
  ]);

  return {
    schemaVersion: 4,
    exportedAt: new Date().toISOString(),
    app: 'NEXUS_AWAKENING',
    data: {
      heroProfile,
      settings,
      nodeProgress,
      customSubjects,
      rabbitHoles,
      dailyQuests,
      studySessions,
      blunderLogs,
      feynmanLogs,
      flashcards,
      bossRecords,
      quizAttempts,
      generatedQuestions,
      dailyActivityLogs,
      aiDiagnosisLogs,
      realGradeEntries,
      legacyRelics,
      subjectGradeMeta,
    },
  };
}

export async function exportFullBackup(): Promise<string> {
  const payload = await createBackupPayload();
  const filename = `nexus-awakening-backup-${getTodayDateString()}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}

export async function importFullBackup(jsonString: string): Promise<{ ok: boolean; message: string }> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    return { ok: false, message: 'Tệp không phải định dạng JSON hợp lệ.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, message: 'Cấu trúc tệp sao lưu không hợp lệ.' };
  }

  const payload = parsed as Partial<BackupPayload>;
  if (payload.app !== 'NEXUS_AWAKENING' || !payload.data || typeof payload.data !== 'object') {
    return { ok: false, message: 'Tệp sao lưu không thuộc định dạng NEXUS AWAKENING.' };
  }

  const d = payload.data;

  await db.transaction(
    'rw',
    [
      db.heroProfile,
      db.settings,
      db.nodeProgress,
      db.customSubjects,
      db.rabbitHoles,
      db.dailyQuests,
      db.studySessions,
      db.blunderLogs,
      db.feynmanLogs,
      db.flashcards,
      db.bossRecords,
      db.quizAttempts,
      db.generatedQuestions,
      db.dailyActivityLogs,
      db.aiDiagnosisLogs,
      db.realGradeEntries,
      db.legacyRelics,
      db.subjectGradeMeta,
    ],
    async () => {
      await Promise.all([
        db.heroProfile.clear(),
        db.settings.clear(),
        db.nodeProgress.clear(),
        db.customSubjects.clear(),
        db.rabbitHoles.clear(),
        db.dailyQuests.clear(),
        db.studySessions.clear(),
        db.blunderLogs.clear(),
        db.feynmanLogs.clear(),
        db.flashcards.clear(),
        db.bossRecords.clear(),
        db.quizAttempts.clear(),
        db.generatedQuestions.clear(),
        db.dailyActivityLogs.clear(),
        db.aiDiagnosisLogs.clear(),
        db.realGradeEntries.clear(),
        db.legacyRelics.clear(),
        db.subjectGradeMeta.clear(),
      ]);

      if (Array.isArray(d.heroProfile) && d.heroProfile.length) await db.heroProfile.bulkPut(d.heroProfile);
      if (Array.isArray(d.settings) && d.settings.length) await db.settings.bulkPut(d.settings);
      if (Array.isArray(d.nodeProgress) && d.nodeProgress.length) await db.nodeProgress.bulkPut(d.nodeProgress);
      if (Array.isArray(d.customSubjects) && d.customSubjects.length) await db.customSubjects.bulkPut(d.customSubjects);
      if (Array.isArray(d.rabbitHoles) && d.rabbitHoles.length) await db.rabbitHoles.bulkPut(d.rabbitHoles);
      if (Array.isArray(d.dailyQuests) && d.dailyQuests.length) await db.dailyQuests.bulkPut(d.dailyQuests);
      if (Array.isArray(d.studySessions) && d.studySessions.length) await db.studySessions.bulkPut(d.studySessions);
      if (Array.isArray(d.blunderLogs) && d.blunderLogs.length) await db.blunderLogs.bulkPut(d.blunderLogs);
      if (Array.isArray(d.feynmanLogs) && d.feynmanLogs.length) await db.feynmanLogs.bulkPut(d.feynmanLogs);
      if (Array.isArray(d.flashcards) && d.flashcards.length) await db.flashcards.bulkPut(d.flashcards);
      if (Array.isArray(d.bossRecords) && d.bossRecords.length) await db.bossRecords.bulkPut(d.bossRecords);
      if (Array.isArray(d.quizAttempts) && d.quizAttempts.length) await db.quizAttempts.bulkPut(d.quizAttempts);
      if (Array.isArray(d.generatedQuestions) && d.generatedQuestions.length) {
        await db.generatedQuestions.bulkPut(d.generatedQuestions);
      }
      if (Array.isArray(d.dailyActivityLogs) && d.dailyActivityLogs.length) {
        await db.dailyActivityLogs.bulkPut(d.dailyActivityLogs);
      }
      if (Array.isArray(d.aiDiagnosisLogs) && d.aiDiagnosisLogs.length) {
        await db.aiDiagnosisLogs.bulkPut(d.aiDiagnosisLogs);
      }
      if (Array.isArray(d.realGradeEntries) && d.realGradeEntries.length) {
        await db.realGradeEntries.bulkPut(d.realGradeEntries);
      }
      if (Array.isArray(d.legacyRelics) && d.legacyRelics.length) {
        await db.legacyRelics.bulkPut(d.legacyRelics);
      }
      if (Array.isArray(d.subjectGradeMeta) && d.subjectGradeMeta.length) {
        await db.subjectGradeMeta.bulkPut(d.subjectGradeMeta);
      }
    }
  );

  await initializeDatabase();
  return { ok: true, message: 'Khôi phục toàn bộ dữ liệu sao lưu (kể cả Khế Ước Hiện Thực) thành công!' };
}

export async function resetAllLocalData(): Promise<void> {
  await db.delete();
  await db.open();
  await initializeDatabase();
}
