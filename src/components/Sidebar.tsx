import {
  BookOpen,
  Compass,
  KeyRound,
  LayoutDashboard,
  Lock,
  ScrollText,
  Settings,
  ShieldCheck,
  Swords,
  UserRound,
} from 'lucide-react';
import { getActiveSubjects, getArchivedSubjectIds } from '../data/subjects';
import { calculateDailyProgressPercent, getTodayDateString } from '../services/statCalculator';
import { useHeroStore } from '../store/useHeroStore';
import { computeGpaSummary, useRealityStore } from '../store/useRealityStore';
import { useStudyStore } from '../store/useStudyStore';
import { useSystemStore } from '../store/useSystemStore';
import type { AppRoute } from '../types';

export function Sidebar() {
  const route = useSystemStore((s) => s.route);
  const setRoute = useSystemStore((s) => s.setRoute);
  const focusMode = useSystemStore((s) => s.focusMode);
  const settings = useSystemStore((s) => s.settings);
  const setRabbitHoleOpen = useSystemStore((s) => s.setRabbitHoleOpen);

  const profile = useHeroStore((s) => s.profile);
  const customSubjects = useStudyStore((s) => s.customSubjects);
  const parkedCount = useStudyStore((s) => s.rabbitHoles.filter((r) => r.status === 'parked').length);
  const realityEntries = useRealityStore((s) => s.entries);
  const realityRelics = useRealityStore((s) => s.relics);
  const subjectMeta = useRealityStore((s) => s.subjectMeta);

  if (focusMode) return null;

  const dailyPct = calculateDailyProgressPercent(
    profile,
    getArchivedSubjectIds(customSubjects),
    settings.singleSubjectExamMode
  );
  const gloryPassActive = profile.gloryPassDate === getTodayDateString();
  const dungeonUnlocked = dailyPct >= 100 || gloryPassActive || settings.devPreview3D;
  const gpaSummary = computeGpaSummary(
    realityEntries,
    realityRelics,
    subjectMeta,
    getActiveSubjects(customSubjects)
  );

  const navItems: Array<{
    id: AppRoute;
    label: string;
    icon: React.ReactNode;
    badge?: React.ReactNode;
  }> = [
    {
      id: 'hub',
      label: 'Tổng Quan',
      icon: <LayoutDashboard className="h-[18px] w-[18px]" />,
    },
    {
      id: 'subject',
      label: 'Không Gian Học',
      icon: <BookOpen className="h-[18px] w-[18px]" />,
    },
    {
      id: 'status',
      label: 'Bảng Trạng Thái',
      icon: <UserRound className="h-[18px] w-[18px]" />,
    },
    {
      id: 'reality',
      label: 'Khế Ước Hiện Thực',
      icon: <ScrollText className="h-[18px] w-[18px]" />,
      badge:
        gpaSummary.cumulativeGpa4 !== null ? (
          <span className="rounded bg-amber-500/18 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
            {gpaSummary.cumulativeGpa4.toFixed(2)}
          </span>
        ) : (
          <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
            GPA
          </span>
        ),
    },
    {
      id: 'dungeon',
      label: 'Hầm Ngục 3D',
      icon: <Swords className="h-[18px] w-[18px]" />,
      badge: dungeonUnlocked ? (
        <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-emerald-300">
          <KeyRound className="h-2.5 w-2.5" />
          {gloryPassActive && dailyPct < 100
            ? 'ẤN KÝ'
            : settings.devPreview3D && dailyPct < 100
            ? 'DEV'
            : 'MỞ'}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
          <Lock className="h-2.5 w-2.5" />
          {dailyPct}%
        </span>
      ),
    },
    {
      id: 'settings',
      label: 'Cài Đặt',
      icon: <Settings className="h-[18px] w-[18px]" />,
    },
  ];

  return (
    <aside className="flex w-64 shrink-0 flex-col border-r border-slate-800/80 bg-[#0D1322]/90 backdrop-blur-xl">
      {/* Brand */}
      <div className="flex items-center gap-3 border-b border-slate-800/70 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400/25 to-violet-500/25 text-cyan-300 ring-1 ring-cyan-400/40 shadow-hud-cyan">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="font-display text-sm font-bold tracking-wider text-white">
            NEXUS AWAKENING
          </div>
          <div className="font-mono text-[10px] uppercase tracking-widest text-cyan-300/80">
            Hệ Thống Chuyển Sinh
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1.5 px-3 py-5">
        <div className="px-3 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500">
          Điều Khiển Trung Tâm
        </div>
        {navItems.map((item) => {
          const active = route === item.id;
          return (
            <button
              key={item.id}
              id={`nav-${item.id}`}
              type="button"
              onClick={() => setRoute(item.id)}
              className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-cyan-500/12 text-white ring-1 ring-cyan-400/35'
                  : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-100'
              }`}
            >
              <span className="flex items-center gap-3">
                <span className={active ? 'text-cyan-300' : 'text-slate-400 group-hover:text-slate-200'}>
                  {item.icon}
                </span>
                {item.label}
              </span>
              {item.badge}
            </button>
          );
        })}

        <div className="pt-5">
          <div className="px-3 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-slate-500">
            Giữ Tập Trung
          </div>
          <button
            type="button"
            onClick={() => setRabbitHoleOpen(true)}
            className="flex w-full items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/50 px-3 py-2.5 text-left text-xs font-medium text-slate-300 transition-colors hover:border-violet-400/40 hover:bg-violet-500/10 hover:text-white"
          >
            <span className="flex items-center gap-2.5">
              <Compass className="h-4 w-4 text-violet-300" />
              Bãi Đậu "Hố Thỏ"
            </span>
            <span className="flex items-center gap-1.5">
              {parkedCount > 0 && (
                <span className="rounded bg-violet-500/20 px-1.5 py-0.5 font-mono text-[10px] text-violet-200">
                  {parkedCount}
                </span>
              )}
              <kbd className="rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                ^K
              </kbd>
            </span>
          </button>
        </div>
      </nav>

      {/* Bottom local status */}
      <div className="border-t border-slate-800/70 p-4">
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Lưu trữ</span>
            <span className="font-mono font-semibold text-emerald-300">IndexedDB v4</span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px]">
            <span className="text-slate-400">Zero-Auth</span>
            <span className="font-mono text-slate-300">HK2 · Full System</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
