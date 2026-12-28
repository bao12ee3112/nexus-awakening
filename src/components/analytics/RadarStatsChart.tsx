import { useState } from 'react';
import { Award, Sparkles, Swords } from 'lucide-react';
import type { CombatStats, CoreStats, LegacyCombatFlatBonus } from '../../types';

interface RadarStatsChartProps {
  coreStats: CoreStats;
  legacyFlatBonus?: Partial<CoreStats>;
  legacyCombatFlatBonus?: Partial<LegacyCombatFlatBonus>;
  combatStats: CombatStats;
  goldenAuraActive: boolean;
}

const AXES: Array<{ key: keyof CoreStats; code: string; name: string; color: string; desc: string }> = [
  { key: 'int', code: 'INT', name: 'Trí Tuệ / Bản Chất', color: '#00F0FF', desc: 'Từ Feynman & Node kiến thức' },
  { key: 'str', code: 'STR', name: 'Thực Chiến', color: '#EF4444', desc: 'Từ khối lượng & độ khó Bloom' },
  { key: 'dex', code: 'DEX', name: 'Chính Xác', color: '#10B981', desc: 'Từ Khiên Chống Sai Ngu' },
  { key: 'agi', code: 'AGI', name: 'Tốc Độ Tư Duy', color: '#38BDF8', desc: 'Từ tốc độ làm bài chuẩn' },
  { key: 'vit', code: 'VIT', name: 'Sức Bền Tập Trung', color: '#F59E0B', desc: 'Từ Pomodoro & Streak' },
  { key: 'wis', code: 'WIS', name: 'Trí Nhớ Bền Vững', color: '#8B5CF6', desc: 'Từ Flashcard SM-2' },
];

export function RadarStatsChart({
  coreStats,
  legacyFlatBonus,
  legacyCombatFlatBonus,
  combatStats,
  goldenAuraActive,
}: RadarStatsChartProps) {
  const [hovered, setHovered] = useState<keyof CoreStats | null>(null);

  const cx = 180;
  const cy = 165;
  const maxR = 112;
  const rings = [20, 40, 60, 80, 100];

  const getPoint = (idx: number, value: number) => {
    const angle = (Math.PI * 2 * idx) / 6 - Math.PI / 2;
    const ratio = Math.min(100, Math.max(10, value)) / 100;
    return {
      x: cx + Math.cos(angle) * maxR * ratio,
      y: cy + Math.sin(angle) * maxR * ratio,
    };
  };

  // Đa giác Radar GIỮ NGUYÊN EMA gốc (10–100), không bị bóp méo bởi legacyFlatBonus
  const dataPoints = AXES.map((a, i) => getPoint(i, coreStats[a.key]));
  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const strokeColor = goldenAuraActive ? '#F59E0B' : '#00F0FF';
  const fillColor = goldenAuraActive ? 'rgba(245, 158, 11, 0.24)' : 'rgba(0, 240, 255, 0.20)';

  const totalLegacyRadar = AXES.reduce((acc, a) => acc + (legacyFlatBonus?.[a.key] || 0), 0);

  const combatRows = [
    {
      label: 'HP Tối đa',
      val: combatStats.maxHp.toLocaleString('vi-VN'),
      formula: '500 + 25L + 12VIT',
      legacyNote: legacyCombatFlatBonus?.hp ? `+${legacyCombatFlatBonus.hp} Di Sản` : undefined,
      color: 'text-rose-300',
    },
    {
      label: 'MP Tối đa',
      val: combatStats.maxMp.toLocaleString('vi-VN'),
      formula: '100 + 5L + 3WIS',
      legacyNote: legacyCombatFlatBonus?.mp ? `+${legacyCombatFlatBonus.mp} Di Sản` : undefined,
      color: 'text-sky-300',
    },
    {
      label: 'ATK Vật lý',
      val: combatStats.atk.toLocaleString('vi-VN'),
      formula: '20 + 3L + 1.5STR',
      legacyNote: legacyCombatFlatBonus?.atk ? `+${legacyCombatFlatBonus.atk} Di Sản` : undefined,
      color: 'text-orange-300',
    },
    {
      label: 'MATK Phép',
      val: combatStats.matk.toLocaleString('vi-VN'),
      formula: '25 + 3.5L + 1.8INT',
      legacyNote: legacyCombatFlatBonus?.matk ? `+${legacyCombatFlatBonus.matk} Di Sản` : undefined,
      color: 'text-cyan-300',
    },
    {
      label: 'DEF Phòng thủ',
      val: combatStats.def.toLocaleString('vi-VN'),
      formula: '10 + 1.5L + 0.8VIT + 0.4WIS',
      legacyNote: legacyCombatFlatBonus?.def ? `+${legacyCombatFlatBonus.def} Di Sản` : undefined,
      color: 'text-emerald-300',
    },
    {
      label: 'CRIT Chí mạng',
      val: `${combatStats.critRate}%`,
      formula: '5 + 0.45DEX',
      color: 'text-amber-300',
    },
    {
      label: 'CDR Hồi chiêu',
      val: `${combatStats.cdr}%`,
      formula: 'min(35%, 0.35AGI)',
      color: 'text-violet-300',
    },
  ];

  const hoveredAxis = hovered ? AXES.find((a) => a.key === hovered) : null;
  const hoveredLegacy = hoveredAxis ? legacyFlatBonus?.[hoveredAxis.key] || 0 : 0;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Radar SVG */}
      <section className="hud-panel flex flex-col justify-between p-6 xl:col-span-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Biểu Đồ Mạng Nhện 6 Chỉ Số (EMA 10–100)
            </h2>
            <p className="text-xs text-slate-400">
              Đa giác giữ nguyên EMA gốc; điểm Di Sản (trần +15/trục) cộng tách biệt vào chiến đấu 3D.
            </p>
          </div>
          {goldenAuraActive && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 font-mono text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/50">
              <Sparkles className="h-3 w-3" /> Golden Aura +15%
            </span>
          )}
        </div>

        <div className="relative mx-auto mt-2 flex items-center justify-center">
          <svg id="radar-stats-svg" viewBox="0 0 360 336" className="h-[310px] w-full max-w-[380px]">
            {/* Concentric Hex Grids */}
            {rings.map((ring) => {
              const pts = AXES.map((_, i) => getPoint(i, ring))
                .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                .join(' ');
              return (
                <polygon
                  key={ring}
                  points={pts}
                  fill="none"
                  stroke={ring === 100 ? 'rgba(148,163,184,0.35)' : 'rgba(51,65,85,0.65)'}
                  strokeWidth={ring === 100 ? 1.2 : 0.9}
                />
              );
            })}

            {/* Axis Spokes */}
            {AXES.map((a, i) => {
              const end = getPoint(i, 100);
              return (
                <line
                  key={a.key}
                  x1={cx}
                  y1={cy}
                  x2={end.x}
                  y2={end.y}
                  stroke="rgba(71,85,105,0.65)"
                  strokeWidth={1}
                />
              );
            })}

            {/* Data Polygon */}
            <polygon
              points={polygonStr}
              fill={fillColor}
              stroke={strokeColor}
              strokeWidth={2.4}
              strokeLinejoin="round"
            />

            {/* Vertices & Labels */}
            {AXES.map((a, i) => {
              const pt = dataPoints[i];
              const lblPt = getPoint(i, 121);
              const val = coreStats[a.key];
              const leg = legacyFlatBonus?.[a.key] || 0;
              return (
                <g
                  key={a.key}
                  className="cursor-pointer"
                  onMouseEnter={() => setHovered(a.key)}
                  onMouseLeave={() => setHovered(null)}
                >
                  <circle cx={pt.x} cy={pt.y} r={hovered === a.key ? 6.5 : 4.8} fill={a.color} stroke="#0B0F19" strokeWidth={1.6} />
                  <text
                    x={lblPt.x}
                    y={lblPt.y - 5}
                    textAnchor="middle"
                    className="fill-white font-mono text-[11px] font-bold"
                  >
                    {a.code}
                  </text>
                  <text
                    x={lblPt.x}
                    y={lblPt.y + 8}
                    textAnchor="middle"
                    fill={a.color}
                    className="font-mono text-[10px] font-semibold"
                  >
                    {val.toFixed(1)}
                    {leg > 0 ? ` (+${leg})` : ''}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Compact +X Di Sản strip */}
        {totalLegacyRadar > 0 && (
          <div className="mb-2 flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/8 px-3 py-2">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold uppercase text-amber-300">
              <Award className="h-3 w-3" /> Di Sản (+15 max/trục):
            </span>
            {AXES.map((a) => {
              const leg = legacyFlatBonus?.[a.key] || 0;
              if (leg <= 0) return null;
              return (
                <span
                  key={a.key}
                  className="rounded bg-amber-400/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/30"
                >
                  {a.code} +{leg} Di Sản
                </span>
              );
            })}
          </div>
        )}

        <div className="mt-1 rounded-lg border border-slate-800 bg-slate-950/60 px-3.5 py-2 text-xs text-slate-300">
          {hoveredAxis ? (
            <span>
              <strong style={{ color: hoveredAxis.color }}>{hoveredAxis.code}</strong> · {hoveredAxis.name}:{' '}
              <strong className="font-mono text-white">{coreStats[hoveredAxis.key].toFixed(1)}/100 EMA</strong>
              {hoveredLegacy > 0 && (
                <span className="ml-1.5 rounded bg-amber-400/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-200">
                  +{hoveredLegacy} Di Sản
                </span>
              )}{' '}
              — {hoveredAxis.desc}
            </span>
          ) : (
            <span>Rê chuột lên từng đỉnh lục giác để xem chi tiết chỉ số EMA và cộng thêm Di Sản.</span>
          )}
        </div>
      </section>

      {/* RPG 3D Combat Conversion Table */}
      <section className="hud-panel space-y-4 p-6 xl:col-span-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-white">
              <Swords className="h-4 w-4 text-rose-400" />
              Bảng Quy Đổi Chỉ Số Chiến Đấu 3D
            </h2>
            <p className="text-xs text-slate-400">
              Đã bao gồm trang bị đang mặc, điểm Di Sản Khế Ước Hiện Thực &amp; Golden Aura.
            </p>
          </div>
          <div className="text-right">
            <div className="font-mono text-[10px] uppercase text-slate-400">COMBAT POWER</div>
            <div className="font-mono text-xl font-bold text-amber-300">
              {combatStats.combatPower.toLocaleString('vi-VN')} CP
            </div>
          </div>
        </div>

        <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-950/55">
          {combatRows.map((row) => (
            <div key={row.label} className="flex items-center justify-between px-4 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-semibold text-slate-100">{row.label}</span>
                <span className="font-mono text-[10px] text-slate-500">({row.formula})</span>
                {row.legacyNote && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                    {row.legacyNote}
                  </span>
                )}
              </div>
              <span className={`font-mono text-base font-bold ${row.color}`}>{row.val}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
