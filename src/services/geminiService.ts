import { GoogleGenAI } from '@google/genai';
import type {
  AiDiagnosisReport,
  AppSettings,
  BloomLevel,
  BloomQuestion,
  BloomQuestionType,
  CoreStats,
  KnowledgeNode,
  SubjectDefinition,
} from '../types';
import { validateSubjectDefinition } from '../data/subjects';

export interface GeminiTestResult {
  ok: boolean;
  message: string;
  latencyMs?: number;
}

export async function testGeminiConnection(
  apiKey: string,
  model = 'gemini-2.5-flash'
): Promise<GeminiTestResult> {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return { ok: false, message: 'Vui lòng nhập Gemini API Key trước khi kiểm tra.' };
  }

  const start = performance.now();
  try {
    const ai = new GoogleGenAI({ apiKey: trimmed });
    const response = await ai.models.generateContent({
      model,
      contents: 'Trả lời duy nhất 2 từ tiếng Việt: "Kết nối thành công".',
    });
    const latencyMs = Math.round(performance.now() - start);
    const text = response.text?.trim() || 'OK';
    return {
      ok: true,
      message: `Gemini phản hồi (${latencyMs}ms): ${text}`,
      latencyMs,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      ok: false,
      message: `Không thể kết nối Gemini API: ${message}`,
    };
  }
}

function extractTopicLines(syllabusText: string, fallbackName: string): string[] {
  const rawLines = syllabusText
    .split(/\n+/)
    .map((line) => line.replace(/^[\s\-*#\d.)]+/, '').trim())
    .filter((line) => line.length >= 4 && line.length <= 72);

  const unique: string[] = [];
  for (const line of rawLines) {
    if (!unique.some((u) => u.toLowerCase() === line.toLowerCase())) {
      unique.push(line);
    }
    if (unique.length >= 4) break;
  }

  const defaults = [
    `Bản chất & Nền móng ${fallbackName}`,
    `Cơ chế cốt lõi của ${fallbackName}`,
    `Phân tích & Bẫy sai lầm phổ biến`,
    `Ứng dụng thực chiến & Tổng hợp`,
  ];

  while (unique.length < 4) {
    unique.push(defaults[unique.length]);
  }
  return unique;
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28) || `mon-${Date.now()}`;
}

export function buildDemoSubjectFromSyllabus(input: {
  name: string;
  category: string;
  syllabusText: string;
  accentColor?: string;
}): SubjectDefinition {
  const slug = `${slugify(input.name)}-${Math.random().toString(36).slice(2, 5)}`;
  const topics = extractTopicLines(input.syllabusText, input.name);
  const accent = input.accentColor || '#00F0FF';
  const codePrefix = slug
    .replace(/[^a-z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4) || 'MOD';

  const nodeIds = topics.map((_, idx) => `${slug}-n${idx + 1}`);

  return {
    id: slug,
    code: `${codePrefix}-101`,
    name: input.name.trim(),
    category: input.category.trim() || 'Tự tạo (Demo)',
    description:
      input.syllabusText.trim().slice(0, 140) ||
      `Lộ trình học tập bản chất môn ${input.name} được khởi tạo ở Chế độ Demo Thông minh.`,
    accentColor: accent,
    iconName: 'Brain',
    difficulty: 'Trung bình',
    isCustom: true,
    createdAt: new Date().toISOString(),
    nodes: topics.map((title, idx) => ({
      id: nodeIds[idx],
      title,
      tier: idx === 0 ? 1 : idx < 3 ? 2 : 3,
      prerequisites: idx === 0 ? [] : [nodeIds[idx === 2 ? 0 : idx - 1]],
      position: { x: 80 + idx * 270, y: idx % 2 === 0 ? 140 : 260 },
      whyItExists: `Hiểu rõ "${title}" giúp bạn nắm được cơ chế gốc rễ của ${input.name} thay vì học thuộc công thức rời rạc.`,
      coreMarkdown: `### Trọng tâm học tập: ${title}
- Đặt câu hỏi **Tại sao khái niệm này ra đời?** trước khi học quy tắc.
- Tóm tắt lại bằng 3 câu ngôn ngữ tự nhiên trong **Phòng Luyện Feynman**.
- Gắn thẻ lỗi sai ngay khi làm bài để hệ thống tự gom vào **Flashcard SM-2**.

${input.syllabusText.trim() ? `> **Trích từ đề cương của bạn:** ${input.syllabusText.trim().slice(0, 220)}` : ''}`,
      realWorldAnalogy: `Hãy xem "${title}" như một mắt xích quan trọng trong hệ thống vận hành của ${input.name}: thiếu nó, các tầng kiến thức cao hơn sẽ mất điểm tựa.`,
      keyFormulas: [`\\text{Core}_{${idx + 1}} \\Rightarrow \\text{Mastery}`],
      estimatedMinutes: 25,
      unlockedSkillId: `${slug}-sk${idx + 1}`,
    })),
    questions: [
      {
        id: `${slug}-q1`,
        nodeId: nodeIds[0],
        bloomLevel: 1,
        type: 'mcq',
        promptMarkdown: `Trong môn **${input.name}**, mục tiêu đầu tiên khi học **${topics[0]}** là gì?`,
        options: [
          'Học vẹt toàn bộ câu chữ không cần hiểu',
          'Nắm đúng bản chất và lý do khái niệm tồn tại',
          'Bỏ qua nền móng để giải đề khó ngay',
          'Chỉ xem video mà không tự thực hành',
        ],
        correctAnswer: 'Nắm đúng bản chất và lý do khái niệm tồn tại',
        explanationMarkdown: 'Tư duy First Principles giúp kiến thức bám sâu và dễ suy luận khi gặp biến thể mới.',
        commonBlunderHint: 'Đừng nhầm lẫn giữa "nhận ra quen mắt" với "thực sự giải thích lại được".',
        expectedSeconds: 30,
      },
      {
        id: `${slug}-q2`,
        nodeId: nodeIds[1],
        bloomLevel: 3,
        type: 'scenario',
        promptMarkdown: `Khi áp dụng **${topics[1]}** vào một bài toán thực tế có điều kiện biên lạ, bước kiểm tra nào quan trọng nhất?`,
        options: [
          'Kiểm tra lại giả thiết, đơn vị và điều kiện xác định của đề',
          'Tính thật nhanh rồi nộp luôn',
          'Chọn đáp án dài nhất',
          'Đoán theo trực giác mà không soát lỗi',
        ],
        correctAnswer: 'Kiểm tra lại giả thiết, đơn vị và điều kiện xác định của đề',
        explanationMarkdown: 'Áp dụng Khiên Chống Sai Ngu giúp loại bỏ phần lớn lỗi mất điểm đáng tiếc.',
        commonBlunderHint: 'Hãy bôi đậm các từ khóa điều kiện ngay trong đề bài.',
        expectedSeconds: 45,
      },
    ],
    boss: {
      id: `boss-${slug}`,
      name: `Hộ Vệ ${input.name}`,
      title: 'Bóng Ma Hỗn Loạn Kiến Thức',
      archetype: 'custom_construct',
      maxHp: 2200,
      atk: 118,
      def: 38,
      accentColor: accent,
      phaseTwoThreshold: 0.4,
      lore: `Thực thể đại diện cho những lỗ hổng chưa được kết nối trong môn ${input.name}.`,
      attacks: [
        {
          id: `${slug}-atk-1`,
          name: 'Sóng Quá Tải Thông Tin',
          telegraphShape: 'ring',
          damageMultiplier: 1.25,
          cooldownSec: 5.5,
          windupSec: 1.4,
          phase: 'both',
          description: 'Phóng vòng sóng xung kích buộc người chơi lướt né đúng nhịp.',
        },
        {
          id: `${slug}-atk-2`,
          name: 'Mưa Ngụy Biện',
          telegraphShape: 'meteor_rain',
          damageMultiplier: 1.6,
          cooldownSec: 6.5,
          windupSec: 1.3,
          phase: 2,
          description: 'Phase 2: dội các vùng nguy hiểm khắp mặt sàn.',
        },
      ],
      lootTable: [
        {
          id: `loot-${slug}-core`,
          name: `Lõi Tri Thức ${codePrefix}`,
          rarity: 'epic',
          type: 'relic',
          description: `Chứng nhận hoàn thành môn ${input.name}.`,
          dropChance: 0.5,
        },
      ],
    },
    skills: [
      {
        id: `${slug}-sk1`,
        name: 'Khai Phá Bản Chất',
        requiredNodeId: nodeIds[0],
        hotkey: 1,
        mpCost: 15,
        cooldownSec: 4,
        damageMultiplier: 1.8,
        scalingStat: 'int',
        effectType: 'slash',
        description: 'Tung đòn năng lượng xuyên phá lớp vỏ lý thuyết.',
        colorHex: accent,
      },
      {
        id: `${slug}-sk2`,
        name: 'Liên Kết Sơ Đồ',
        requiredNodeId: nodeIds[1],
        hotkey: 2,
        mpCost: 20,
        cooldownSec: 6,
        damageMultiplier: 2.1,
        scalingStat: 'str',
        effectType: 'field',
        description: 'Khóa Boss bằng vùng năng lượng kết nối tri thức.',
        colorHex: '#38BDF8',
      },
      {
        id: `${slug}-sk3`,
        name: 'Khiên Phản Biện',
        requiredNodeId: nodeIds[2],
        hotkey: 3,
        mpCost: 18,
        cooldownSec: 9,
        damageMultiplier: 1.0,
        scalingStat: 'dex',
        effectType: 'shield',
        description: 'Chặn đứng bẫy tư duy và phản hồi MP.',
        colorHex: '#10B981',
      },
      {
        id: `${slug}-sk4`,
        name: 'Đột Phá Tổng Hợp',
        requiredNodeId: nodeIds[3],
        hotkey: 4,
        mpCost: 35,
        cooldownSec: 13,
        damageMultiplier: 3.1,
        scalingStat: 'int',
        effectType: 'meteor',
        description: 'Dồn toàn bộ kiến thức đã tinh thông thành đòn kết liễu.',
        colorHex: '#F59E0B',
      },
    ],
  };
}

export async function generateSubjectFromSyllabus(
  input: {
    name: string;
    category: string;
    syllabusText: string;
    accentColor?: string;
  },
  settings: AppSettings
): Promise<{ subject: SubjectDefinition; modeUsed: 'gemini' | 'demo'; note?: string }> {
  const canUseGemini = settings.aiMode !== 'demo' && settings.geminiApiKey.trim().length > 10;

  if (!canUseGemini) {
    return {
      subject: buildDemoSubjectFromSyllabus(input),
      modeUsed: 'demo',
      note: 'Đã khởi tạo bằng Chế độ Demo/Offline Thông minh. Bạn có thể gắn Gemini API Key trong Cài đặt để sinh giáo trình chuyên sâu.',
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey.trim() });
    const prompt = `Bạn là Kiến trúc sư Giáo dục. Hãy tạo một JSON duy nhất (KHÔNG bọc markdown code fence, KHÔNG giải thích ngoài JSON) khớp schema SubjectDefinition sau cho môn học tiếng Việt:
Tên môn: "${input.name}"
Danh mục: "${input.category}"
Đề cương / ghi chú: """${input.syllabusText.slice(0, 3000)}"""

Schema yêu cầu:
{
  "id": "slug-khong-dau",
  "code": "MA-101",
  "name": "${input.name}",
  "category": "${input.category}",
  "description": "mô tả ngắn gọn sắc sảo",
  "accentColor": "${input.accentColor || '#00F0FF'}",
  "iconName": "Brain",
  "difficulty": "Cơ bản" | "Trung bình" | "Nâng cao",
  "nodes": [4 node gồm id, title, tier (1..3), prerequisites (string[]), position ({x,y}), whyItExists, coreMarkdown (có LaTeX nếu phù hợp), realWorldAnalogy, keyFormulas (string[]), estimatedMinutes, unlockedSkillId],
  "questions": [4 câu hỏi Bloom gồm id, nodeId, bloomLevel (1..6), type ("mcq"|"fill_blank"|"find_bug"|"scenario"|"short_essay"), promptMarkdown, options (nếu mcq), correctAnswer, explanationMarkdown, commonBlunderHint, expectedSeconds],
  "boss": { "id": "...", "name": "...", "title": "...", "archetype": "custom_construct", "maxHp": 2400, "atk": 120, "def": 42, "accentColor": "${input.accentColor || '#00F0FF'}", "phaseTwoThreshold": 0.4, "lore": "...", "attacks": [2 attack], "lootTable": [1 loot] },
  "skills": [4 skill gồm id, name, requiredNodeId, hotkey (1|2|3|4), mpCost, cooldownSec, damageMultiplier, scalingStat ("int"|"str"|"dex"|"agi"|"vit"|"wis"), effectType ("slash"|"field"|"shield"|"meteor"), description, colorHex]
}`;

    const response = await ai.models.generateContent({
      model: settings.geminiModel || 'gemini-2.5-flash',
      contents: prompt,
    });

    const rawText = (response.text || '')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '');

    const parsed = JSON.parse(rawText);
    const validated = validateSubjectDefinition(parsed);
    if (!validated.valid || !validated.subject) {
      throw new Error(validated.error || 'JSON Gemini trả về không khớp schema.');
    }

    return { subject: validated.subject, modeUsed: 'gemini' };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return {
      subject: buildDemoSubjectFromSyllabus(input),
      modeUsed: 'demo',
      note: `Gemini gặp lỗi (${reason.slice(0, 120)}). Hệ thống tự động chuyển sang Chế độ Demo Thông minh để không gián đoạn.`,
    };
  }
}

/**
 * Parse JSON an toàn từ phản hồi của AI (tự lọc bỏ markdown code fence nếu có).
 */
export function parseJsonSafely<T>(rawText: string): T {
  const cleaned = (rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const firstBracket = cleaned.indexOf('[');
    let start = -1;
    let end = -1;

    if (firstBracket !== -1 && (firstBrace === -1 || firstBracket < firstBrace)) {
      start = firstBracket;
      end = cleaned.lastIndexOf(']');
    } else if (firstBrace !== -1) {
      start = firstBrace;
      end = cleaned.lastIndexOf('}');
    }

    if (start !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('Không thể phân tích cú pháp JSON từ phản hồi của AI.');
  }
}

export interface GeneratedBloomResult {
  questions: BloomQuestion[];
  modeUsed: 'gemini' | 'fallback';
  message: string;
}

const VALID_TYPES: BloomQuestionType[] = [
  'mcq',
  'fill_blank',
  'short_essay',
  'find_bug',
  'scenario',
];

function normalizeGeneratedQuestions(
  rawList: unknown,
  subject: SubjectDefinition
): BloomQuestion[] {
  const items = Array.isArray(rawList)
    ? rawList
    : rawList && typeof rawList === 'object' && 'questions' in rawList && Array.isArray((rawList as { questions: unknown[] }).questions)
    ? (rawList as { questions: unknown[] }).questions
    : [];

  const validNodeIds = new Set(subject.nodes.map((n) => n.id));
  const fallbackNodeId = subject.nodes[0]?.id || 'node-1';
  const result: BloomQuestion[] = [];

  items.forEach((raw, idx) => {
    if (!raw || typeof raw !== 'object') return;
    const obj = raw as Record<string, unknown>;
    const promptMarkdown = typeof obj.promptMarkdown === 'string' ? obj.promptMarkdown.trim() : '';
    const correctAnswer =
      typeof obj.correctAnswer === 'string' || typeof obj.correctAnswer === 'number'
        ? String(obj.correctAnswer).trim()
        : '';
    if (!promptMarkdown || !correctAnswer) return;

    const rawLevel = Number(obj.bloomLevel);
    const bloomLevel: BloomLevel =
      rawLevel >= 1 && rawLevel <= 6 ? (Math.round(rawLevel) as BloomLevel) : (((idx % 6) + 1) as BloomLevel);

    const rawType = String(obj.type || 'mcq') as BloomQuestionType;
    const type: BloomQuestionType = VALID_TYPES.includes(rawType) ? rawType : 'mcq';

    const options = Array.isArray(obj.options)
      ? obj.options.map((o) => String(o)).filter(Boolean)
      : undefined;

    const nodeId =
      typeof obj.nodeId === 'string' && validNodeIds.has(obj.nodeId)
        ? obj.nodeId
        : fallbackNodeId;

    result.push({
      id: `ai-${subject.id}-${Date.now()}-${idx + 1}`,
      subjectId: subject.id,
      nodeId,
      bloomLevel,
      type,
      promptMarkdown,
      options: options && options.length >= 2 ? options : undefined,
      correctAnswer,
      explanationMarkdown:
        typeof obj.explanationMarkdown === 'string' && obj.explanationMarkdown.trim()
          ? obj.explanationMarkdown.trim()
          : 'Xem lại phần bản chất của node kiến thức liên quan.',
      commonBlunderHint:
        typeof obj.commonBlunderHint === 'string' && obj.commonBlunderHint.trim()
          ? obj.commonBlunderHint.trim()
          : 'Kiểm tra kỹ điều kiện biên, dấu và đơn vị trước khi chốt đáp án.',
      expectedSeconds: Math.max(20, Math.min(240, Number(obj.expectedSeconds) || 45)),
      isAiGenerated: true,
    });
  });

  return result;
}

/**
 * Sinh bộ câu hỏi trải đều 6 mức thang Bloom từ tài liệu đã nạp (PDF/DOCX/Text).
 * Bật responseMimeType: "application/json" và fallback an toàn về ngân hàng mẫu sẵn có.
 */
export async function generateBloomQuestionsFromDocument(
  input: {
    subject: SubjectDefinition;
    documentText: string;
    count?: number;
  },
  settings: AppSettings
): Promise<GeneratedBloomResult> {
  const { subject, documentText } = input;
  const count = input.count || 6;
  const canUseGemini = settings.aiMode !== 'demo' && settings.geminiApiKey.trim().length > 10;

  if (!canUseGemini) {
    return {
      questions: subject.questions.map((q) => ({ ...q, subjectId: subject.id })),
      modeUsed: 'fallback',
      message:
        'Chế độ Demo/Chưa gắn Gemini API Key: hệ thống tự động nạp ngân hàng câu hỏi mẫu chuẩn 6 bậc Bloom của môn này để bạn luyện ngay.',
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey.trim() });
    const nodeSummary = subject.nodes.map((n) => `- id: "${n.id}", title: "${n.title}"`).join('\n');

    const prompt = `Bạn là Chuyên gia Khoa học Giáo dục. Hãy sinh đúng ${count} câu hỏi tiếng Việt trải đều 6 nấc thang Bloom (1..6) dựa trên tài liệu học tập bên dưới của môn "${subject.name}".
Mỗi câu hỏi bắt buộc có công thức LaTeX chuẩn (nếu phù hợp, bọc trong $...$ hoặc $$...$$), giải thích bản chất chi tiết và cảnh báo bẫy sai ngu cụ thể.

Các node hợp lệ (dùng đúng trường nodeId):
${nodeSummary}

Tài liệu người dùng nạp:
"""
${documentText.slice(0, 10000)}
"""

Trả về JSON theo đúng cấu trúc:
{
  "questions": [
    {
      "nodeId": "id-node-hop-le",
      "bloomLevel": 1,
      "type": "mcq" | "fill_blank" | "find_bug" | "scenario" | "short_essay",
      "promptMarkdown": "nội dung câu hỏi có thể chứa LaTeX hoặc code",
      "options": ["lựa chọn A", "lựa chọn B", "lựa chọn C", "lựa chọn D"],
      "correctAnswer": "khớp chính xác 1 lựa chọn nếu là mcq/find_bug/scenario",
      "explanationMarkdown": "giải thích gốc rễ bản chất và lý do loại trừ đáp án sai",
      "commonBlunderHint": "bẫy sai ngu hay gặp nhất ở câu này",
      "expectedSeconds": 45
    }
  ]
}`;

    const response = await ai.models.generateContent({
      model: settings.geminiModel || 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = parseJsonSafely<unknown>(response.text || '');
    const normalized = normalizeGeneratedQuestions(parsed, subject);
    if (normalized.length === 0) {
      throw new Error('Phản hồi JSON không chứa câu hỏi hợp lệ.');
    }

    return {
      questions: normalized,
      modeUsed: 'gemini',
      message: `Gemini đã sinh thành công ${normalized.length} câu hỏi chuẩn thang Bloom (đã lưu vào IndexedDB).`,
    };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    return {
      questions: subject.questions.map((q) => ({ ...q, subjectId: subject.id })),
      modeUsed: 'fallback',
      message: `Không gọi được Gemini (${reason.slice(0, 110)}). Đã tự động fallback về ngân hàng câu hỏi mẫu sẵn có của môn.`,
    };
  }
}

export interface FeynmanEvaluationResult {
  score: number;
  understood_well: string[];
  gaps_or_jargon: string[];
  follow_up_questions: string[];
  modeUsed: 'gemini' | 'demo';
}

function buildDemoFeynmanEvaluation(
  subject: SubjectDefinition,
  node: KnowledgeNode,
  explanation: string
): FeynmanEvaluationResult {
  const clean = explanation.trim();
  const wordCount = clean.split(/\s+/).filter(Boolean).length;
  const lower = clean.toLowerCase();

  const hasAnalogy =
    /giống như|như là|tưởng tượng|ví dụ|đời thường|giả sử|như một/i.test(clean);
  const hasWhy =
    /vì|tại sao|để|nhằm|giúp|ra đời|giải quyết|tránh/i.test(clean);

  // Tìm từ khóa liên quan tới node
  const keywords = `${node.title} ${subject.name}`
    .toLowerCase()
    .split(/[^a-zà-ỹ0-9]+/i)
    .filter((w) => w.length >= 4);
  const matched = Array.from(new Set(keywords.filter((k) => lower.includes(k))));

  let score = 48;
  if (wordCount >= 20) score += 14;
  if (wordCount >= 45) score += 12;
  if (hasAnalogy) score += 12;
  if (hasWhy) score += 10;
  if (matched.length >= 1) score += 6;
  score = Math.min(96, Math.max(25, score));

  const understood_well: string[] = [];
  if (hasWhy) {
    understood_well.push(`Bạn đã nêu được mục đích tồn tại của "${node.title}" thay vì chỉ chép định nghĩa.`);
  }
  if (hasAnalogy) {
    understood_well.push('Có nỗ lực dùng ví dụ/liên tưởng đời thường — đúng tinh thần Feynman!');
  }
  if (wordCount >= 30) {
    understood_well.push('Diễn đạt có mạch lạc, độ dài đủ để bộc lộ chuỗi nhân quả tư duy.');
  }
  if (understood_well.length === 0) {
    understood_well.push(`Bạn đã bước đầu chạm tới ý niệm cốt lõi của "${node.title}".`);
  }

  const gaps_or_jargon: string[] = [];
  if (!hasAnalogy) {
    gaps_or_jargon.push(
      'Chưa có ví dụ liên tưởng đời thường thật cụ thể (hãy thử giải thích như đang nói với học sinh cấp 2 chưa từng học môn này).'
    );
  }
  if (!hasWhy) {
    gaps_or_jargon.push(
      'Chưa nhấn mạnh *vì sao* công cụ này lại cần thiết và điều gì sẽ sụp đổ nếu thiếu nó.'
    );
  }
  if (wordCount < 25) {
    gaps_or_jargon.push(
      'Lời giải thích còn hơi ngắn — dễ bỏ sót điều kiện biên hoặc trường hợp ngoại lệ quan trọng.'
    );
  }
  if (gaps_or_jargon.length === 0) {
    gaps_or_jargon.push(
      'Cần thử kiểm chứng lại một trường hợp biên/phản ví dụ để chắc chắn bạn không hiểu quá khái quát.'
    );
  }

  const follow_up_questions = [
    `Nếu một người mới hỏi: "Nếu bỏ hoàn toàn ${node.title} đi thì chuyện gì sẽ hỏng đầu tiên?", bạn sẽ trả lời trong 1–2 câu như thế nào?`,
    `Bạn có thể nêu 1 tình huống dễ hiểu nhầm hoặc bẫy sai ngu nhất khi áp dụng "${node.title}" trong thực tế không?`,
  ];

  return {
    score,
    understood_well,
    gaps_or_jargon,
    follow_up_questions,
    modeUsed: 'demo',
  };
}

/**
 * Giám khảo Socratic cho Phòng Luyện Feynman (Tầng 3).
 */
export async function evaluateFeynmanExplanation(
  input: {
    subject: SubjectDefinition;
    node: KnowledgeNode;
    explanation: string;
  },
  settings: AppSettings
): Promise<FeynmanEvaluationResult> {
  const { subject, node, explanation } = input;
  const canUseGemini = settings.aiMode !== 'demo' && settings.geminiApiKey.trim().length > 10;

  if (!canUseGemini) {
    return buildDemoFeynmanEvaluation(subject, node, explanation);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey.trim() });
    const prompt = `Môn học: "${subject.name}"
Khái niệm: "${node.title}"
Lý do tồn tại chuẩn: "${node.whyItExists}"
Liên tưởng chuẩn tham khảo: "${node.realWorldAnalogy}"

Lời giải thích của học viên:
"""
${explanation.slice(0, 3000)}
"""

Trả về DUY NHẤT một JSON object đúng schema sau:
{
  "score": 0..100,
  "understood_well": ["ý học viên nắm tốt 1", "ý 2"],
  "gaps_or_jargon": ["chỗ dùng thuật ngữ sáo rỗng, nói vẹt hoặc hiểu lệch"],
  "follow_up_questions": ["câu hỏi xoáy Socratic 1", "câu hỏi xoáy Socratic 2"]
}`;

    const response = await ai.models.generateContent({
      model: settings.geminiModel || 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction:
          'Bạn là Giám khảo Socratic thông minh, thẳng thắn nhưng khích lệ trong Phòng Luyện Feynman. Hãy vạch rõ chỗ nào người học đang nói vẹt thuật ngữ mà chưa hiểu bản chất, chấm điểm khắt khe công bằng từ 0 đến 100, và luôn trả về đúng JSON bằng tiếng Việt tự nhiên.',
        responseMimeType: 'application/json',
      },
    });

    const parsed = parseJsonSafely<Partial<FeynmanEvaluationResult>>(response.text || '');
    const score = Math.min(100, Math.max(0, Math.round(Number(parsed.score) || 0)));
    const understood_well = Array.isArray(parsed.understood_well)
      ? parsed.understood_well.map(String).filter(Boolean)
      : [];
    const gaps_or_jargon = Array.isArray(parsed.gaps_or_jargon)
      ? parsed.gaps_or_jargon.map(String).filter(Boolean)
      : [];
    const follow_up_questions = Array.isArray(parsed.follow_up_questions)
      ? parsed.follow_up_questions.map(String).filter(Boolean).slice(0, 2)
      : [];

    if (understood_well.length === 0 && gaps_or_jargon.length === 0) {
      throw new Error('Phản hồi Socratic thiếu nội dung phân tích.');
    }

    return {
      score,
      understood_well,
      gaps_or_jargon,
      follow_up_questions,
      modeUsed: 'gemini',
    };
  } catch {
    return buildDemoFeynmanEvaluation(subject, node, explanation);
  }
}

export interface DiagnosisSnapshot {
  heroName: string;
  level: number;
  streakDays: number;
  coreStats: CoreStats;
  blunderTotals: {
    concept_gap: number;
    misread_prompt: number;
    careless_error: number;
  };
  subjectSummaries: Array<{
    code: string;
    name: string;
    masteryPct: number;
    todaySp: number;
    inFog: boolean;
  }>;
  totalQuizAttempts: number;
  totalFeynmanLogs: number;
  totalFlashcards: number;
}

function buildDemoDiagnosis(snap: DiagnosisSnapshot): AiDiagnosisReport {
  const statEntries: Array<{ key: keyof CoreStats; label: string; val: number }> = [
    { key: 'int', label: 'INT (Bản chất / Feynman)', val: snap.coreStats.int },
    { key: 'str', label: 'STR (Thực chiến Bloom)', val: snap.coreStats.str },
    { key: 'dex', label: 'DEX (Chính xác / Chống sai ngu)', val: snap.coreStats.dex },
    { key: 'agi', label: 'AGI (Tốc độ tư duy)', val: snap.coreStats.agi },
    { key: 'vit', label: 'VIT (Sức bền tập trung)', val: snap.coreStats.vit },
    { key: 'wis', label: 'WIS (Trí nhớ SM-2)', val: snap.coreStats.wis },
  ];
  const sortedStats = [...statEntries].sort((a, b) => b.val - a.val);
  const strongest = sortedStats[0];
  const weakest = sortedStats[sortedStats.length - 1];

  const sortedSubjects = [...snap.subjectSummaries].sort((a, b) => a.masteryPct - b.masteryPct);
  const lowestSubject = sortedSubjects[0];
  const fogSubjects = snap.subjectSummaries.filter((s) => s.inFog);

  const { concept_gap, misread_prompt, careless_error } = snap.blunderTotals;
  const totalBlunders = concept_gap + misread_prompt + careless_error;

  const antiBlunderStrategy: string[] = [];
  if (concept_gap >= Math.max(misread_prompt, careless_error) && concept_gap > 0) {
    antiBlunderStrategy.push('Lỗi [Hổng Bản Chất] đang chiếm ưu thế: trước khi làm đề, hãy dành 15p đọc lại mục "Tại sao tồn tại" và diễn đạt lại qua Phòng Luyện Feynman.');
  }
  if (misread_prompt > 0) {
    antiBlunderStrategy.push('Bắt buộc bật công cụ Bôi đậm từ khóa (Highlighter) trong Lò Rèn Bloom để khóa các chữ: KHÔNG, ngược chiều, eV/nm, góc chiếu thứ nhất.');
  }
  if (careless_error > 0) {
    antiBlunderStrategy.push('Chạy 1 lượt "Thanh Tẩy Tâm Trí" (2 phút) trước mỗi bài kiểm tra quan trọng để triệt tiêu lỗi dấu âm và cộng trừ khử Gauss.');
  }
  if (antiBlunderStrategy.length === 0) {
    antiBlunderStrategy.push('Duy trì thói quen soát lỗi 10 giây trước khi nộp bài, đặc biệt kiểm tra Jacobian (MT1005), đơn vị eV/nm (PH1005) và Trace/Det (MT1007).');
  }

  return {
    id: `diag-${Date.now()}`,
    createdAt: new Date().toISOString(),
    modeUsed: 'demo',
    overallSummary: `Hồ sơ "${snap.heroName}" (LV.${snap.level}, Streak ${snap.streakDays} ngày) đang có điểm tựa mạnh nhất ở ${strongest.label} (${strongest.val.toFixed(1)}) và cần ưu tiên kéo ${weakest.label} (${weakest.val.toFixed(1)}). Đã ghi nhận ${snap.totalQuizAttempts} lượt làm bài Bloom, ${totalBlunders} lỗi gắn thẻ, ${snap.totalFeynmanLogs} phiên Feynman và ${snap.totalFlashcards} thẻ SM-2.`,
    strengths: [
      `Chỉ số nổi bật: ${strongest.label} đạt ${strongest.val.toFixed(1)}/100.`,
      `Duy trì chuỗi tập trung ${snap.streakDays} ngày (bonus EXP +${Math.min(snap.streakDays * 3, 30)}%).`,
      snap.totalFlashcards > 0
        ? `Đã chủ động xây dựng ${snap.totalFlashcards} Flashcard SM-2 phục vụ trí nhớ dài hạn.`
        : 'Nền tảng HK2 HCMUT (PH1005, MT1005, MT1007, ME1007) đã sẵn sàng theo cấu trúc 4 tầng.',
    ],
    criticalWeaknesses: [
      lowestSubject
        ? `Môn cần ưu tiên nhất: ${lowestSubject.code} — ${lowestSubject.name} (${lowestSubject.masteryPct}% làm chủ).`
        : 'Chưa có đủ dữ liệu môn học HK2 để xếp hạng độ làm chủ.',
      `Điểm trũng trên Radar: ${weakest.label} (${weakest.val.toFixed(1)}/100).`,
      fogSubjects.length > 0
        ? `Có ${fogSubjects.length} môn đang rơi vào "Sương Mù Suy Giảm" (>3 ngày chưa học): ${fogSubjects.map((s) => s.code).join(', ')}.`
        : 'Tỷ lệ câu Bloom mức 5–6 cần được luyện thêm để tối ưu hệ số M_bloom = 1.8.',
    ],
    antiBlunderStrategy,
    weeklyPlan: [
      { day: 'Thứ 2', focus: 'MT1005 — Giải tích 2', action: '1 Pomodoro 25p về Jacobian + 3 câu Bloom 3–4 (+18 SP).' },
      { day: 'Thứ 3', focus: 'PH1005 — Vật lý 2', action: 'Ôn dấu định luật Lenz & đơn vị eV/nm + 1 lượt Feynman.' },
      { day: 'Thứ 4', focus: 'MT1007 — Đại số tuyến tính', action: 'Luyện khử Gauss–Jordan & kiểm tra nhanh Trace/Det.' },
      { day: 'Thứ 5', focus: 'ME1007 — Vẽ kỹ thuật', action: 'Thực hành Phòng Soi 3D (+20 SP) với X-Ray và Clipping Plane.' },
      { day: 'Thứ 6', focus: 'Đa môn (Bonus +25% EXP)', action: 'Mỗi môn HK2 ≥ 20 SP để phá mốc 100 SP và nhắm 160% Limit Break.' },
      { day: 'Thứ 7', focus: 'Thanh lọc lỗi sai', action: 'Ôn sạch hàng đợi Flashcard SM-2 + 1 lượt Thanh Tẩy Tâm Trí.' },
      { day: 'Chủ nhật', focus: 'Tổng hợp Bloom 5–6', action: 'Thử sức bài toán tổng hợp cho môn thấp nhất và chạy Giám Định AI lại.' },
    ],
  };
}

export async function generateAiStatusDiagnosis(
  snapshot: DiagnosisSnapshot,
  settings: AppSettings
): Promise<AiDiagnosisReport> {
  const canUseGemini = settings.aiMode !== 'demo' && settings.geminiApiKey.trim().length > 10;
  if (!canUseGemini) {
    return buildDemoDiagnosis(snapshot);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: settings.geminiApiKey.trim() });
    const prompt = `Bạn là Cố vấn Khoa học Giáo dục cho sinh viên HK2 HCMUT (PH1005, MT1005, MT1007, ME1007).
Dữ liệu thực tế của học viên:
${JSON.stringify(snapshot, null, 2)}

Hãy trả về DUY NHẤT 1 JSON object tiếng Việt theo schema:
{
  "overallSummary": "tóm tắt 2-3 câu sắc bén",
  "strengths": ["điểm mạnh 1", "điểm mạnh 2", "điểm mạnh 3"],
  "criticalWeaknesses": ["lỗ hổng nguy hiểm 1", "2", "3"],
  "antiBlunderStrategy": ["chiến thuật chống sai ngu 1", "2"],
  "weeklyPlan": [
    { "day": "Thứ 2", "focus": "môn/trọng tâm", "action": "hành động cụ thể" }
  ]
}
(weeklyPlan gồm đúng 7 ngày từ Thứ 2 đến Chủ nhật).`;

    const response = await ai.models.generateContent({
      model: settings.geminiModel || 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction:
          'Bạn là Hệ Thống Giám Định AI sắc sảo trong game RPG học tập. Phân tích trung thực, thực tế dựa trên số liệu Radar 10-100 và 3 loại lỗi sai, không nói chung chung.',
        responseMimeType: 'application/json',
      },
    });

    const parsed = parseJsonSafely<Partial<AiDiagnosisReport>>(response.text || '');
    if (!parsed.overallSummary || !Array.isArray(parsed.weeklyPlan) || parsed.weeklyPlan.length === 0) {
      throw new Error('Phản hồi Giám Định AI thiếu dữ liệu.');
    }

    return {
      id: `diag-${Date.now()}`,
      createdAt: new Date().toISOString(),
      modeUsed: 'gemini',
      overallSummary: String(parsed.overallSummary),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String).slice(0, 4) : [],
      criticalWeaknesses: Array.isArray(parsed.criticalWeaknesses) ? parsed.criticalWeaknesses.map(String).slice(0, 4) : [],
      antiBlunderStrategy: Array.isArray(parsed.antiBlunderStrategy) ? parsed.antiBlunderStrategy.map(String).slice(0, 4) : [],
      weeklyPlan: parsed.weeklyPlan.slice(0, 7).map((item, i) => ({
        day: String(item.day || `Ngày ${i + 1}`),
        focus: String(item.focus || ''),
        action: String(item.action || ''),
      })),
    };
  } catch {
    return buildDemoDiagnosis(snapshot);
  }
}
