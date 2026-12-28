import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  Edit3,
  GraduationCap,
  HelpCircle,
  Lock,
  Plus,
  RotateCcw,
  Save,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
} from 'lucide-react';
import {
  ASSESSMENT_META,
  ASSESSMENT_ORDER,
  computeAssessmentReward,
  convertScore10ToMyBK,
  getDefaultGpa4ForLetter,
  HK2_SUBJECT_GRADE_CONFIG,
  LEGACY_STAT_AXIS_CAP,
  LETTER_GRADE_OPTIONS,
  QUICK_DRAFT_HK1_SCORES,
  REAL_GRADE_RANK_TIERS,
  SPECIAL_REAL_LIFE_BADGES,
} from '../config/realLifeRewards';
import { getActiveSubjects, getArchivedSubjectIds } from '../data/subjects';
import { getTodayDateString } from '../services/statCalculator';
import { useHeroStore } from '../store/useHeroStore';
import {
  computeGpaSummary,
  gradeEntryKey,
  subjectMetaKey,
  useRealityStore,
  type SaveGradeInput,
} from '../store/useRealityStore';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';
import type {
  AssessmentType,
  CoreStats,
  LegacyRelic,
  LetterGrade,
  SemesterCode,
} from '../types';
import { evaluateDailySpProgress } from '../utils/progressionEngine';
import { AddHk1SubjectModal } from '../components/reality/AddHk1SubjectModal';

type RealityTab = 'hk1' | 'hk2';

interface SubjectCardDescriptor {
  semester: SemesterCode;
  subjectId: string;
  subjectCode: string;
  subjectName: string;
  defaultCredits: number;
  accentColor: string;
  primaryStats: [keyof CoreStats, keyof CoreStats];
  relic?: LegacyRelic;
  canOpenStudySpace?: boolean;
}

export function RealityPactPage() {
  const profile = useHeroStore((s) => s.profile);
  const activateGlorySeal = useHeroStore((s) => s.activateGlorySeal);

  const customSubjects = useStudyStore((s) => s.customSubjects);
  const settings = useSystemStore((s) => s.settings);
  const openSubject = useSystemStore((s) => s.openSubject);
  const setRoute = useSystemStore((s) => s.setRoute);

  const entries = useRealityStore((s) => s.entries);
  const relics = useRealityStore((s) => s.relics);
  const subjectMeta = useRealityStore((s) => s.subjectMeta);
  const saveGradeEntry = useRealityStore((s) => s.saveGradeEntry);
  const saveMultipleGrades = useRealityStore((s) => s.saveMultipleGrades);
  const saveSubjectMeta = useRealityStore((s) => s.saveSubjectMeta);
  const addCustomHk1Subject = useRealityStore((s) => s.addCustomHk1Subject);
  const deleteCustomHk1Subject = useRealityStore((s) => s.deleteCustomHk1Subject);
  const setGpaTarget = useRealityStore((s) => s.setGpaTarget);

  const [activeTab, setActiveTab] = useState<RealityTab>('hk1');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [showFormulaGuide, setShowFormulaGuide] = useState(false);
  const [draftScores, setDraftScores] = useState<Record<string, string>>({});
  const [quickDraftActive, setQuickDraftActive] = useState(false);

  const activeHk2Subjects = useMemo(() => getActiveSubjects(customSubjects), [customSubjects]);
  const archivedIds = useMemo(() => getArchivedSubjectIds(customSubjects), [customSubjects]);

  const gpa = useMemo(
    () => computeGpaSummary(entries, relics, subjectMeta, activeHk2Subjects),
    [entries, relics, subjectMeta, activeHk2Subjects]
  );

  const spEval = evaluateDailySpProgress({
    todaySpBySubject: profile.todaySpBySubject || {},
    dailyTargetSp: settings.dailyTargetSp || profile.dailyTargetSp || 100,
    singleSubjectExamMode: settings.singleSubjectExamMode,
    archivedSubjectIds: archivedIds,
    fallbackTotalSp: profile.todaySp || 0,
  });
  const gloryPassActive = profile.gloryPassDate === getTodayDateString();
  const canUseGlorySeal =
    !spEval.unlockedDungeon && !gloryPassActive && (profile.glorySeals || 0) > 0;

  const hk1Cards: SubjectCardDescriptor[] = useMemo(
    () =>
      relics.map((r) => ({
        semester: 'HK1',
        subjectId: r.subjectId,
        subjectCode: r.subjectCode,
        subjectName: r.subjectName,
        defaultCredits: r.defaultCredits,
        accentColor: r.accentColor,
        primaryStats: r.primaryStats,
        relic: r,
      })),
    [relics]
  );

  const hk2Cards: SubjectCardDescriptor[] = useMemo(
    () =>
      activeHk2Subjects.map((s) => ({
        semester: 'HK2',
        subjectId: s.id,
        subjectCode: s.code,
        subjectName: s.name,
        defaultCredits: HK2_SUBJECT_GRADE_CONFIG[s.id]?.defaultCredits ?? 3,
        accentColor: s.accentColor,
        primaryStats: HK2_SUBJECT_GRADE_CONFIG[s.id]?.primaryStats ?? ['int', 'str'],
        canOpenStudySpace: true,
      })),
    [activeHk2Subjects]
  );

  const visibleCards = activeTab === 'hk1' ? hk1Cards : hk2Cards;

  const getFieldValue = (semester: SemesterCode, subjectId: string, assessment: AssessmentType): string => {
    const k = gradeEntryKey(semester, subjectId, assessment);
    if (draftScores[k] !== undefined) return draftScores[k];
    const saved = entries[k];
    return saved !== undefined ? String(saved.score10) : '';
  };

  const setFieldValue = (
    semester: SemesterCode,
    subjectId: string,
    assessment: AssessmentType,
    raw: string
  ) => {
    const k = gradeEntryKey(semester, subjectId, assessment);
    setDraftScores((prev) => ({ ...prev, [k]: raw }));
  };

  const handleSaveSingle = async (
    card: SubjectCardDescriptor,
    assessment: AssessmentType
  ) => {
    const raw = getFieldValue(card.semester, card.subjectId, assessment).trim().replace(',', '.');
    if (!raw) return;
    const parsed = Number(raw);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 10) return;

    await saveGradeEntry({
      semester: card.semester,
      subjectId: card.subjectId,
      subjectName: card.subjectName,
      subjectCode: card.subjectCode,
      assessmentType: assessment,
      score10: parsed,
    });

    const k = gradeEntryKey(card.semester, card.subjectId, assessment);
    setDraftScores((prev) => {
      const copy = { ...prev };
      delete copy[k];
      return copy;
    });
  };

  const handleSaveCardBatch = async (card: SubjectCardDescriptor) => {
    const batch: SaveGradeInput[] = [];
    const keysToClear: string[] = [];

    for (const assessment of ASSESSMENT_ORDER) {
      const raw = getFieldValue(card.semester, card.subjectId, assessment).trim().replace(',', '.');
      if (!raw) continue;
      const parsed = Number(raw);
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 10) continue;

      const k = gradeEntryKey(card.semester, card.subjectId, assessment);
      const saved = entries[k];
      // Chỉ gửi những cột có bản nháp hoặc chưa lưu (hoặc nếu người dùng bấm lưu toàn bộ môn)
      if (draftScores[k] !== undefined || !saved) {
        batch.push({
          semester: card.semester,
          subjectId: card.subjectId,
          subjectName: card.subjectName,
          subjectCode: card.subjectCode,
          assessmentType: assessment,
          score10: parsed,
        });
        keysToClear.push(k);
      }
    }

    if (batch.length === 0) {
      // Nếu tất cả đều đã lưu, kiểm tra cột đầu tiên đã lưu để báo idempotent rõ ràng
      const firstSaved = ASSESSMENT_ORDER.find(
        (t) => entries[gradeEntryKey(card.semester, card.subjectId, t)] !== undefined
      );
      if (firstSaved) {
        const saved = entries[gradeEntryKey(card.semester, card.subjectId, firstSaved)];
        await saveGradeEntry({
          semester: card.semester,
          subjectId: card.subjectId,
          subjectName: card.subjectName,
          subjectCode: card.subjectCode,
          assessmentType: firstSaved,
          score10: saved.score10,
        });
      }
      return;
    }

    await saveMultipleGrades(batch);
    setDraftScores((prev) => {
      const next = { ...prev };
      for (const k of keysToClear) delete next[k];
      return next;
    });
  };

  const handlePopulateQuickDraftHk1 = () => {
    const nextDraft: Record<string, string> = { ...draftScores };
    for (const [subjectId, cols] of Object.entries(QUICK_DRAFT_HK1_SCORES)) {
      for (const [col, val] of Object.entries(cols) as Array<[AssessmentType, number]>) {
        const k = gradeEntryKey('HK1', subjectId, col);
        nextDraft[k] = String(val);
      }
    }
    setDraftScores(nextDraft);
    setQuickDraftActive(true);
    setActiveTab('hk1');
  };

  const handleConfirmQuickDraftHk1 = async () => {
    const batch: SaveGradeInput[] = [];
    const keysToClear: string[] = [];

    for (const card of hk1Cards) {
      for (const assessment of ASSESSMENT_ORDER) {
        const k = gradeEntryKey('HK1', card.subjectId, assessment);
        const raw = draftScores[k]?.trim().replace(',', '.');
        if (!raw) continue;
        const parsed = Number(raw);
        if (Number.isNaN(parsed) || parsed < 0 || parsed > 10) continue;
        batch.push({
          semester: 'HK1',
          subjectId: card.subjectId,
          subjectName: card.subjectName,
          subjectCode: card.subjectCode,
          assessmentType: assessment,
          score10: parsed,
        });
        keysToClear.push(k);
      }
    }

    if (batch.length > 0) {
      await saveMultipleGrades(batch);
    }

    setDraftScores((prev) => {
      const next = { ...prev };
      for (const k of keysToClear) delete next[k];
      return next;
    });
    setQuickDraftActive(false);
  };

  const handleClearQuickDraftHk1 = () => {
    setDraftScores((prev) => {
      const next = { ...prev };
      for (const key of Object.keys(next)) {
        if (key.startsWith('HK1::')) delete next[key];
      }
      return next;
    });
    setQuickDraftActive(false);
  };

  const gpaTarget = profile.gpaTarget || 3.8;
  const gpaNumeric = gpa.cumulativeGpa4 ?? 0;
  const gpaBarPct = Math.min(100, Math.round((gpaNumeric / 4.0) * 100));

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-6">
      {/* Top Banner + Scholarship GPA Progress */}
      <section className="hud-panel-glow hud-bracket p-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12 xl:items-center">
          {/* Title & Discipline Rule */}
          <div className="space-y-2.5 xl:col-span-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/18 px-2.5 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-amber-200 ring-1 ring-amber-400/40">
                <ScrollText className="h-3.5 w-3.5" />
                [ KHẾ ƯỚC HIỆN THỰC ]
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/12 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-400/30">
                <ShieldCheck className="h-3 w-3" />
                Idempotent &amp; Không cộng SP ngày
              </span>
            </div>

            <h1 className="font-display text-2xl font-bold text-white">
              Di Sản HK1 &amp; Thưởng Điểm Thật Ngoài Đời
            </h1>
            <p className="text-xs leading-relaxed text-slate-300">
              Quy đổi điểm thi, Lab, BTL và Tổng kết thật trên MyBK thành <strong>EXP</strong>,{' '}
              <strong>Thánh Vật Di Sản</strong> (trần <strong className="font-mono text-amber-300">+{LEGACY_STAT_AXIS_CAP}/trục</strong>, không làm lệch EMA Radar),{' '}
              <strong>Vé Raid Boss</strong> và <strong>Ấn Ký Vinh Quang</strong>.
            </p>

            {/* Quick currencies & Glory Seal CTA */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="rounded-lg border border-fuchsia-400/35 bg-fuchsia-500/12 px-2.5 py-1 font-mono text-[11px] font-bold text-fuchsia-200">
                Ấn Ký Vinh Quang: {profile.glorySeals || 0}
              </span>
              <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-emerald-200">
                Mảnh Ấn Ký: {profile.sealShards || 0}
              </span>
              <span className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-2.5 py-1 font-mono text-[11px] font-semibold text-amber-200">
                Vé Raid: {profile.raidBossTickets || 0}
              </span>
              {canUseGlorySeal && (
                <button
                  id="btn-use-glory-seal-reality"
                  type="button"
                  onClick={async () => {
                    const ok = await activateGlorySeal();
                    if (ok) setRoute('dungeon');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-fuchsia-500 px-3 py-1 font-mono text-[11px] font-bold text-slate-950 transition-colors hover:bg-fuchsia-400"
                >
                  <Crown className="h-3.5 w-3.5" />
                  Dùng 1 Ấn Ký Mở Hầm Ngục 15p
                </button>
              )}
            </div>
          </div>

          {/* Scholarship GPA Progress Box */}
          <div
            id="scholarship-gpa-panel"
            className="space-y-3 border-t border-slate-800/80 pt-4 xl:col-span-7 xl:border-l xl:border-t-0 xl:pl-6 xl:pt-0"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-cyan-300" />
                <div>
                  <div className="font-display text-sm font-bold text-white">
                    Thanh Tiến Độ Học Bổng (GPA Tích Lũy Trọng Số Tín Chỉ)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    ≥ 3.6: <em>Học Giả Xuất Sắc (+3% EXP)</em> · ≥ 3.8: <em>Ứng Viên Học Bổng (+5% EXP)</em>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-slate-400">Mục tiêu:</span>
                {[3.6, 3.8, 3.9, 4.0].map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => void setGpaTarget(t)}
                    className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold transition-colors ${
                      Math.abs(gpaTarget - t) < 0.01
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-900 text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.toFixed(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* 3 GPA cards: HK1, HK2, Cumulative */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="font-mono text-[10px] uppercase text-slate-400">GPA HK1 (Di Sản)</div>
                <div id="gpa-hk1-value" className="mt-1 font-mono text-2xl font-bold text-cyan-300">
                  {gpa.hk1Gpa4 !== null ? gpa.hk1Gpa4.toFixed(2) : '—'}
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  {gpa.hk1Credits} tín chỉ đã tính
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                <div className="font-mono text-[10px] uppercase text-slate-400">GPA HK2 (Hiện Tại)</div>
                <div id="gpa-hk2-value" className="mt-1 font-mono text-2xl font-bold text-violet-300">
                  {gpa.hk2Gpa4 !== null ? gpa.hk2Gpa4.toFixed(2) : '—'}
                </div>
                <div className="font-mono text-[10px] text-slate-500">
                  {gpa.hk2Credits} tín chỉ đã tính
                </div>
              </div>

              <div
                className={`rounded-xl border p-3 ${
                  gpaNumeric >= 3.8
                    ? 'border-amber-400/60 bg-amber-500/12'
                    : gpaNumeric >= 3.6
                    ? 'border-emerald-400/50 bg-emerald-500/10'
                    : 'border-slate-800 bg-slate-950/70'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[10px] uppercase text-slate-300">
                  <span>GPA Tích Lũy</span>
                  <span className="text-amber-300">Mục tiêu {gpaTarget.toFixed(2)}</span>
                </div>
                <div
                  id="gpa-cumulative-value"
                  className="mt-1 font-mono text-2xl font-bold text-white"
                >
                  {gpa.cumulativeGpa4 !== null ? gpa.cumulativeGpa4.toFixed(2) : '—'}
                  <span className="text-xs font-normal text-slate-400"> / 4.00</span>
                </div>
                <div className="font-mono text-[10px] font-semibold text-emerald-300">
                  {gpa.scholarshipTitle
                    ? `${gpa.scholarshipTitle} (${gpa.scholarshipLabel})`
                    : `${gpa.totalCredits} TC · Chưa đạt mốc 3.6`}
                </div>
              </div>
            </div>

            {/* Visual GPA Scale Bar with 3.6 & 3.8 markers */}
            <div className="relative pt-1">
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-900 ring-1 ring-slate-800">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    gpaNumeric >= 3.8
                      ? 'bg-gradient-to-r from-cyan-400 via-emerald-400 to-amber-400'
                      : gpaNumeric >= 3.6
                      ? 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                      : 'bg-gradient-to-r from-cyan-500 to-violet-400'
                  }`}
                  style={{ width: `${gpaBarPct}%` }}
                />
              </div>
              {/* 3.6 marker at 90% */}
              <div
                className="absolute top-0 h-5 w-0.5 bg-emerald-300"
                style={{ left: '90%' }}
                title="Mốc 3.60 — Học Giả Xuất Sắc (+3% EXP)"
              />
              {/* 3.8 marker at 95% */}
              <div
                className="absolute top-0 h-5 w-0.5 bg-amber-300"
                style={{ left: '95%' }}
                title="Mốc 3.80 — Ứng Viên Học Bổng (+5% EXP)"
              />
              <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-slate-400">
                <span>0.00</span>
                <span>2.00</span>
                <span className="text-emerald-300">3.60 (+3% EXP)</span>
                <span className="text-amber-300">3.80 (+5% EXP)</span>
                <span>4.00</span>
              </div>
            </div>
          </div>
        </div>

        {/* Collapsible Reward & MyBK Reference Guide */}
        <div className="mt-5 border-t border-slate-800/80 pt-3">
          <button
            type="button"
            onClick={() => setShowFormulaGuide((v) => !v)}
            className="flex items-center gap-1.5 text-xs font-medium text-cyan-300 transition-colors hover:text-cyan-200"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            Xem Bảng Thưởng Hệ 10, Hệ Số Cột Điểm &amp; Quy Đổi MyBK
            {showFormulaGuide ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {showFormulaGuide && (
            <div className="mt-3 grid grid-cols-1 gap-4 rounded-xl border border-slate-800 bg-slate-950/75 p-4 text-xs lg:grid-cols-2">
              <div className="space-y-2">
                <div className="font-mono text-[11px] font-bold uppercase text-amber-300">
                  Bảng Xếp Hạng Thưởng Điểm Thật (Nhân Hệ Số Cột · Math.floor)
                </div>
                <div className="space-y-1.5">
                  {REAL_GRADE_RANK_TIERS.map((tier) => (
                    <div
                      key={tier.rank}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-800/90 bg-slate-900/60 px-3 py-1.5"
                    >
                      <span className="font-mono font-bold text-white">{tier.label}</span>
                      <span className="font-mono text-[11px] text-slate-300">
                        +{tier.baseExp} EXP
                        {tier.baseLegacyStats > 0 ? ` · +${tier.baseLegacyStats} Legacy` : ''}
                        {tier.sealShards > 0 ? ` · +${tier.sealShards} Mảnh ấn ký` : ''}
                        {tier.raidBossTickets > 0 ? ` · +1 Vé Raid` : ''}
                        {tier.skillEvolutionPoints > 0 ? ` · +1 Tiến Hóa KN` : ''}
                        {tier.glorySeals > 0 ? ` · +1 Ấn Ký Vinh Quang & Glow 3D` : ''}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <div>
                  <div className="font-mono text-[11px] font-bold uppercase text-cyan-300">
                    Hệ Số Theo Cột Điểm
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {ASSESSMENT_ORDER.map((t) => (
                      <span
                        key={t}
                        className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1 font-mono text-[11px] text-slate-200"
                      >
                        {ASSESSMENT_META[t].shortLabel}:{' '}
                        <strong className="text-cyan-300">x{ASSESSMENT_META[t].multiplier}</strong>
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="font-mono text-[11px] font-bold uppercase text-emerald-300">
                    Quy Đổi Mặc Định Hệ 10 → MyBK (Chỉnh tay được cho từng môn)
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {LETTER_GRADE_OPTIONS.map((row) => (
                      <span
                        key={row.letter}
                        className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300"
                      >
                        ≥{row.minScore10}: <strong className="text-white">{row.letter}</strong> ({row.defaultGpa4.toFixed(1)})
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Legacy Flat Bonus Summary Strip */}
      <section className="hud-panel flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-amber-300">
            <Award className="h-4 w-4" />
            Chỉ Số Di Sản Đang Cộng Vào Chiến Đấu 3D (Trần +{LEGACY_STAT_AXIS_CAP}/trục):
          </span>
          {(['int', 'str', 'dex', 'agi', 'vit', 'wis'] as Array<keyof CoreStats>).map((axis) => {
            const val = profile.legacyFlatBonus?.[axis] || 0;
            return (
              <span
                key={axis}
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold ${
                  val > 0
                    ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/40'
                    : 'bg-slate-900 text-slate-500'
                }`}
              >
                {axis.toUpperCase()} +{val}/{LEGACY_STAT_AXIS_CAP}
              </span>
            );
          })}
          {(profile.legacyCombatFlatBonus?.atk || 0) > 0 && (
            <span className="rounded-md bg-orange-500/18 px-2 py-0.5 font-mono text-[11px] font-bold text-orange-200 ring-1 ring-orange-400/35">
              +{profile.legacyCombatFlatBonus.atk} ATK
            </span>
          )}
          {(profile.legacyCombatFlatBonus?.def || 0) > 0 && (
            <span className="rounded-md bg-emerald-500/18 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-200 ring-1 ring-emerald-400/35">
              +{profile.legacyCombatFlatBonus.def} DEF
            </span>
          )}
          {(profile.legacyCombatFlatBonus?.mp || 0) > 0 && (
            <span className="rounded-md bg-sky-500/18 px-2 py-0.5 font-mono text-[11px] font-bold text-sky-200 ring-1 ring-sky-400/35">
              +{profile.legacyCombatFlatBonus.mp} MP
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setRoute('status')}
          className="text-xs font-semibold text-cyan-300 hover:text-cyan-200"
        >
          Xem trên Bảng Trạng Thái →
        </button>
      </section>

      {/* Main 2-Tab Navigation + Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/80 p-1">
          <button
            id="tab-reality-hk1"
            type="button"
            onClick={() => setActiveTab('hk1')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
              activeTab === 'hk1'
                ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/45'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Award className="h-4 w-4" />
            1. Di Sản HK1 (Lưu trữ &amp; Thánh Vật · {hk1Cards.length})
          </button>
          <button
            id="tab-reality-hk2"
            type="button"
            onClick={() => setActiveTab('hk2')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition-all ${
              activeTab === 'hk2'
                ? 'bg-violet-500/20 text-violet-200 ring-1 ring-violet-400/45'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            2. Bảng Ghi Nhận Điểm HK2 ({hk2Cards.length} môn đang học)
          </button>
        </div>

        {activeTab === 'hk1' && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              id="btn-quick-fill-hk1"
              type="button"
              onClick={handlePopulateQuickDraftHk1}
              className="hud-btn-ghost py-2 text-xs text-amber-200 hover:border-amber-400/50"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Nhập thử nhanh điểm thành phần HK1
            </button>
            <button
              id="btn-add-hk1-subject"
              type="button"
              onClick={() => setAddModalOpen(true)}
              className="hud-btn-primary py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              + Thêm môn HK1 khác
            </button>
          </div>
        )}
      </div>

      {/* Quick Draft Confirmation Banner (never auto-saves fake grades!) */}
      {quickDraftActive && activeTab === 'hk1' && (
        <div
          id="quick-draft-hk1-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/55 bg-amber-500/12 px-4 py-3 text-xs"
        >
          <div className="text-amber-100">
            <strong>Bản nháp gợi ý HK1 đã được điền vào các ô nhập (CHƯA lưu):</strong> Bạn có thể sửa lại theo điểm thật của mình hoặc bấm xác nhận để ghi nhận thưởng &amp; mở Thánh Vật.
          </div>
          <div className="flex items-center gap-2">
            <button
              id="btn-clear-quick-draft-hk1"
              type="button"
              onClick={handleClearQuickDraftHk1}
              className="hud-btn-ghost py-1.5 text-xs"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Xóa nháp
            </button>
            <button
              id="btn-confirm-quick-draft-hk1"
              type="button"
              onClick={() => void handleConfirmQuickDraftHk1()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Xác nhận Lưu Bản Nháp HK1
            </button>
          </div>
        </div>
      )}

      {/* Subject Cards List */}
      <div className="space-y-5">
        {visibleCards.map((card) => {
          const mKey = subjectMetaKey(card.semester, card.subjectId);
          const meta = subjectMeta[mKey];
          const gpaRow = gpa.perSubject[mKey];
          const credits = meta?.credits ?? card.defaultCredits;
          const manualEnabled = Boolean(meta?.manualOverrideEnabled);

          // Special milestone trackers for Physics 1 & Chemistry
          const phys1ProjectScore = entries[gradeEntryKey('HK1', 'hk1-physics-1', 'project')]?.score10;
          const chemLabScore = entries[gradeEntryKey('HK1', 'hk1-general-chem', 'lab')]?.score10;

          return (
            <article
              key={`${card.semester}-${card.subjectId}`}
              id={`reality-card-${card.semester}-${card.subjectId}`}
              className="hud-panel overflow-hidden p-5"
            >
              {/* Card Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="rounded px-2 py-0.5 font-mono text-[11px] font-bold uppercase"
                      style={{
                        backgroundColor: `${card.accentColor}22`,
                        color: card.accentColor,
                      }}
                    >
                      {card.semester} · {card.subjectCode}
                    </span>
                    <span className="rounded bg-slate-900 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                      Trục Di Sản: {card.primaryStats[0].toUpperCase()} &amp; {card.primaryStats[1].toUpperCase()}
                    </span>
                    {card.relic && (
                      <span
                        className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                          card.relic.unlocked
                            ? 'bg-amber-500/20 text-amber-200 ring-1 ring-amber-400/45'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {card.relic.unlocked ? (
                          <Unlock className="h-3 w-3 text-amber-300" />
                        ) : (
                          <Lock className="h-3 w-3" />
                        )}
                        Thánh Vật: {card.relic.relicName}
                      </span>
                    )}
                  </div>

                  <h2 className="font-display text-lg font-bold text-white">
                    {card.subjectName}
                  </h2>

                  {card.relic && (
                    <p className="max-w-2xl text-xs text-slate-400">
                      {card.relic.relicDescription}
                    </p>
                  )}

                  {/* Special HK1 Milestone Badges */}
                  {card.subjectId === 'hk1-physics-1' && (
                    <div
                      className={`mt-1 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                        (phys1ProjectScore ?? 0) >= 9.0
                          ? 'border-sky-400/50 bg-sky-500/15 text-sky-200'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                      Huy hiệu <strong>{SPECIAL_REAL_LIFE_BADGES.simulationEngineer.name}</strong> (BTL ≥ 9.0):{' '}
                      {(phys1ProjectScore ?? 0) >= 9.0
                        ? `ĐÃ MỞ (+${SPECIAL_REAL_LIFE_BADGES.simulationEngineer.defBonus} DEF & Ánh sáng phụ 3D)`
                        : 'Chưa mở — Nhập cột BTL ≥ 9.0 để mở khóa'}
                    </div>
                  )}

                  {card.subjectId === 'hk1-general-chem' && (
                    <div
                      className={`mt-1 inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                        (chemLabScore ?? 0) >= 10.0
                          ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
                          : 'border-slate-800 bg-slate-950/60 text-slate-400'
                      }`}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-emerald-300" />
                      Huy hiệu <strong>{SPECIAL_REAL_LIFE_BADGES.goldenLabHands.name}</strong> (Lab = 10.0):{' '}
                      {(chemLabScore ?? 0) >= 10.0
                        ? `ĐÃ MỞ (+${SPECIAL_REAL_LIFE_BADGES.goldenLabHands.dexBonus} DEX Di Sản & Ánh sáng phụ 3D)`
                        : 'Chưa mở — Nhập cột Thí nghiệm = 10.0 để mở khóa'}
                    </div>
                  )}
                </div>

                {/* Right: Credits + MyBK Letter/GPA4 Override + Actions */}
                <div className="flex flex-wrap items-center gap-3">
                  {/* Credits */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-xs">
                    <label
                      htmlFor={`credits-${card.semester}-${card.subjectId}`}
                      className="block font-mono text-[10px] uppercase text-slate-400"
                    >
                      Tín chỉ
                    </label>
                    <input
                      id={`credits-${card.semester}-${card.subjectId}`}
                      type="number"
                      min={1}
                      max={10}
                      value={credits}
                      onChange={(e) => {
                        const c = Math.max(1, Math.min(10, Number(e.target.value) || 1));
                        void saveSubjectMeta({
                          semester: card.semester,
                          subjectId: card.subjectId,
                          credits: c,
                          manualOverrideEnabled: manualEnabled,
                          manualLetter: meta?.manualLetter,
                          manualGpa4: meta?.manualGpa4,
                        });
                      }}
                      className="mt-0.5 w-14 rounded bg-slate-900 px-2 py-0.5 font-mono text-sm font-bold text-white ring-1 ring-slate-700 focus:outline-none focus:ring-cyan-400"
                    />
                  </div>

                  {/* MyBK Conversion + Manual Override */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase text-slate-400">
                        Quy đổi MyBK
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextEnabled = !manualEnabled;
                          const fallbackLetter = gpaRow?.letter || 'A';
                          const fallbackGpa4 = gpaRow?.gpa4 ?? getDefaultGpa4ForLetter(fallbackLetter);
                          void saveSubjectMeta({
                            semester: card.semester,
                            subjectId: card.subjectId,
                            credits,
                            manualOverrideEnabled: nextEnabled,
                            manualLetter: meta?.manualLetter || fallbackLetter,
                            manualGpa4: meta?.manualGpa4 ?? fallbackGpa4,
                          });
                        }}
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-bold transition-colors ${
                          manualEnabled
                            ? 'bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <Edit3 className="h-2.5 w-2.5" />
                        {manualEnabled ? 'Đang chỉnh tay' : 'Chỉnh tay'}
                      </button>
                    </div>

                    {manualEnabled ? (
                      <div className="mt-1 flex items-center gap-1.5">
                        <select
                          aria-label="Điểm chữ MyBK thủ công"
                          value={meta?.manualLetter || gpaRow?.letter || 'A'}
                          onChange={(e) => {
                            const letter = e.target.value as LetterGrade;
                            void saveSubjectMeta({
                              semester: card.semester,
                              subjectId: card.subjectId,
                              credits,
                              manualOverrideEnabled: true,
                              manualLetter: letter,
                              manualGpa4: getDefaultGpa4ForLetter(letter),
                            });
                          }}
                          className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-xs font-bold text-cyan-200 ring-1 ring-slate-700"
                        >
                          {LETTER_GRADE_OPTIONS.map((o) => (
                            <option key={o.letter} value={o.letter}>
                              {o.letter}
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          aria-label="Điểm hệ 4 MyBK thủ công"
                          min={0}
                          max={4}
                          step={0.1}
                          value={meta?.manualGpa4 ?? gpaRow?.gpa4 ?? 4.0}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            if (Number.isNaN(val)) return;
                            void saveSubjectMeta({
                              semester: card.semester,
                              subjectId: card.subjectId,
                              credits,
                              manualOverrideEnabled: true,
                              manualLetter: meta?.manualLetter || gpaRow?.letter || 'A',
                              manualGpa4: val,
                            });
                          }}
                          className="w-16 rounded bg-slate-900 px-1.5 py-0.5 font-mono text-xs font-bold text-emerald-300 ring-1 ring-slate-700"
                        />
                      </div>
                    ) : (
                      <div className="mt-1 flex items-baseline gap-2 font-mono">
                        <span className="text-sm font-bold text-cyan-300">
                          {gpaRow?.letter ?? '—'}
                        </span>
                        <span className="text-xs text-emerald-300">
                          {gpaRow?.gpa4 !== null && gpaRow?.gpa4 !== undefined
                            ? `${gpaRow.gpa4.toFixed(1)} / 4.0`
                            : 'Chưa có điểm'}
                        </span>
                        {gpaRow?.isEstimatedFromComponents && (
                          <span className="text-[9px] text-slate-500">(tạm tính)</span>
                        )}
                      </div>
                    )}
                  </div>

                  {card.canOpenStudySpace && (
                    <button
                      type="button"
                      onClick={() => openSubject(card.subjectId)}
                      className="hud-btn-ghost py-2 text-xs"
                    >
                      Vào Học
                      <ArrowRight className="h-3.5 w-3.5 text-cyan-300" />
                    </button>
                  )}

                  {card.relic?.isCustom && (
                    <button
                      type="button"
                      onClick={() => void deleteCustomHk1Subject(card.subjectId)}
                      title="Xóa môn HK1 tùy chỉnh"
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 transition-colors hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* 5 Assessment Columns Grid */}
              <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-5">
                {ASSESSMENT_ORDER.map((assessment) => {
                  const key = gradeEntryKey(card.semester, card.subjectId, assessment);
                  const saved = entries[key];
                  const valStr = getFieldValue(card.semester, card.subjectId, assessment);
                  const parsed = valStr.trim() === '' ? null : Number(valStr.replace(',', '.'));
                  const validScore =
                    parsed !== null && !Number.isNaN(parsed) && parsed >= 0 && parsed <= 10
                      ? parsed
                      : null;

                  const preview =
                    validScore !== null ? computeAssessmentReward(validScore, assessment) : null;
                  const expDeltaPreview = preview
                    ? Math.max(0, preview.exp - (saved?.awardedExp ?? 0))
                    : 0;
                  const legacyDeltaPreview = preview
                    ? Math.max(0, preview.legacyStats - (saved?.awardedLegacyStats ?? 0))
                    : 0;
                  const hasDraftChange =
                    draftScores[key] !== undefined &&
                    (saved === undefined || Number(valStr.replace(',', '.')) !== saved.score10);

                  return (
                    <div
                      key={assessment}
                      className={`flex flex-col justify-between rounded-xl border p-3 transition-colors ${
                        hasDraftChange
                          ? 'border-amber-400/55 bg-amber-500/8'
                          : saved
                          ? 'border-cyan-500/35 bg-slate-950/75'
                          : 'border-slate-800/90 bg-slate-950/50'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <label
                            htmlFor={`input-grade-${card.semester}-${card.subjectId}-${assessment}`}
                            className="text-xs font-bold text-slate-100"
                          >
                            {ASSESSMENT_META[assessment].shortLabel}
                          </label>
                          <span className="rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                            x{ASSESSMENT_META[assessment].multiplier}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center gap-1.5">
                          <input
                            id={`input-grade-${card.semester}-${card.subjectId}-${assessment}`}
                            type="number"
                            min={0}
                            max={10}
                            step={0.1}
                            placeholder="0–10"
                            value={valStr}
                            onChange={(e) =>
                              setFieldValue(card.semester, card.subjectId, assessment, e.target.value)
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                void handleSaveSingle(card, assessment);
                              }
                            }}
                            className="hud-input py-1.5 font-mono text-sm font-bold"
                          />
                          <button
                            id={`btn-save-grade-${card.semester}-${card.subjectId}-${assessment}`}
                            type="button"
                            disabled={validScore === null}
                            onClick={() => void handleSaveSingle(card, assessment)}
                            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-cyan-500 px-2.5 py-2 text-[11px] font-bold text-slate-950 transition-colors hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
                            title="Lưu cột điểm & nhận phần thưởng chênh lệch"
                          >
                            <Save className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Live Preview / Delta Info */}
                        <div className="mt-2 min-h-[34px] space-y-0.5 text-[10px]">
                          {preview && preview.rank !== 'NONE' ? (
                            <>
                              <div className="flex items-center justify-between font-mono">
                                <span className="font-bold text-amber-300">Hạng {preview.rank}</span>
                                <span className="text-slate-400">
                                  {convertScore10ToMyBK(validScore!).letter} (
                                  {convertScore10ToMyBK(validScore!).gpa4.toFixed(1)})
                                </span>
                              </div>
                              {expDeltaPreview > 0 || legacyDeltaPreview > 0 ? (
                                <div className="font-mono font-semibold text-emerald-300">
                                  Nhận thêm: +{expDeltaPreview} EXP
                                  {legacyDeltaPreview > 0 ? ` · +${legacyDeltaPreview} Legacy` : ''}
                                </div>
                              ) : saved ? (
                                <div className="font-mono text-slate-400">
                                  Đã trao tối đa ({saved.awardedExp} EXP)
                                </div>
                              ) : (
                                <div className="font-mono text-cyan-300">
                                  Thưởng: +{preview.exp} EXP
                                </div>
                              )}
                            </>
                          ) : validScore !== null ? (
                            <div className="font-mono text-slate-400">
                              Chưa đạt mốc B (≥7.0) · Vẫn tính GPA
                            </div>
                          ) : (
                            <div className="text-slate-500">Để trống nếu chưa có điểm</div>
                          )}
                        </div>
                      </div>

                      {saved && (
                        <div className="mt-2 border-t border-slate-800/80 pt-1.5 font-mono text-[10px] text-slate-400">
                          Đã lưu: <strong className="text-white">{saved.score10}</strong> ·{' '}
                          <span className="text-cyan-300">{saved.awardedExp} EXP</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Card footer batch save */}
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  id={`btn-save-subject-${card.semester}-${card.subjectId}`}
                  type="button"
                  onClick={() => void handleSaveCardBatch(card)}
                  className="hud-btn-ghost py-1.5 text-xs"
                >
                  <Save className="h-3.5 w-3.5 text-cyan-300" />
                  Lưu tất cả cột môn {card.subjectCode}
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <AddHk1SubjectModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAdd={async (input) => {
          await addCustomHk1Subject(input);
        }}
      />
    </div>
  );
}
