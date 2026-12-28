import { useMemo } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  ExternalLink,
  Layers,
  MessageSquareText,
  RefreshCw,
  Sparkles,
  Swords,
  Youtube,
} from 'lucide-react';
import { getAllSubjects } from '../data/subjects';
import { nodeProgressKey } from '../db/database';
import { isCardDueToday } from '../services/sm2Service';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';
import type { NodeStatus, SubjectTierTab } from '../types';
import { RichContent } from '../components/RichContent';
import { SubjectIcon } from '../components/SubjectIcon';
import { BloomPracticeForge } from '../components/study/BloomPracticeForge';
import { FeynmanDojo } from '../components/study/FeynmanDojo';
import { FlashcardDeckSM2 } from '../components/study/FlashcardDeckSM2';
import { KnowledgeGraph } from '../components/study/KnowledgeGraph';
import { Orthographic3DLab } from '../components/study/Orthographic3DLab';

const STATUS_META: Record<
  NodeStatus,
  { label: string; badge: string }
> = {
  locked: {
    label: 'Chưa mở khóa',
    badge: 'bg-slate-800/80 text-slate-400',
  },
  available: {
    label: 'Đang học (Sẵn sàng)',
    badge: 'bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30',
  },
  learning: {
    label: 'Đang học',
    badge: 'bg-cyan-500/15 text-cyan-200 ring-1 ring-cyan-400/40',
  },
  review_due: {
    label: 'Cần ôn tập',
    badge: 'bg-amber-500/15 text-amber-200 ring-1 ring-amber-400/35',
  },
  mastered: {
    label: 'Đã tinh thông',
    badge: 'bg-emerald-500/15 text-emerald-200 ring-1 ring-emerald-400/35',
  },
};

export function SubjectWorkspacePage() {
  const selectedSubjectId = useSystemStore((s) => s.selectedSubjectId);
  const selectedNodeId = useSystemStore((s) => s.selectedNodeId);
  const subjectTierTab = useSystemStore((s) => s.subjectTierTab);
  const setRoute = useSystemStore((s) => s.setRoute);
  const openSubject = useSystemStore((s) => s.openSubject);
  const setSelectedNodeId = useSystemStore((s) => s.setSelectedNodeId);
  const setSubjectTierTab = useSystemStore((s) => s.setSubjectTierTab);
  const setRabbitHoleOpen = useSystemStore((s) => s.setRabbitHoleOpen);

  const customSubjects = useStudyStore((s) => s.customSubjects);
  const nodeProgressMap = useStudyStore((s) => s.nodeProgressMap);
  const updateNodeStatus = useStudyStore((s) => s.updateNodeStatus);
  const generatedQuestions = useStudyStore((s) => s.generatedQuestions);
  const feynmanLogs = useStudyStore((s) => s.feynmanLogs);
  const flashcards = useStudyStore((s) => s.flashcards);

  const subjects = useMemo(() => getAllSubjects(customSubjects), [customSubjects]);
  const subject = subjects.find((s) => s.id === selectedSubjectId) || subjects[0];

  const activeNode =
    subject.nodes.find((n) => n.id === selectedNodeId) || subject.nodes[0];

  const activeProgress = activeNode
    ? nodeProgressMap[nodeProgressKey(subject.id, activeNode.id)]
    : undefined;
  const activeStatus: NodeStatus =
    activeProgress?.status || (activeNode?.prerequisites.length === 0 ? 'available' : 'locked');

  const unlockedSkill = activeNode?.unlockedSkillId
    ? subject.skills.find((sk) => sk.id === activeNode.unlockedSkillId)
    : undefined;

  const masteredCount = subject.nodes.filter(
    (n) => nodeProgressMap[nodeProgressKey(subject.id, n.id)]?.status === 'mastered'
  ).length;
  const masteryPct = Math.round((masteredCount / Math.max(1, subject.nodes.length)) * 100);

  const subjectAiQCount = generatedQuestions.filter((q) => q.subjectId === subject.id).length;
  const subjectFeynmanCount = feynmanLogs.filter((l) => l.subjectId === subject.id).length;
  const subjectDueCards = flashcards.filter(
    (c) => c.subjectId === subject.id && isCardDueToday(c)
  ).length;

  const tabs: Array<{ id: SubjectTierTab; label: string; badge: string; icon: React.ReactNode }> = [
    {
      id: 'knowledge',
      label: 'Tầng 1 · Bản Đồ & Bản Chất',
      badge: `${masteredCount}/${subject.nodes.length}`,
      icon: <Brain className="h-4 w-4" />,
    },
    {
      id: 'bloom',
      label: 'Tầng 2 · Lò Rèn Bloom & PDF',
      badge: `${subject.questions.length + subjectAiQCount} câu`,
      icon: <Layers className="h-4 w-4" />,
    },
    {
      id: 'feynman',
      label: 'Tầng 3 · Feynman Dojo',
      badge: `${subjectFeynmanCount} lượt`,
      icon: <MessageSquareText className="h-4 w-4" />,
    },
    {
      id: 'flashcards',
      label: 'Tầng 4 · Flashcard SM-2',
      badge: `${subjectDueCards} đến hạn`,
      icon: <Sparkles className="h-4 w-4" />,
    },
  ];

  const videoKeywords = activeNode?.videoKeywords?.length
    ? activeNode.videoKeywords
    : [`${subject.name} ${activeNode?.title || ''} trực quan`];

  return (
    <div className="mx-auto max-w-[1440px] space-y-5 p-6">
      {/* Subject Header */}
      <div className="hud-panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => setRoute('hub')}
            className="hud-btn-ghost px-2.5 py-2"
            title="Quay lại Trang Chủ"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div
            className="flex h-11 w-11 items-center justify-center rounded-xl"
            style={{
              backgroundColor: `${subject.accentColor}1f`,
              color: subject.accentColor,
              boxShadow: `inset 0 0 0 1px ${subject.accentColor}40`,
            }}
          >
            <SubjectIcon name={subject.iconName} className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-bold uppercase text-slate-400">
                {subject.code}
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                {subject.category}
              </span>
              <span className="font-mono text-[11px] font-semibold" style={{ color: subject.accentColor }}>
                {masteryPct}% Làm chủ
              </span>
            </div>
            <h1 className="font-display text-xl font-bold text-white">{subject.name}</h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={subject.id}
            onChange={(e) => openSubject(e.target.value)}
            aria-label="Chuyển đổi môn học"
            className="hud-input w-64 py-2 text-xs"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setRabbitHoleOpen(true)}
            className="hud-btn-ghost py-2 text-xs"
          >
            <Compass className="h-3.5 w-3.5 text-violet-300" />
            Hố Thỏ (Ctrl+K)
          </button>
        </div>
      </div>

      {/* 4-tier pedagogical tab bar */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((tab) => {
          const active = subjectTierTab === tab.id;
          return (
            <button
              key={tab.id}
              id={`tab-tier-${tab.id}`}
              type="button"
              onClick={() => setSubjectTierTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold transition-all ${
                active
                  ? 'border-cyan-400/50 bg-cyan-500/15 text-white shadow-hud-cyan'
                  : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-100'
              }`}
            >
              <span className={active ? 'text-cyan-300' : 'text-slate-500'}>{tab.icon}</span>
              <span>{tab.label}</span>
              <span className="rounded bg-slate-950/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                {tab.badge}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tầng 1: React Flow Knowledge Graph + First-Principles Studio (+ 3D Lab for Vẽ kỹ thuật) */}
      {subjectTierTab === 'knowledge' && activeNode && (
        <div className="space-y-6">
          <KnowledgeGraph
            subject={subject}
            nodeProgressMap={nodeProgressMap}
            selectedNodeId={activeNode.id}
            onSelectNode={(nodeId) => setSelectedNodeId(nodeId)}
          />

          {/* First-Principles Studio */}
          <div id="first-principles-studio" className="hud-panel space-y-6 p-6">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800/80 pb-5">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded px-2 py-0.5 font-mono text-[11px] font-semibold ${STATUS_META[activeStatus].badge}`}>
                    {STATUS_META[activeStatus].label}
                  </span>
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                    Tầng {activeNode.tier} · ~{activeNode.estimatedMinutes} phút
                  </span>
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  {activeNode.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRabbitHoleOpen(true)}
                  className="hud-btn-ghost py-2 text-xs"
                  title="Cất nhanh ý tưởng ngoài lề (Ctrl+K)"
                >
                  <Compass className="h-3.5 w-3.5 text-violet-300" />
                  Hố Thỏ (Ctrl+K)
                </button>
                {activeStatus !== 'learning' && activeStatus !== 'mastered' && (
                  <button
                    type="button"
                    onClick={() => updateNodeStatus(subject.id, activeNode.id, 'learning')}
                    className="hud-btn-ghost py-2 text-xs"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-cyan-300" />
                    Đang học (+20 EXP)
                  </button>
                )}
                {activeStatus !== 'review_due' && (
                  <button
                    type="button"
                    onClick={() => updateNodeStatus(subject.id, activeNode.id, 'review_due')}
                    className="hud-btn-ghost py-2 text-xs"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-amber-300" />
                    Cần ôn tập
                  </button>
                )}
                {activeStatus !== 'mastered' ? (
                  <button
                    id="btn-mark-node-mastered"
                    type="button"
                    onClick={() => updateNodeStatus(subject.id, activeNode.id, 'mastered')}
                    className="hud-btn-primary py-2 text-xs"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Đánh dấu Tinh thông (+60 EXP)
                  </button>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-300 ring-1 ring-emerald-400/35">
                    <CheckCircle2 className="h-4 w-4" />
                    Đã tinh thông 100%
                  </span>
                )}
              </div>
            </div>

            {/* Why it exists + Analogy */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-cyan-400/25 bg-cyan-500/6 p-4">
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-cyan-300">
                  Tại sao khái niệm này tồn tại?
                </div>
                <RichContent
                  content={activeNode.whyItExists}
                  className="mt-2 text-sm leading-relaxed text-slate-200"
                />
              </div>
              <div className="rounded-xl border border-amber-400/25 bg-amber-500/6 p-4">
                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-amber-300">
                  Ví dụ liên tưởng trực quan
                </div>
                <RichContent
                  content={activeNode.realWorldAnalogy}
                  className="mt-2 text-sm leading-relaxed text-slate-200"
                />
              </div>
            </div>

            {/* Key Formulas */}
            {activeNode.keyFormulas.length > 0 && (
              <div className="space-y-2">
                <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Công thức / Nguyên lý cốt lõi (KaTeX)
                </div>
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  {activeNode.keyFormulas.map((formula, idx) => (
                    <div
                      key={idx}
                      className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/75 px-4 py-2"
                    >
                      <RichContent content={`$$${formula}$$`} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Core Markdown / LaTeX / Code lesson */}
            <div className="rounded-xl border border-slate-800/80 bg-slate-950/45 p-5">
              <RichContent content={activeNode.coreMarkdown} />
            </div>

            {/* Video visualization suggestions */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/55 px-4 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-rose-300">
                  <Youtube className="h-4 w-4" />
                  Video trực quan hóa gợi ý:
                </span>
                {videoKeywords.map((kw) => (
                  <a
                    key={kw}
                    href={`https://www.youtube.com/results?search_query=${encodeURIComponent(kw)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] text-slate-200 transition-colors hover:border-cyan-400/50 hover:text-cyan-200"
                  >
                    {kw}
                    <ExternalLink className="h-3 w-3 text-slate-400" />
                  </a>
                ))}
              </div>
            </div>

            {/* Unlocked 3D Skill preview */}
            {unlockedSkill && (
              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                <div className="flex items-center gap-3">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-lg font-mono text-sm font-bold text-slate-950"
                    style={{ backgroundColor: unlockedSkill.colorHex }}
                  >
                    [{unlockedSkill.hotkey}]
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-sm font-bold text-white">
                        Kỹ năng mở khóa: {unlockedSkill.name}
                      </span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {unlockedSkill.mpCost} MP · CD {unlockedSkill.cooldownSec}s
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">{unlockedSkill.description}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-950 px-3 py-1 font-mono text-[10px] font-semibold text-cyan-300 ring-1 ring-slate-800">
                  <Swords className="h-3 w-3" />
                  x{unlockedSkill.damageMultiplier} ({unlockedSkill.scalingStat.toUpperCase()})
                </span>
              </div>
            )}
          </div>

          {/* Dedicated Orthographic 3D Lab for Vẽ Kỹ Thuật */}
          {subject.hasOrthographic3DLab && <Orthographic3DLab />}
        </div>
      )}

      {/* Tầng 2: Bloom Practice Forge + PDF/DOCX + Anti-Blunder */}
      {subjectTierTab === 'bloom' && (
        <BloomPracticeForge
          subject={subject}
          onJumpToNode={(nodeId) => {
            setSelectedNodeId(nodeId);
            setSubjectTierTab('knowledge');
          }}
        />
      )}

      {/* Tầng 3: Feynman Socratic Dojo */}
      {subjectTierTab === 'feynman' && (
        <FeynmanDojo subject={subject} defaultNodeId={activeNode?.id} />
      )}

      {/* Tầng 4: SM-2 Flashcard Deck */}
      {subjectTierTab === 'flashcards' && <FlashcardDeckSM2 subject={subject} />}
    </div>
  );
}
