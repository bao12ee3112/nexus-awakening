import type { SubjectDefinition } from '../../types';
import { calculus1Subject } from './calculus-1';
import { calculus2Subject } from './calculus-2';
import { engineeringDrawingSubject } from './engineering-drawing';
import { linearAlgebraSubject } from './linear-algebra';
import { physics2Subject } from './physics-2';
import { pythonCoreSubject } from './python-core';

/**
 * SUBJECT REGISTRY
 * 4 môn Active HK2 HCMUT: PH1005, MT1005, MT1007, ME1007
 * Di Sản HK1 (archived: true): MT1003 (Giải tích 1), PY-101 (Python)
 */
export const BUILT_IN_SUBJECTS: SubjectDefinition[] = [
  physics2Subject,
  calculus2Subject,
  linearAlgebraSubject,
  engineeringDrawingSubject,
  calculus1Subject,
  pythonCoreSubject,
];

export function getAllSubjects(customSubjects: SubjectDefinition[] = []): SubjectDefinition[] {
  const byId = new Map<string, SubjectDefinition>();
  for (const subject of BUILT_IN_SUBJECTS) {
    byId.set(subject.id, subject);
  }
  for (const custom of customSubjects) {
    byId.set(custom.id, { ...custom, isCustom: true });
  }
  return Array.from(byId.values());
}

export function getActiveSubjects(customSubjects: SubjectDefinition[] = []): SubjectDefinition[] {
  return getAllSubjects(customSubjects).filter((s) => !s.archived);
}

export function getArchivedSubjects(customSubjects: SubjectDefinition[] = []): SubjectDefinition[] {
  return getAllSubjects(customSubjects).filter((s) => Boolean(s.archived));
}

export function getArchivedSubjectIds(customSubjects: SubjectDefinition[] = []): Set<string> {
  return new Set(getArchivedSubjects(customSubjects).map((s) => s.id));
}

export function getSubjectById(
  id: string | null | undefined,
  customSubjects: SubjectDefinition[] = []
): SubjectDefinition | undefined {
  if (!id) return undefined;
  return getAllSubjects(customSubjects).find((s) => s.id === id);
}

/**
 * Trả về danh sách bẫy sai ngu đặc thù cho hộp thoại "Soát lỗi 10 giây" (Anti-Blunder Protocol).
 */
export function getSubjectAntiBlunderChecklist(subject: SubjectDefinition): string[] {
  if (subject.antiBlunderChecklist && subject.antiBlunderChecklist.length > 0) {
    return subject.antiBlunderChecklist;
  }

  const haystack = `${subject.name} ${subject.code} ${subject.category}`.toLowerCase();

  if (haystack.includes('giải tích 2') || haystack.includes('giai tich 2') || haystack.includes('đa biến')) {
    return [
      'Đã nhân đúng định thức Jacobian khi đổi biến (cực: r, trụ: r, cầu: r² sin φ) chưa?',
      'Đã đổi đủ cận tích phân theo biến mới và kiểm tra thứ tự lấy tích phân chưa?',
      'Đã kiểm tra dấu của vector pháp tuyến (định lý Green/Stokes/Gauss) chưa?',
      'Đã soát lại đạo hàm riêng và điều kiện cực trị (AC - B² vs f_xx)?',
    ];
  }

  if (haystack.includes('vật lý') || haystack.includes('vat ly') || haystack.includes('quang') || haystack.includes('điện từ')) {
    return [
      'Đã đổi đồng nhất đơn vị (eV ↔ J, nm ↔ m, cm ↔ m, μC ↔ C) trước khi bấm máy chưa?',
      'Đã kiểm tra dấu (-) của định luật Lenz / chiều từ trường theo quy tắc bàn tay phải chưa?',
      'Đã soát bậc độ lớn (10⁻⁹, 10⁻¹⁹, hằng số h, c, ε₀) để loại trừ đáp án vô lý chưa?',
      'Đã đọc kỹ câu hỏi yêu cầu giá trị đại số có dấu hay chỉ độ lớn?',
    ];
  }

  if (haystack.includes('đại số tuyến tính') || haystack.includes('dai so tuyen tinh') || haystack.includes('linear')) {
    return [
      'Đã kiểm tra lại từng phép cộng trừ hàng khi khử Gauss (đặc biệt dấu âm ở phần tử chốt) chưa?',
      'Đã nhớ phép nhân ma trận KHÔNG giao hoán (AB ≠ BA) và kiểm tra kích thước (m×n)(n×p) chưa?',
      'Đã dùng quy tắc kiểm tra nhanh: tổng trị riêng = Trace(A), tích trị riêng = Det(A) chưa?',
      'Đã kiểm tra điều kiện khả nghịch (Det(A) ≠ 0) và hạng ma trận chưa?',
    ];
  }

  if (haystack.includes('vẽ kỹ thuật') || haystack.includes('ve ky thuat') || haystack.includes('hình chiếu')) {
    return engineeringDrawingSubject.antiBlunderChecklist!;
  }

  return [
    'Đã đọc lại yêu cầu cuối cùng của đề bài (tránh nhầm "chọn câu SAI" / "không phải") chưa?',
    'Đã kiểm tra dấu (+/-), đơn vị đo và điều kiện biên/điều kiện xác định chưa?',
    'Với câu tính toán, đã nhẩm kiểm tra lại bước biến đổi dễ sai nhất chưa?',
    'Đã chắc chắn câu trả lời khớp đúng định dạng đề yêu cầu chưa?',
  ];
}

export interface ValidationResult {
  valid: boolean;
  error?: string;
  subject?: SubjectDefinition;
}

export function validateSubjectDefinition(raw: unknown): ValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Dữ liệu JSON phải là một đối tượng môn học hợp lệ.' };
  }

  const obj = raw as Record<string, unknown>;
  const requiredStrings = ['id', 'code', 'name', 'category', 'description'];
  for (const field of requiredStrings) {
    if (typeof obj[field] !== 'string' || !(obj[field] as string).trim()) {
      return { valid: false, error: `Thiếu hoặc sai kiểu trường bắt buộc: "${field}".` };
    }
  }

  if (!Array.isArray(obj.nodes) || obj.nodes.length === 0) {
    return { valid: false, error: 'Môn học phải có ít nhất 1 node kiến thức trong "nodes".' };
  }

  for (const node of obj.nodes) {
    if (!node || typeof node !== 'object') {
      return { valid: false, error: 'Một node kiến thức trong "nodes" không hợp lệ.' };
    }
    const n = node as Record<string, unknown>;
    if (typeof n.id !== 'string' || typeof n.title !== 'string') {
      return { valid: false, error: 'Mỗi node bắt buộc có "id" và "title" dạng chuỗi.' };
    }
  }

  if (!obj.boss || typeof obj.boss !== 'object') {
    return { valid: false, error: 'Môn học phải định nghĩa đối tượng "boss" đại diện.' };
  }

  const questions = Array.isArray(obj.questions) ? obj.questions : [];
  const skills = Array.isArray(obj.skills) ? obj.skills : [];

  const normalized: SubjectDefinition = {
    id: (obj.id as string).trim().toLowerCase().replace(/\s+/g, '-'),
    code: (obj.code as string).trim().toUpperCase(),
    name: (obj.name as string).trim(),
    category: (obj.category as string).trim(),
    description: (obj.description as string).trim(),
    accentColor: typeof obj.accentColor === 'string' ? obj.accentColor : '#00F0FF',
    iconName: typeof obj.iconName === 'string' ? obj.iconName : 'BookOpen',
    difficulty:
      obj.difficulty === 'Cơ bản' ||
      obj.difficulty === 'Trung bình' ||
      obj.difficulty === 'Nâng cao'
        ? obj.difficulty
        : 'Trung bình',
    hasOrthographic3DLab: Boolean(obj.hasOrthographic3DLab),
    antiBlunderChecklist: Array.isArray(obj.antiBlunderChecklist)
      ? (obj.antiBlunderChecklist as string[])
      : undefined,
    nodes: obj.nodes as SubjectDefinition['nodes'],
    questions: questions as SubjectDefinition['questions'],
    boss: obj.boss as SubjectDefinition['boss'],
    skills: skills as SubjectDefinition['skills'],
    isCustom: true,
    createdAt: typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
  };

  return { valid: true, subject: normalized };
}
