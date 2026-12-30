import { checkProfileGoldenAura } from '../../services/statCalculator';
import type {
  BlunderRecord,
  BossDefeatRecord,
  HeroProfile,
  LegacyRelic,
  NodeProgressRecord,
  SubjectDefinition,
} from '../../types';
import {
  calculateCombatStats3D,
  getEffectiveCoreStats,
} from '../../utils/progressionEngine';

export interface AethelgardRegionMeta {
  index: number;
  id: string;
  code: string;
  name: string;
  timeLabel: string;
  bossId: string;
  bossName: string;
  subjectId: string;
  subjectHint: string;
  statusTag: 'wave1' | 'wave2';
  unlockPercent: number;
  summary: string;
  tactics: string[];
  accentColor: string;
}

export const AETHELGARD_REGIONS: AethelgardRegionMeta[] = [
  {
    index: 0,
    id: 'region-1-forest',
    code: 'VÙNG 1',
    name: 'Rừng Sương Mù Độc Dược',
    timeLabel: '02:00 sáng',
    bossId: 'aethelgard-goblin-lord',
    bossName: 'Goblin Lord & Đội Quân Sát Thủ',
    subjectId: 'physics-2',
    subjectHint: 'Vật lý 2 · Quang & Trường',
    statusTag: 'wave1',
    unlockPercent: 0,
    summary: 'Sương mù dày đặc 15m, bẫy hố gai ngụy trang, sát thủ nhảy tán cây 360° và pháp sư ném độc.',
    tactics: ['T: Đuốc 26m (lộ vị trí)', 'X: Phong thổi tan khí độc', 'V: Lôi ngắt Tù Và'],
    accentColor: '#34D399',
  },
  {
    index: 1,
    id: 'region-2-swamp',
    code: 'VÙNG 2',
    name: 'Đầm Lầy Tử Khí & Phế Tích Đá',
    timeLabel: '05:30 sáng',
    bossId: 'aethelgard-dorgon-ogre',
    bossName: 'Dorgon, Chiến Thần Ogre',
    subjectId: 'calculus-2',
    subjectHint: 'Giải tích 2 · Tích phân bội',
    statusTag: 'wave1',
    unlockPercent: 15,
    summary: 'Bùn lầy làm chậm -40% bước chạy & Dash. Dorgon cao 4m có Đòn Giả 1.5s và Hóa Quỷ dưới 50% HP.',
    tactics: ['Đứng trên mô đất khô', 'F: Đọc Đòn Giả 1.5s', 'C: Cột Đá chắn sóng gai'],
    accentColor: '#F59E0B',
  },
  {
    index: 2,
    id: 'region-3-valley',
    code: 'VÙNG 3',
    name: 'Thung Lũng Tàn Tích Cổ Đại',
    timeLabel: '17:30 Hoàng Hôn',
    bossId: 'aethelgard-ignis-dragon',
    bossName: 'Ignis, Cổ Long Tro Tàn',
    subjectId: 'linear-algebra',
    subjectHint: 'Đại số tuyến tính',
    statusTag: 'wave2',
    unlockPercent: 35,
    summary: 'Cổ Long khổng lồ mang Giáp Vảy kháng 90% phép, 6 cột đá 6m nứt vỡ dưới Hơi Thở Thiêu Rụi & Mưa Thiên Thạch.',
    tactics: ['Kiếm/Cung phá khớp vảy', 'X: Phong thổi tan tro mù', 'Cột Đá 6m / V: Lôi ngắt lửa'],
    accentColor: '#FB7185',
  },
  {
    index: 3,
    id: 'region-4-clocktower',
    code: 'VÙNG 4',
    name: 'Tháp Đồng Hồ Ngược & Rừng Pha Lê',
    timeLabel: '00:00 Trăng Máu',
    bossId: 'aethelgard-morgana',
    bossName: 'Morgana, Phù Thủy Không Thời Gian',
    subjectId: 'engineering-drawing',
    subjectHint: 'Vẽ kỹ thuật · Hình chiếu',
    statusTag: 'wave2',
    unlockPercent: 55,
    summary: 'Trọng lực nhẹ, gương pha lê, ô sàn phát nổ, 4 Ảo Ảnh không bóng đổ, Mưa Kiếm chém bật & Đảo Ngược A↔D.',
    tactics: ['Nhìn bóng đổ tìm bản thể thật', 'Chém bật Mưa Kiếm', 'Chú ý đảo phím A↔D (5s)'],
    accentColor: '#C084FC',
  },
  {
    index: 4,
    id: 'region-5-citadel',
    code: 'VÙNG 5',
    name: 'Lâu Đài Hắc Ám & Ngai Vàng Đổ Nát',
    timeLabel: 'Nhật Thực Toàn Phần',
    bossId: 'aethelgard-malakor',
    bossName: 'Malakor, Đại Tướng Ma Nhân',
    subjectId: 'physics-2',
    subjectHint: 'Tổng hợp HK2',
    statusTag: 'wave2',
    unlockPercent: 75,
    summary: 'Đấu kiếm 1v1 tốc độ cao với AI thích ứng (Khiên Hấp Thụ Phép, Phá Giáp Đỏ), Tốc Biến chớp sáng & Mở Lãnh Địa.',
    tactics: ['Parry Tốc Biến trước mặt', 'Dash né Đòn Phá Giáp Đỏ', 'Mở Lãnh Địa <35% HP'],
    accentColor: '#F43F5E',
  },
  {
    index: 5,
    id: 'region-6-void',
    code: 'VÙNG 6',
    name: 'Đỉnh Tháp Hư Vô & Tinh Cầu Vỡ',
    timeLabel: '00:00 Vô Cực',
    bossId: 'aethelgard-vaelor',
    bossName: 'Vaelor, Ma Vương Khởi Nguyên',
    subjectId: 'calculus-2',
    subjectHint: 'True Final Boss',
    statusTag: 'wave2',
    unlockPercent: 90,
    summary: '3 Giai đoạn: 6 Vòng Đen Thấu Thị miễn nhiễm 30s, 7 bệ đá nổi không tường, Ngưng Đọng Thời Gian 3s & Đọ Chiêu Mặt Trời Đen.',
    tactics: ['Xoay vòng vũ khí phá Thấu Thị', 'C→E / F phá Trọng Lực', 'Thánh Kiếm Tri Thức QTE'],
    accentColor: '#38BDF8',
  },
];

export interface RuneStatus {
  id: 'mystic_eye' | 'sekiro_parry' | 'storm_interrupt';
  name: string;
  sourceLabel: string;
  effect: string;
  unlocked: boolean;
}

export interface AethelgardNexusConfig {
  maxHp: number;
  maxStamina: number;
  maxMana: number;
  atk: number;
  matk: number;
  int: number;
  perception: number;
  unlockedStages: number;
  timeLimitSec: number;
  runes: string[];
  holySwordUnlocked: boolean;
  legacyRelicCount: number;
  devPreview: boolean;
  goldenAura: boolean;
  initialStage: number;
}

export interface AethelgardBridgeSnapshot {
  config: AethelgardNexusConfig;
  runes: RuneStatus[];
  hk2MasteryPercent: number;
  masteredNodes: number;
  totalNodes: number;
  legacyRelicCount: number;
  goldenAuraActive: boolean;
  combatPower: number;
}

export function buildAethelgardBridge(input: {
  profile: HeroProfile;
  activeSubjects: SubjectDefinition[];
  nodeProgressMap: Record<string, NodeProgressRecord>;
  blunderLogs: BlunderRecord[];
  relics: LegacyRelic[];
  bossRecords: BossDefeatRecord[];
  remainingSeconds: number;
  devPreview: boolean;
  initialStage: number;
}): AethelgardBridgeSnapshot {
  const {
    profile,
    activeSubjects,
    nodeProgressMap,
    blunderLogs,
    relics,
    bossRecords,
    remainingSeconds,
    devPreview,
    initialStage,
  } = input;

  const goldenAuraActive = checkProfileGoldenAura(profile);
  const effectiveCore = getEffectiveCoreStats(profile);
  const combat = calculateCombatStats3D(
    effectiveCore,
    profile.level,
    goldenAuraActive,
    profile.legacyCombatFlatBonus
  );

  // Real HK2 mastery progress across all active subjects
  let totalNodes = 0;
  let masteredNodes = 0;
  for (const subj of activeSubjects) {
    for (const node of subj.nodes) {
      totalNodes += 1;
      const rec = nodeProgressMap[`${subj.id}::${node.id}`];
      if (rec?.status === 'mastered') masteredNodes += 1;
    }
  }
  const hk2MasteryPercent = totalNodes > 0 ? Math.round((masteredNodes / totalNodes) * 100) : 0;

  // Analyze recent 12 blunder logs to unlock Study Runes
  const recentBlunders = blunderLogs.slice(0, 12);
  const misreadCount = recentBlunders.filter((b) => b.tag === 'misread_prompt').length;
  const carelessCount = recentBlunders.filter((b) => b.tag === 'careless_error').length;
  const conceptGapCount = recentBlunders.filter((b) => b.tag === 'concept_gap').length;

  const runes: RuneStatus[] = [
    {
      id: 'mystic_eye',
      name: 'Cổ Ngữ Tâm Nhãn Thấu Thị',
      sourceLabel: 'Khắc chế lỗi Đọc lỗi đề / DEX ≥ 55',
      effect: '+0.9s thời lượng Tâm Nhãn & sáng rõ Đường Chỉ Tử Thần',
      unlocked:
        devPreview ||
        effectiveCore.dex >= 55 ||
        (recentBlunders.length >= 3 && misreadCount <= 1),
    },
    {
      id: 'sekiro_parry',
      name: 'Cổ Ngữ Phản Đòn Sekiro',
      sourceLabel: 'Khắc chế lỗi Sai nhẩm / STR ≥ 55',
      effect: '+0.08s khung hình Parry & +30% sát thương phản công',
      unlocked:
        devPreview ||
        effectiveCore.str >= 55 ||
        (recentBlunders.length >= 3 && carelessCount <= 1),
    },
    {
      id: 'storm_interrupt',
      name: 'Cổ Ngữ Lôi Ngắt Chiêu',
      sourceLabel: 'Khắc chế Hổng bản chất (≥ 3 node Tinh thông)',
      effect: 'Tăng uy lực Lôi Tiễn [V→E] khi ngắt chiêu & hồi Ma Lực',
      unlocked:
        devPreview ||
        masteredNodes >= 3 ||
        (recentBlunders.length >= 3 && conceptGapCount <= 1),
    },
  ];

  // Region unlock count (1..6) from HK2 mastery + boss clears + devPreview
  const clearedRegionIds = new Set(bossRecords.map((r) => r.bossId));
  let unlockedStages = 1;
  for (const reg of AETHELGARD_REGIONS) {
    if (
      devPreview ||
      hk2MasteryPercent >= reg.unlockPercent ||
      clearedRegionIds.has(reg.bossId) ||
      (reg.index > 0 && clearedRegionIds.has(AETHELGARD_REGIONS[reg.index - 1].bossId))
    ) {
      unlockedStages = Math.max(unlockedStages, reg.index + 1);
    }
  }
  // Always keep Regions 1 & 2 accessible for Wave 1 showcase when gate is open or devPreview
  unlockedStages = Math.max(unlockedStages, 2);

  const legacyRelicCount = relics.filter((r) => r.unlocked).length;
  const holySwordUnlocked =
    devPreview || unlockedStages >= 6 || legacyRelicCount >= 3 || clearedRegionIds.size >= 5;

  // Map real NEXUS stats into balanced FPV Aethelgard action combat budget
  const auraMult = goldenAuraActive ? 1.15 : 1.0;
  const maxHp = Math.round((105 + effectiveCore.vit * 0.85 + profile.level * 3.5) * auraMult);
  const maxStamina = Math.round((95 + effectiveCore.vit * 0.55) * auraMult);
  const maxMana = Math.round((95 + effectiveCore.wis * 0.65) * auraMult);
  const atk = Math.max(20, Math.round(combat.atk * 0.42));
  const matk = Math.max(22, Math.round(combat.matk * 0.42));

  const config: AethelgardNexusConfig = {
    maxHp,
    maxStamina,
    maxMana,
    atk,
    matk,
    int: Math.round(effectiveCore.int),
    perception: Math.round(effectiveCore.dex),
    unlockedStages,
    timeLimitSec: devPreview ? 0 : Math.max(0, Math.round(remainingSeconds)),
    runes: runes.filter((r) => r.unlocked).map((r) => r.id),
    holySwordUnlocked,
    legacyRelicCount,
    devPreview,
    goldenAura: goldenAuraActive,
    initialStage,
  };

  return {
    config,
    runes,
    hk2MasteryPercent,
    masteredNodes,
    totalNodes,
    legacyRelicCount,
    goldenAuraActive,
    combatPower: combat.combatPower,
  };
}
