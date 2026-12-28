import type { LegacyCombatFlatBonus } from './reality';

export interface CoreStats {
  /** Trí Tuệ / Bản Chất: Feynman & hiểu sâu (10–100 EMA) */
  int: number;
  /** Thực Chiến: Khối lượng & độ khó bài tập Bloom (10–100 EMA) */
  str: number;
  /** Chính Xác / Chống Sai Ngu (10–100 EMA) */
  dex: number;
  /** Tốc Độ Tư Duy (10–100 EMA) */
  agi: number;
  /** Sức Bền Tập Trung: Pomodoro & Streak (10–100 EMA) */
  vit: number;
  /** Trí Nhớ Bền Vững: SM-2 Flashcards (10–100 EMA) */
  wis: number;
}

export interface CombatStats {
  atk: number;
  matk: number;
  def: number;
  critRate: number;
  cdr: number;
  maxHp: number;
  maxMp: number;
  combatPower: number;
}

export interface EquipmentItem {
  id: string;
  name: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  slot: 'weapon' | 'cloak' | 'relic';
  bonusStat: keyof CoreStats;
  bonusValue: number;
  glowColor: string;
  description: string;
}

export interface HeroProfile {
  id: 'hero';
  name: string;
  level: number;
  exp: number;
  sp: number;
  streakDays: number;
  lastStudyDate: string;
  coreStats: CoreStats;
  dailyTargetMinutes: number;
  dailyTargetQuestions: number;
  dailyTargetSp: 80 | 100 | 150;
  todaySp: number;
  todaySpBySubject: Record<string, number>;
  todayMindPurgeCount: number;
  todayFlashcardSp: number;
  todayFlashcardCount: number;
  todayOrtho3dClaimed: boolean;
  goldenAuraUntil?: string;
  subjectLastStudied: Record<string, string>;
  todayMinutes: number;
  todayQuestions: number;
  todayDate: string;
  dungeonSecondsUsedToday: number;
  limitBreakTriggeredToday: boolean;
  limitBreakCount: number;
  unlockedTitles: string[];
  activeTitle: string;
  unlockedEquipment: EquipmentItem[];
  equippedWeapon: string;
  equippedArmor?: string;
  equippedRelic?: string;
  skillLevels: Record<string, number>;
  raidBossTickets: number;
  skillEvolutionPoints: number;
  /** Điểm thưởng Di Sản tách riêng khỏi EMA gốc (trần tối đa +15 mỗi trục Radar) */
  legacyFlatBonus: CoreStats;
  /** Bonus chỉ số chiến đấu phẳng từ Thánh Vật / Huy hiệu (VD: +ATK La Bàn Cơ Học, +DEF Kỹ Sư Mô Phỏng, +MP Bình Giả Kim) */
  legacyCombatFlatBonus: LegacyCombatFlatBonus;
  /** Mảnh ấn ký từ điểm Hạng B */
  sealShards: number;
  /** Ấn Ký Vinh Quang (1 lượt mở Hầm Ngục ăn mừng 15p không cần chờ SP hôm đó) */
  glorySeals: number;
  /** Ngày (YYYY-MM-DD) đã kích hoạt Ấn Ký Vinh Quang ăn mừng 15p */
  gloryPassDate?: string;
  /** Danh sách huy hiệu Hiện Thực đã mở (VD: 'Kỹ Sư Mô Phỏng', 'Bàn Tay Vàng Phòng Lab', 'Hạng S Hiện Thực') */
  realLifeBadges: string[];
  /** Danh hiệu học bổng hiện tại theo GPA tích lũy */
  scholarshipTitle?: 'Học Giả Xuất Sắc' | 'Ứng Viên Học Bổng' | null;
  /** Hệ số thưởng EXP toàn kỳ từ GPA (0 / 0.03 / 0.05) */
  scholarshipExpBonus: number;
  /** Mục tiêu GPA học bổng (mặc định 3.8) */
  gpaTarget: number;
  /** Mở khóa hiệu ứng ánh sáng phụ cho vũ khí 3D (ưu tiên dưới Golden Aura) */
  weaponHonorGlow?: string | null;
}
