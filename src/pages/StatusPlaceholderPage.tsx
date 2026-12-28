import { Shield, Sparkles, Swords, UserRound } from 'lucide-react';
import {
  calculateCombatStats,
  expRequiredForLevel,
} from '../services/statCalculator';
import { useHeroStore } from '../store/useHeroStore';
import { useStudyStore } from '../store/useStudyStore';
import type { CoreStats } from '../types';

const STAT_LABELS: Array<{ key: keyof CoreStats; code: string; name: string; color: string; source: string }> = [
  { key: 'int', code: 'INT', name: 'Trí Tuệ / Bản Chất', color: '#00F0FF', source: 'Node kiến thức & Feynman' },
  { key: 'str', code: 'STR', name: 'Thực Chiến', color: '#EF4444', source: 'Bài tập Bloom đã giải' },
  { key: 'dex', code: 'DEX', name: 'Chính Xác', color: '#10B981', source: 'Khiên Chống Sai Ngu' },
  { key: 'agi', code: 'AGI', name: 'Tốc Độ Tư Duy', color: '#38BDF8', source: 'Thời gian xử lý chuẩn' },
  { key: 'vit', code: 'VIT', name: 'Sức Bền Tập Trung', color: '#F59E0B', source: 'Pomodoro & Streak' },
  { key: 'wis', code: 'WIS', name: 'Trí Nhớ Bền Vững', color: '#8B5CF6', source: 'Flashcard SM-2' },
];

export function StatusPlaceholderPage() {
  const profile = useHeroStore((s) => s.profile);
  const quizAttempts = useStudyStore((s) => s.quizAttempts);
  const blunderLogs = useStudyStore((s) => s.blunderLogs);
  const feynmanLogs = useStudyStore((s) => s.feynmanLogs);
  const flashcards = useStudyStore((s) => s.flashcards);

  const combat = calculateCombatStats(
    profile.coreStats,
    profile.level,
    profile.limitBreakTriggeredToday
  );
  const expNeeded = expRequiredForLevel(profile.level);

  return (
    <div className="mx-auto max-w-[1440px] space-y-6 p-6">
      <div className="hud-panel-glow hud-bracket flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan-500/15 text-cyan-300 ring-1 ring-cyan-400/35">
            <UserRound className="h-8 w-8" />
          </div>
          <div>
            <div className="font-mono text-xs font-bold uppercase tracking-wider text-cyan-300">
              LV.{profile.level} · {profile.activeTitle}
            </div>
            <h1 className="font-display text-2xl font-bold text-white">{profile.name}</h1>
            <p className="text-xs text-slate-400">
              EXP: {profile.exp}/{expNeeded} · SP: <strong className="text-amber-300">{profile.sp ?? 0}</strong> · Limit Break: {profile.limitBreakCount} · Điểm Tiến Hóa Kỹ Năng: {profile.skillEvolutionPoints}
            </p>
          </div>
        </div>
        <div className="text-right">
          <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
            Sức Mạnh Tổng Hợp
          </div>
          <div className="font-mono text-3xl font-bold text-amber-300">
            {combat.combatPower.toLocaleString('vi-VN')} CP
          </div>
        </div>
      </div>

      {/* Live Stage 2 Activity Snapshot */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="hud-panel p-4">
          <div className="text-[11px] text-slate-400">Lượt làm bài Bloom</div>
          <div className="mt-1 font-mono text-2xl font-bold text-cyan-300">{quizAttempts.length}</div>
        </div>
        <div className="hud-panel p-4">
          <div className="text-[11px] text-slate-400">Lỗi sai đã gắn thẻ</div>
          <div className="mt-1 font-mono text-2xl font-bold text-rose-300">{blunderLogs.length}</div>
        </div>
        <div className="hud-panel p-4">
          <div className="text-[11px] text-slate-400">Phiên luyện Feynman</div>
          <div className="mt-1 font-mono text-2xl font-bold text-violet-300">{feynmanLogs.length}</div>
        </div>
        <div className="hud-panel p-4">
          <div className="text-[11px] text-slate-400">Flashcard SM-2 đã lưu</div>
          <div className="mt-1 font-mono text-2xl font-bold text-emerald-300">{flashcards.length}</div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="hud-panel space-y-4 p-6">
          <h2 className="font-display text-base font-bold text-white">
            6 Chỉ Số Học Tập Cốt Lõi (Dữ liệu thật)
          </h2>
          <div className="space-y-3">
            {STAT_LABELS.map((item) => {
              const val = profile.coreStats[item.key];
              const pct = Math.min(100, (val / 50) * 100);
              return (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span>
                      <strong className="font-mono" style={{ color: item.color }}>
                        {item.code}
                      </strong>{' '}
                      <span className="text-slate-200">{item.name}</span>
                      <span className="ml-2 text-slate-500">({item.source})</span>
                    </span>
                    <span className="font-mono font-bold text-white">{val.toFixed(1)}</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-900">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="hud-panel space-y-4 p-6">
          <h2 className="font-display flex items-center gap-2 text-base font-bold text-white">
            <Swords className="h-4 w-4 text-rose-400" />
            Quy Đổi Chỉ Số Chiến Đấu 3D
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: 'ATK (Vật lý)', value: combat.atk, color: 'text-rose-300' },
              { label: 'MATK (Phép thuật)', value: combat.matk, color: 'text-cyan-300' },
              { label: 'DEF (Phòng thủ)', value: combat.def, color: 'text-emerald-300' },
              { label: 'CRIT (%)', value: `${combat.critRate}%`, color: 'text-amber-300' },
              { label: 'MAX HP', value: combat.maxHp, color: 'text-rose-200' },
              { label: 'MAX MP', value: combat.maxMp, color: 'text-sky-300' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <div className="text-[11px] text-slate-400">{stat.label}</div>
                <div className={`mt-1 font-mono text-xl font-bold ${stat.color}`}>{stat.value}</div>
              </div>
            ))}
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-cyan-400/25 bg-cyan-500/8 p-4 text-xs leading-relaxed text-slate-300">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" />
            <span>
              <strong className="text-white">Lộ trình Giai đoạn 3:</strong> Biểu đồ mạng nhện Recharts (Radar Chart), Heatmap hoạt động kiểu GitHub, phân tách 3 loại lỗi sai, mô hình 3D nhân vật xoay trực tiếp và nút <strong>Giám Định AI</strong> sẽ được tích hợp ngay tại trang này.
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Shield className="h-3.5 w-3.5 text-emerald-400" />
            Mọi chỉ số trên đã được tính trực tiếp từ hồ sơ lưu trong IndexedDB.
          </div>
        </section>
      </div>
    </div>
  );
}
