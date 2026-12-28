import type { EquipmentItem } from '../types';

export const EQUIPMENT_POOL: Array<EquipmentItem & { subjectId?: string }> = [
  // Weapons
  {
    id: 'eq-ph2-lorentz-blade',
    subjectId: 'physics-2',
    name: 'Lưỡi Kiếm Quang Tử Lorentz',
    rarity: 'rare',
    slot: 'weapon',
    bonusStat: 'int',
    bonusValue: 6,
    glowColor: '#38BDF8',
    description: 'Lưỡi kiếm phát sáng xanh bước sóng ngắn, cộng +6 INT.',
  },
  {
    id: 'eq-ph2-planck-halberd',
    subjectId: 'physics-2',
    name: 'Trường Đao Hằng Số Planck',
    rarity: 'legendary',
    slot: 'weapon',
    bonusStat: 'int',
    bonusValue: 12,
    glowColor: '#E879F9',
    description: 'Vũ khí lượng tử cực hiếm, cộng +12 INT và phát hào quang tím rực rỡ.',
  },
  {
    id: 'eq-c2-jacobian-prism',
    subjectId: 'calculus-2',
    name: 'Lăng Kính Kiếm Jacobian',
    rarity: 'epic',
    slot: 'weapon',
    bonusStat: 'str',
    bonusValue: 9,
    glowColor: '#10B981',
    description: 'Khuếch đại lực chém đa biến, cộng +9 STR.',
  },
  {
    id: 'eq-la-eigen-saber',
    subjectId: 'linear-algebra',
    name: 'Thanh Kiếm Trị Riêng',
    rarity: 'rare',
    slot: 'weapon',
    bonusStat: 'agi',
    bonusValue: 6,
    glowColor: '#60A5FA',
    description: 'Rút gọn thời gian hồi chiêu, cộng +6 AGI.',
  },
  {
    id: 'eq-ed-blueprint-greatsword',
    subjectId: 'engineering-drawing',
    name: 'Đại Kiếm Blueprint ISO-E',
    rarity: 'epic',
    slot: 'weapon',
    bonusStat: 'dex',
    bonusValue: 9,
    glowColor: '#F59E0B',
    description: 'Viền xanh trắng chuẩn cơ khí, cộng +9 DEX tăng chí mạng.',
  },

  // Armor / Cloaks
  {
    id: 'eq-cloak-flux-guard',
    subjectId: 'physics-2',
    name: 'Áo Choàng Trường Từ Gauss',
    rarity: 'rare',
    slot: 'cloak',
    bonusStat: 'vit',
    bonusValue: 6,
    glowColor: '#38BDF8',
    description: 'Tạo lớp từ trường bảo vệ cơ thể, cộng +6 VIT.',
  },
  {
    id: 'eq-cloak-stokes-mantle',
    subjectId: 'calculus-2',
    name: 'Giáp Lưới Vector Stokes',
    rarity: 'epic',
    slot: 'cloak',
    bonusStat: 'vit',
    bonusValue: 9,
    glowColor: '#10B981',
    description: 'Giảm chấn động xung kích, cộng +9 VIT.',
  },
  {
    id: 'eq-cloak-orthogonal-plate',
    subjectId: 'linear-algebra',
    name: 'Áo Giáp Cơ Sở Trực Chuẩn',
    rarity: 'legendary',
    slot: 'cloak',
    bonusStat: 'vit',
    bonusValue: 11,
    glowColor: '#F59E0B',
    description: 'Giáp tối thượng giảm sát thương Boss, cộng +11 VIT.',
  },

  // Relics
  {
    id: 'eq-relic-planck-core',
    subjectId: 'physics-2',
    name: 'Ấn Ký Lõi Planck',
    rarity: 'legendary',
    slot: 'relic',
    bonusStat: 'wis',
    bonusValue: 12,
    glowColor: '#F59E0B',
    description: 'Tăng mạnh MP tối đa và trí nhớ bền vững (+12 WIS).',
  },
  {
    id: 'eq-relic-trace-signet',
    subjectId: 'linear-algebra',
    name: 'Ấn Ký Đường Chéo Chính',
    rarity: 'epic',
    slot: 'relic',
    bonusStat: 'dex',
    bonusValue: 8,
    glowColor: '#8B5CF6',
    description: 'Tăng độ chính xác chí mạng (+8 DEX).',
  },
  {
    id: 'eq-relic-iso-compass',
    subjectId: 'engineering-drawing',
    name: 'Compa Vàng Góc Thứ Nhất',
    rarity: 'rare',
    slot: 'relic',
    bonusStat: 'agi',
    bonusValue: 6,
    glowColor: '#F59E0B',
    description: 'Tối ưu tốc độ phản xạ trực giao (+6 AGI).',
  },
  {
    id: 'eq-relic-taylor-seal',
    subjectId: 'calculus-2',
    name: 'Phong Ấn Chuỗi Hội Tụ',
    rarity: 'common',
    slot: 'relic',
    bonusStat: 'wis',
    bonusValue: 4,
    glowColor: '#00F0FF',
    description: 'Mảnh di vật nền tảng tăng +4 WIS.',
  },
];

export const RARITY_META: Record<
  EquipmentItem['rarity'],
  { label: string; color: string; badgeBg: string; border: string }
> = {
  common: { label: 'Thường', color: '#CBD5E1', badgeBg: 'bg-slate-800', border: 'border-slate-700' },
  rare: { label: 'Hiếm', color: '#38BDF8', badgeBg: 'bg-sky-500/20', border: 'border-sky-400/50' },
  epic: { label: 'Sử Thi', color: '#A78BFA', badgeBg: 'bg-violet-500/20', border: 'border-violet-400/55' },
  legendary: { label: 'Huyền Thoại', color: '#FBBF24', badgeBg: 'bg-amber-500/25', border: 'border-amber-400/70' },
};

/**
 * Quay rơi trang bị khi hạ Boss.
 * Raid Boss Bí Mật nhân x3 trọng số rơi đồ Hiếm / Sử Thi / Huyền Thoại!
 */
export function rollBossEquipmentDrop(
  subjectId: string,
  tier: 1 | 2 | 3,
  isRaid: boolean,
  ownedIds: string[]
): EquipmentItem {
  const ownedSet = new Set(ownedIds);
  const candidates = EQUIPMENT_POOL.filter((item) => !ownedSet.has(item.id));
  const pool = candidates.length > 0 ? candidates : EQUIPMENT_POOL;

  const rareBoost = isRaid ? 3 : tier === 3 ? 2 : tier === 2 ? 1.4 : 1;
  const weighted = pool.map((item) => {
    let w = item.subjectId === subjectId ? 2.4 : 1.0;
    if (item.rarity === 'common') w *= 1.0;
    if (item.rarity === 'rare') w *= 1.2 * rareBoost;
    if (item.rarity === 'epic') w *= 0.8 * rareBoost;
    if (item.rarity === 'legendary') w *= 0.35 * rareBoost;
    return { item, w };
  });

  const totalW = weighted.reduce((acc, x) => acc + x.w, 0);
  let r = Math.random() * totalW;
  for (const entry of weighted) {
    r -= entry.w;
    if (r <= 0) {
      const { subjectId: _, ...clean } = entry.item;
      return clean;
    }
  }
  const { subjectId: _, ...fallback } = pool[0];
  return fallback;
}
