# ARCHITECTURE_AND_EXPANSION.md

Tài liệu kiến trúc & hướng dẫn mở rộng dành cho **NEXUS AWAKENING — Hệ Thống Học Tập & Chuyển Sinh Anh Hùng**.  
Mục tiêu cốt lõi: cho phép thêm **môn học mới**, **Boss 3D mới**, và **dạng bài tập Bloom mới** theo dạng plugin độc lập mà **không làm hỏng hoặc phải viết lại mã nguồn cũ**.

---

## 1. Tổng quan Kiến trúc Modular

```text
nexus-awakening/
├── ARCHITECTURE_AND_EXPANSION.md   # Tài liệu hướng dẫn mở rộng (file này)
├── src/
│   ├── types/                      # Hợp đồng dữ liệu TypeScript Strict Mode
│   │   ├── subject.ts              # SubjectDefinition, KnowledgeNode, BloomQuestion, Boss, Skill
│   │   ├── learner.ts              # HeroProfile, CoreStats (6 chỉ số), CombatStats
│   │   ├── study.ts                # NodeProgress, RabbitHole, DailyQuest, Blunder, Feynman, SM-2
│   │   └── system.ts               # AppRoute, AppSettings, Notification, BackupPayload
│   ├── data/
│   │   └── subjects/               # PLUGIN REGISTRY — mỗi môn học là 1 module độc lập
│   │       ├── index.ts            # Danh sách môn tích hợp sẵn + Validator
│   │       ├── calculus-1.ts       # Môn mẫu 1: Giải tích 1 (KaTeX LaTeX)
│   │       └── python-core.ts      # Môn mẫu 2: Lập trình Python Nền tảng (Syntax Highlight)
│   ├── db/
│   │   └── database.ts             # Dexie IndexedDB (Local-First, Zero-Auth, versioned)
│   ├── services/
│   │   ├── statCalculator.ts       # Công thức EXP, Level, Danh hiệu, Quy đổi chỉ số RPG
│   │   ├── geminiService.ts        # Adapter @google/genai + Chế độ Demo/Offline Thông minh
│   │   ├── backupService.ts        # Xuất/Nhập toàn bộ dữ liệu dạng .json
│   │   └── soundService.ts         # Tổng hợp âm thanh Web Audio API (không cần file MP3 ngoài)
│   ├── store/
│   │   ├── useSystemStore.ts       # Điều hướng, Focus Mode, Ctrl+K, Thông báo Hologram, Cài đặt
│   │   ├── useHeroStore.ts         # Hồ sơ Anh Hùng, EXP, Streak, Limit Break, Daily Quests
│   │   └── useStudyStore.ts        # Tiến độ Node, Pomodoro/Flow Mode, Môn tùy chỉnh, Hố Thỏ
│   ├── components/                 # UI components tái sử dụng theo chuẩn Clean Anime HUD
│   └── pages/                      # CommandHub, SubjectWorkspace, Status, Dungeon, Settings
```

### Luồng dữ liệu một chiều (Data Flow)
```text
Subject Registry (built-in .ts + customSubjects trong IndexedDB)
        │
        ▼
Dexie.js (IndexedDB bền vững cục bộ)
        │   ▲
        │   │ (đồng bộ ghi nguyên tử)
        ▼   │
Zustand Stores (useSystemStore, useHeroStore, useStudyStore)
        │
        ▼
UI (HUD, Bản Đồ Kiến Thức, Lò Rèn Bloom, Bảng Trạng Thái) & Đấu Trường 3D
```

---

## 2. Hướng dẫn thêm Môn Học mới (Subject Plugin)

### Cách A — Thêm trực tiếp bằng code (Khuyến nghị cho môn học chuẩn hóa)
1. Tạo tệp mới tại `src/data/subjects/<slug>.ts`, ví dụ `src/data/subjects/physics-1.ts`.
2. Implement đầy đủ interface `SubjectDefinition` từ `src/types/subject.ts`:

```ts
import type { SubjectDefinition } from '../../types';

export const physics1Subject: SubjectDefinition = {
  id: 'physics-1',
  code: 'PHY-101',
  name: 'Vật lý Đại cương 1',
  category: 'Khoa học Tự nhiên',
  description: 'Cơ học Newton, bảo toàn năng lượng và dao động điều hòa theo tư duy bản chất.',
  accentColor: '#38BDF8',
  iconName: 'Orbit', // Hỗ trợ: Sigma, Terminal, Orbit, Atom, Cpu, BookOpen, Brain, Code2
  difficulty: 'Trung bình',
  nodes: [
    {
      id: 'phy-vectors',
      title: 'Vector & Hệ quy chiếu',
      tier: 1,
      prerequisites: [], // Rỗng => tự động mở khóa từ đầu
      position: { x: 80, y: 180 }, // Tọa độ hiển thị trên React Flow (Giai đoạn 2)
      whyItExists: 'Mô tả đồng thời cả độ lớn và phương hướng của chuyển động thực tế.',
      coreMarkdown: 'Tổng hợp hai vector $\\vec{F}_1$ và $\\vec{F}_2$: $$\\vec{F}_{net} = \\vec{F}_1 + \\vec{F}_2$$',
      realWorldAnalogy: 'Giống như chỉ đường: nói "đi 500m" là vô nghĩa nếu không nói đi về hướng nào.',
      keyFormulas: ['\\vec{F}_{net} = m\\vec{a}', '|\\vec{v}| = \\sqrt{v_x^2 + v_y^2}'],
      estimatedMinutes: 20,
      unlockedSkillId: 'phy-skill-impulse',
    },
  ],
  questions: [
    {
      id: 'phy-q1',
      nodeId: 'phy-vectors',
      bloomLevel: 1, // 1..6 tương ứng thang Bloom
      type: 'mcq',
      promptMarkdown: 'Đại lượng nào sau đây là đại lượng **vector**?',
      options: ['Khối lượng', 'Thời gian', 'Gia tốc', 'Nhiệt độ'],
      correctAnswer: 'Gia tốc',
      explanationMarkdown: 'Gia tốc có cả độ lớn và hướng thay đổi vận tốc: $\\vec{a} = \\frac{d\\vec{v}}{dt}$.',
      commonBlunderHint: 'Đừng nhầm tốc độ (vô hướng) với vận tốc/gia tốc (vector).',
      expectedSeconds: 30,
    },
  ],
  boss: {
    id: 'boss-newton-colossus',
    name: 'Cự Thần Quán Tính',
    title: 'Chúa Tể Lực Ma Sát',
    archetype: 'custom_construct', // Giai đoạn 4 ánh xạ sang model 3D tương ứng
    maxHp: 2400,
    atk: 120,
    def: 45,
    accentColor: '#38BDF8',
    phaseTwoThreshold: 0.4,
    lore: 'Thực thể bảo vệ định luật bảo toàn trong Hầm Ngục Cơ Học.',
    attacks: [
      {
        id: 'atk-shockwave',
        name: 'Sóng Phản Lực',
        telegraphShape: 'ring',
        damageMultiplier: 1.2,
        cooldownSec: 6,
        windupSec: 1.5,
        phase: 'both',
        description: 'Tạo vòng xung kích mở rộng trên sàn đấu trường.',
      },
    ],
    lootTable: [
      {
        id: 'loot-pendulum-core',
        name: 'Lõi Con Lắc Vĩnh Cửu',
        rarity: 'epic',
        type: 'relic',
        description: 'Tăng tốc độ tích lũy AGI khi giải bài đúng hạn.',
        dropChance: 0.5,
      },
    ],
  },
  skills: [
    {
      id: 'phy-skill-impulse',
      name: 'Xung Lượng Newton',
      requiredNodeId: 'phy-vectors',
      hotkey: 1,
      mpCost: 18,
      cooldownSec: 5,
      damageMultiplier: 1.8,
      scalingStat: 'str',
      effectType: 'slash',
      description: 'Tung xung lực phá vỡ khiên quái vật theo đường thẳng.',
      colorHex: '#38BDF8',
    },
  ],
};
```

3. Đăng ký vào `src/data/subjects/index.ts`:

```ts
import { physics1Subject } from './physics-1';

export const BUILT_IN_SUBJECTS: SubjectDefinition[] = [
  calculus1Subject,
  pythonCoreSubject,
  physics1Subject, // <-- Chỉ cần thêm 1 dòng này
];
```

4. Khi khởi động lại ứng dụng, `initializeDatabase()` trong `src/db/database.ts` tự động đồng bộ node trạng thái ban đầu (các node `prerequisites: []` sẽ ở trạng thái `available`, không ghi đè tiến độ môn cũ).

### Cách B — Tạo trực tiếp trên UI hoặc Import file `.json`
- Vào **Trang Chủ (Command Hub)** → nhấn **Gọi AI / Tạo Môn Mới**.
- Chọn tạo bằng **AI / Demo Thông minh** từ đề cương dán vào, tạo thủ công, hoặc **Import `.json`** khớp schema `SubjectDefinition`.
- Hàm `validateSubjectDefinition()` sẽ kiểm tra toàn vẹn cấu trúc trước khi lưu vào bảng `customSubjects` trong IndexedDB.

---

## 3. Hướng dẫn thêm Boss 3D mới (Chuẩn bị cho Giai đoạn 4)

Hệ thống Boss được thiết kế tách rời giữa **dữ liệu (Schema)** và **bộ dựng 3D (Renderer)**:

1. Khai báo `BossDefinition` trong môn học của bạn (`src/data/subjects/<slug>.ts`).
2. Thêm giá trị archetype mới (nếu muốn hình thái procedural riêng) vào union `BossArchetype` trong `src/types/subject.ts`:
   ```ts
   export type BossArchetype =
     | 'calculus_guardian'
     | 'exception_behemoth'
     | 'blunder_demon'
     | 'custom_construct'
     | 'quantum_sentinel'; // archetype mới
   ```
3. Ở Giai đoạn 4 (`src/components/dungeon/bossRegistry.ts`), đăng ký component Three.js/R3F tương ứng với `quantum_sentinel`.
4. **Tùy chọn nâng cao (GLB model):** Trường `glbModelPath?: string` đã có sẵn trên `BossDefinition`. Khi muốn dùng mô hình `.glb` nội bộ trong `public/models/`, đặt file vào thư mục `public/models/<boss>.glb` và gán `glbModelPath: '/models/<boss>.glb'` — bộ nạp 3D sẽ tự fallback về procedural mesh nếu chưa có file.

---

## 4. Hướng dẫn thêm Dạng Bài Tập mới (Bloom Question Type)

Hiện hỗ trợ 5 dạng chuẩn trong `BloomQuestionType`: `'mcq' | 'fill_blank' | 'short_essay' | 'find_bug' | 'scenario'`.

Để thêm dạng mới (ví dụ: `'ordering'` — sắp xếp bước chứng minh):
1. Mở rộng union `BloomQuestionType` trong `src/types/subject.ts`.
2. Bổ sung trường dữ liệu optional cần thiết trong `BloomQuestion` (ví dụ `steps?: string[]`). **Không sửa hoặc xóa** trường cũ để đảm bảo tương thích ngược với ngân hàng câu hỏi và file backup `.json`.
3. Ở Giai đoạn 2 (`PracticeForge`), thêm component render + hàm chấm điểm cho `'ordering'` vào registry `QUESTION_RENDERERS[question.type]`.
4. Cập nhật JSON schema trong prompt của `src/services/geminiService.ts` để AI biết cách sinh dạng bài mới.

---

## 5. Quy tắc Bảo toàn Dữ liệu & Versioning Dexie.js

- Hiện tại database `NexusAwakeningDB` đang ở **`version(1)`**.
- **TUYỆT ĐỐI KHÔNG** sửa trực tiếp schema của `version(1)` sau khi đã có dữ liệu người dùng. Khi cần thêm bảng/index mới ở các giai đoạn sau, luôn tăng lên `this.version(2).stores({ ... })` và thêm `.upgrade(tx => ...)` nếu cần migrate trường dữ liệu.
- Mọi bản sao lưu JSON (`BackupPayload`) đều gắn `schemaVersion: 1` và `app: 'NEXUS_AWAKENING'`. Hàm `importFullBackup()` chạy bên trong Dexie transaction nguyên tử (`rw`) để tránh hỏng dữ liệu nửa chừng nếu file import lỗi.
- `geminiApiKey` chỉ lưu cục bộ tại IndexedDB trên máy người dùng, không bao giờ gửi đến bất kỳ server trung gian nào ngoài API chính thức của Google Gemini.
