export type NodeStatus = 'locked' | 'available' | 'learning' | 'review_due' | 'mastered';

export type BloomLevel = 1 | 2 | 3 | 4 | 5 | 6;

export type BloomQuestionType =
  | 'mcq'
  | 'fill_blank'
  | 'short_essay'
  | 'find_bug'
  | 'scenario';

export type ScalingStat = 'int' | 'str' | 'dex' | 'agi' | 'vit' | 'wis';

export type SkillEffectType =
  | 'slash'
  | 'field'
  | 'shield'
  | 'meteor'
  | 'pulse'
  | 'chain';

export interface KnowledgeNode {
  id: string;
  title: string;
  tier: number;
  prerequisites: string[];
  position: { x: number; y: number };
  whyItExists: string;
  coreMarkdown: string;
  realWorldAnalogy: string;
  keyFormulas: string[];
  videoEmbedUrl?: string;
  videoKeywords?: string[];
  estimatedMinutes: number;
  unlockedSkillId?: string;
}

export interface BloomQuestion {
  id: string;
  nodeId: string;
  bloomLevel: BloomLevel;
  type: BloomQuestionType;
  promptMarkdown: string;
  options?: string[];
  correctAnswer: string;
  explanationMarkdown: string;
  commonBlunderHint: string;
  expectedSeconds: number;
  isAiGenerated?: boolean;
  subjectId?: string;
}

export interface BossAttack {
  id: string;
  name: string;
  telegraphShape: 'circle' | 'ring' | 'line' | 'cone' | 'meteor_rain';
  damageMultiplier: number;
  cooldownSec: number;
  windupSec: number;
  phase: 1 | 2 | 'both';
  description: string;
}

export interface BossLoot {
  id: string;
  name: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  type: 'weapon' | 'title' | 'relic' | 'material';
  description: string;
  dropChance: number;
}

export type BossArchetype =
  | 'maxwell_overlord'
  | 'jacobian_titan'
  | 'eigen_phantom'
  | 'isometric_golem'
  | 'calculus_guardian'
  | 'exception_behemoth'
  | 'blunder_demon'
  | 'custom_construct';

export interface BossDefinition {
  id: string;
  name: string;
  title: string;
  archetype: BossArchetype;
  glbModelPath?: string;
  maxHp: number;
  atk: number;
  def: number;
  accentColor: string;
  phaseTwoThreshold: number;
  lore: string;
  attacks: BossAttack[];
  lootTable: BossLoot[];
}

export interface AcademicSkill {
  id: string;
  name: string;
  requiredNodeId: string;
  hotkey: 1 | 2 | 3 | 4;
  mpCost: number;
  cooldownSec: number;
  damageMultiplier: number;
  scalingStat: ScalingStat;
  effectType: SkillEffectType;
  description: string;
  colorHex: string;
}

export interface SubjectDefinition {
  id: string;
  code: string;
  name: string;
  category: string;
  description: string;
  accentColor: string;
  iconName: string;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  hasOrthographic3DLab?: boolean;
  antiBlunderChecklist?: string[];
  nodes: KnowledgeNode[];
  questions: BloomQuestion[];
  boss: BossDefinition;
  skills: AcademicSkill[];
  isCustom?: boolean;
  semester?: 'HK1' | 'HK2' | 'CUSTOM';
  archived?: boolean;
  createdAt?: string;
}

export const BLOOM_LEVEL_META: Record<
  BloomLevel,
  { label: string; shortLabel: string; color: string; description: string }
> = {
  1: {
    label: '1. Nhớ',
    shortLabel: 'Nhớ',
    color: '#94A3B8',
    description: 'Nhận diện và truy xuất chính xác định nghĩa, ký hiệu, cú pháp.',
  },
  2: {
    label: '2. Hiểu bản chất',
    shortLabel: 'Hiểu',
    color: '#38BDF8',
    description: 'Diễn giải cơ chế gốc rễ và liên hệ bằng ngôn ngữ của mình.',
  },
  3: {
    label: '3. Vận dụng',
    shortLabel: 'Vận dụng',
    color: '#00F0FF',
    description: 'Áp dụng công thức hoặc cấu trúc để giải quyết bài toán quen thuộc.',
  },
  4: {
    label: '4. Phân tích',
    shortLabel: 'Phân tích',
    color: '#8B5CF6',
    description: 'Bóc tách giả thiết, tìm lỗi ẩn, so sánh các hướng tiếp cận.',
  },
  5: {
    label: '5. Đánh giá',
    shortLabel: 'Đánh giá',
    color: '#F59E0B',
    description: 'Phản biện lời giải, chọn chiến lược tối ưu theo điều kiện biên.',
  },
  6: {
    label: '6. Sáng tạo / Tổng hợp',
    shortLabel: 'Sáng tạo',
    color: '#EF4444',
    description: 'Thiết kế mô hình, thuật toán hoặc lời giải tổng quát cho vấn đề mới.',
  },
};
