import type { SubjectDefinition } from '../../types';

export const linearAlgebraSubject: SubjectDefinition = {
  id: 'linear-algebra',
  code: 'MT1007',
  name: 'Đại số tuyến tính: Ma Trận & Không Gian Vector',
  category: 'Toán học Cơ sở (HK2)',
  description:
    'Nhìn ma trận như phép biến hình không gian: khử Gauss–Jordan, định thức, không gian vector, ánh xạ tuyến tính và chéo hóa trị riêng.',
  accentColor: '#8B5CF6',
  iconName: 'Code2',
  difficulty: 'Trung bình',
  semester: 'HK2',
  archived: false,
  antiBlunderChecklist: [
    'Đã soát kỹ từng phép cộng trừ hàng khi khử Gauss (đặc biệt dấu âm ở phần tử chốt) chưa?',
    'Đã nhớ phép nhân ma trận KHÔNG giao hoán ($AB \\neq BA$) và kiểm tra đúng kích thước $(m\\times n)(n\\times p)$ chưa?',
    'Đã kiểm tra nhanh trị riêng bằng công thức vàng: tổng trị riêng = $\\text{Trace}(A)$ và tích trị riêng = $\\det(A)$ chưa?',
    'Đã kiểm tra điều kiện khả nghịch ($\\det(A) \\neq 0$) và hạng $r(A)$ vs $r(\\bar{A})$ chưa?',
  ],
  nodes: [
    {
      id: 'la-gauss',
      title: 'Ma trận & Khử Gauss–Jordan',
      tier: 1,
      prerequisites: [],
      position: { x: 80, y: 180 },
      whyItExists:
        'Hệ phương trình 3, 10 hay 10.000 ẩn không thể giải bằng phép thế tay. Khử Gauss biến hệ hỗn loạn thành ma trận bậc thang sạch sẽ để máy tính giải theo $O(n^3)$.',
      coreMarkdown: `### 3 phép biến đổi sơ cấp theo hàng
1. Đổi chỗ hai hàng: $R_i \\leftrightarrow R_j$ (làm $\\det$ **đổi dấu**!).
2. Nhân một hàng với số $k \\neq 0$: $R_i \\leftarrow k R_i$.
3. Cộng bội hàng khác: $R_i \\leftarrow R_i + k R_j$ (giữ nguyên $\\det$!).

### Định lý Kronecker–Capelli
- $r(A) < r(\\bar{A})$: **Vô nghiệm**.
- $r(A) = r(\\bar{A}) = n$: **Nghiệm duy nhất**.
- $r(A) = r(\\bar{A}) < n$: **Vô số nghiệm** (có $n - r(A)$ biến tự do).`,
      realWorldAnalogy:
        'Giống giải rubik theo từng tầng: bạn khóa xong cột 1 bằng số 0 phía dưới rồi không được phá vỡ nó khi dọn sang cột 2.',
      keyFormulas: [
        'r(A) = r(\\bar{A}) = n \\implies \\text{duy nhất}',
        'AB \\neq BA \\text{ (nói chung)}',
      ],
      videoKeywords: ['Gaussian elimination row reduction intuition', 'khử Gauss đại số tuyến tính'],
      estimatedMinutes: 25,
    },
    {
      id: 'la-det',
      title: 'Định thức & Hạng Ma trận',
      tier: 2,
      prerequisites: ['la-gauss'],
      position: { x: 350, y: 90 },
      whyItExists:
        'Định thức $\\det(A)$ đo **hệ số co giãn diện tích/thể tích** khi ma trận biến hình không gian. Nếu $\\det(A) = 0$, không gian bị ép bẹp mất 1 chiều nên không thể đảo ngược!',
      coreMarkdown: `### Tính chất vàng của định thức
- $\\det(AB) = \\det(A)\\det(B)$
- $\\det(A^T) = \\det(A)$
- $\\det(kA) = k^n \\det(A)$ với $A$ cỡ $n \\times n$ (**hay quên mũ $n$!**)
- $A$ khả nghịch $\\iff \\det(A) \\neq 0 \\iff r(A) = n$.`,
      realWorldAnalogy:
        'Nếu một bức ảnh 2D bị ép thành một đường thẳng mảnh 1D ($\\det = 0$), không có cách nào "phục hồi ngược" lại tấm ảnh gốc.',
      keyFormulas: [
        '\\det(AB) = \\det(A)\\det(B)',
        '\\det(kA) = k^n \\det(A)',
      ],
      videoKeywords: ['determinant geometric meaning 3Blue1Brown', 'định thức ma trận giải thích'],
      estimatedMinutes: 25,
      unlockedSkillId: 'la-skill-det',
    },
    {
      id: 'la-space',
      title: 'Không gian Vector & Cơ sở',
      tier: 2,
      prerequisites: ['la-gauss'],
      position: { x: 350, y: 280 },
      whyItExists:
        'Mọi vector trong không gian $n$ chiều đều có thể biểu diễn duy nhất qua một bộ **trục tọa độ tối thiểu** không thừa, không thiếu — gọi là **Cơ sở (Basis)**.',
      coreMarkdown: `### Ba tính chất của Cơ sở $B = \\{v_1, \\dots, v_n\\}$
1. **Độc lập tuyến tính** (không vector nào là tổ hợp tuyến tính của các vector còn lại).
2. **Hệ sinh** của không gian $V$.
3. Số vector trong mọi cơ sở luôn bằng nhau và gọi là số chiều **$\dim(V)$**.`,
      realWorldAnalogy:
        'Giống 3 màu cơ bản Đỏ–Xanh lá–Xanh dương (RGB) pha ra được cả triệu màu màn hình; thêm màu Cam vào làm cơ sở là bị dư (phụ thuộc tuyến tính).',
      keyFormulas: [
        '\\dim(\\operatorname{Im} f) + \\dim(\\ker f) = \\dim(V)',
      ],
      videoKeywords: ['linear combinations span basis 3Blue1Brown', 'không gian vector cơ sở đại số tuyến tính'],
      estimatedMinutes: 25,
      unlockedSkillId: 'la-skill-basis',
    },
    {
      id: 'la-transform',
      title: 'Ánh xạ Tuyến tính & Hạt nhân (Kernel)',
      tier: 3,
      prerequisites: ['la-det', 'la-space'],
      position: { x: 650, y: 180 },
      whyItExists:
        'Ánh xạ tuyến tính là linh hồn của đồ họa 3D, robot và mạng nơ-ron. Mỗi cột của ma trận $A$ chính là vị trí mới của vector cơ sở sau phép biến hình!',
      coreMarkdown: `### Định lý Hạng – Số khuyết (Rank–Nullity)
$$\\dim(\\ker f) + \\dim(\\operatorname{Im} f) = n$$

- **Kernel ($\\ker f$):** Tập các vector bị ép về $0$ ($Ax = 0$).
- **Image ($\\operatorname{Im} f$):** Không gian cột của $A$ ($\\dim(\\operatorname{Im} f) = r(A)$).`,
      realWorldAnalogy:
        'Chiếu bóng 3D xuống mặt bàn 2D: mọi điểm nằm trên cùng một tia sáng thẳng đứng đều rơi vào đúng điểm gốc $0$ (đó là Kernel bị mất chiều).',
      keyFormulas: ['\\ker(A) = \\{x : Ax = 0\\}', 'r(A) + \\operatorname{null}(A) = n'],
      videoKeywords: ['linear transformations matrices 3Blue1Brown', 'ánh xạ tuyến tính nhân ảnh'],
      estimatedMinutes: 30,
      unlockedSkillId: 'la-skill-kernel',
    },
    {
      id: 'la-eigen',
      title: 'Trị riêng, Vector riêng & Chéo hóa',
      tier: 4,
      prerequisites: ['la-transform'],
      position: { x: 940, y: 180 },
      whyItExists:
        'Tính $A^{100}$ bằng nhân tay là cực hình. Chéo hóa $A = PDP^{-1}$ tìm ra các **trục không bị đổi hướng** để biến phép nhân ma trận thành lũy thừa số thường $A^{100} = PD^{100}P^{-1}$.',
      coreMarkdown: `### Phương trình đặc trưng & Kiểm tra siêu tốc
$$Av = \\lambda v \\iff \\det(A - \\lambda I) = 0$$

### Mẹo chống sai ngu Trace / Det (luôn kiểm tra lại!)
$$\\sum_{i=1}^n \\lambda_i = \\operatorname{Trace}(A), \\qquad \\prod_{i=1}^n \\lambda_i = \\det(A)$$`,
      realWorldAnalogy:
        'Khi xoay một quả địa cầu, hầu hết điểm đều quay vòng — chỉ riêng các điểm trên **trục Bắc–Nam** là giữ nguyên hướng (đó là Vector riêng!).',
      keyFormulas: [
        '\\sum \\lambda_i = \\operatorname{Trace}(A)',
        '\\prod \\lambda_i = \\det(A)',
      ],
      videoKeywords: ['eigenvectors and eigenvalues 3Blue1Brown', 'trị riêng vector riêng chéo hóa'],
      estimatedMinutes: 35,
      unlockedSkillId: 'la-skill-eigen',
    },
  ],
  questions: [
    {
      id: 'la-q1',
      nodeId: 'la-det',
      bloomLevel: 1,
      type: 'mcq',
      promptMarkdown: 'Cho ma trận vuông $A$ cấp $3$ có $\\det(A) = 2$. Giá trị của $\\det(3A)$ bằng bao nhiêu?',
      options: ['6', '18', '54', '27'],
      correctAnswer: '54',
      explanationMarkdown: 'Với ma trận vuông cấp $n = 3$: $\\det(kA) = k^n \\det(A) = 3^3 \\cdot 2 = 27 \\cdot 2 = 54$.',
      commonBlunderHint: 'Cực kỳ hay quên nâng $k$ lên lũy thừa cấp ma trận $n$ và chọn nhầm $6$!',
      expectedSeconds: 25,
    },
    {
      id: 'la-q2',
      nodeId: 'la-eigen',
      bloomLevel: 2,
      type: 'mcq',
      promptMarkdown: 'Một ma trận $2\\times 2$ có $\\operatorname{Trace}(A) = 7$ và $\\det(A) = 12$. Hai trị riêng của $A$ là cặp số nào?',
      options: ['(3, 4)', '(2, 5)', '(-3, -4)', '(1, 12)'],
      correctAnswer: '(3, 4)',
      explanationMarkdown: 'Tổng trị riêng $= \\operatorname{Trace}(A) = 3 + 4 = 7$ và tích $= \\det(A) = 3 \\cdot 4 = 12$.',
      commonBlunderHint: 'Luôn kiểm tra lại cặp nghiệm đặc trưng bằng cả Trace lẫn Det.',
      expectedSeconds: 30,
    },
    {
      id: 'la-q3',
      nodeId: 'la-transform',
      bloomLevel: 3,
      type: 'fill_blank',
      promptMarkdown: 'Một ánh xạ tuyến tính $f: \\mathbb{R}^5 \\to \\mathbb{R}^4$ có hạng $r(A) = 3$. Hỏi số chiều của hạt nhân $\\dim(\\ker f)$ bằng bao nhiêu?',
      correctAnswer: '2',
      explanationMarkdown: 'Theo định lý Rank–Nullity: $\\dim(\\ker f) = 5 - 3 = 2$.',
      commonBlunderHint: 'Đừng lấy nhầm số chiều không gian đích (4) thay vì không gian nguồn (5)!',
      expectedSeconds: 30,
    },
    {
      id: 'la-q4',
      nodeId: 'la-gauss',
      bloomLevel: 4,
      type: 'find_bug',
      promptMarkdown: 'Khi giải phương trình ma trận $AX = B$ (với $A$ khả nghịch), một sinh viên viết $X = BA^{-1}$. Lỗi sai nằm ở đâu?',
      options: [
        'Phép nhân ma trận không giao hoán, phải nhân trái $X = A^{-1}B$',
        'Phải viết $X = B/A$',
        'Đúng hoàn toàn vì $BA^{-1} = A^{-1}B$',
        'Phải lấy chuyển vị $B^T A^{-1}$',
      ],
      correctAnswer: 'Phép nhân ma trận không giao hoán, phải nhân trái $X = A^{-1}B$',
      explanationMarkdown: 'Nhân bên trái cả 2 vế với $A^{-1}$: $A^{-1}(AX) = A^{-1}B \\implies X = A^{-1}B$.',
      commonBlunderHint: 'Không bao giờ đổi thứ tự nhân ma trận khi chuyển vế!',
      expectedSeconds: 35,
    },
    {
      id: 'la-q5',
      nodeId: 'la-space',
      bloomLevel: 5,
      type: 'scenario',
      promptMarkdown: 'Trong $\\mathbb{R}^3$, một tập gồm **4 vector** khác không bất kỳ có thể là **độc lập tuyến tính** được không?',
      options: ['Có thể nếu cả 4 đều trực giao', 'Không bao giờ, tối đa chỉ 3 vector độc lập', 'Chỉ khi định thức bằng 1', 'Có thể nếu chúng đều là số nguyên'],
      correctAnswer: 'Không bao giờ, tối đa chỉ 3 vector độc lập',
      explanationMarkdown: 'Số lượng vector độc lập tuyến tính không thể vượt quá số chiều của không gian chứa nó ($\\dim \\mathbb{R}^3 = 3$).',
      commonBlunderHint: 'Luôn so số lượng vector $k$ với số chiều không gian $n$ trước khi bấm khử Gauss.',
      expectedSeconds: 30,
    },
    {
      id: 'la-q6',
      nodeId: 'la-eigen',
      bloomLevel: 6,
      type: 'short_essay',
      promptMarkdown: 'Giải thích tại sao một ma trận vuông $A$ cỡ $3\\times 3$ có 3 trị riêng **đôi một phân biệt** thì chắc chắn chéo hóa được.',
      correctAnswer: '3 tri rieng phan biet sinh 3 vector rieng doc lap tuyen tinh lap thanh co so R3',
      explanationMarkdown: 'Các vector riêng ứng với các trị riêng đôi một khác nhau luôn **độc lập tuyến tính**. Vì có đủ 3 vector riêng trong $\\mathbb{R}^3$, chúng tạo thành một cơ sở nên tồn tại $P$ khả nghịch sao cho $P^{-1}AP = D$.',
      commonBlunderHint: 'Khi có trị riêng bội, phải kiểm tra số chiều không gian riêng bằng đúng bội đại số.',
      expectedSeconds: 85,
    },
  ],
  boss: {
    id: 'boss-eigen-phantom',
    name: 'EIGEN PHANTOM',
    title: 'Kiến Trúc Sư Ma Trận',
    archetype: 'eigen_phantom',
    maxHp: 5000,
    atk: 138,
    def: 50,
    accentColor: '#3B82F6',
    phaseTwoThreshold: 0.4,
    lore: 'Nhiều khối lập phương ma trận xoay quanh lõi xanh dương. Phase 2 kích hoạt Ma Trận Suy Biến det = 0 thu hẹp sân — phá 2 lõi trực giao (Gram-Schmidt) để hủy chiêu!',
    attacks: [
      { id: 'la-atk-columns', name: 'Cột Ma Trận Rơi', telegraphShape: 'circle', damageMultiplier: 1.3, cooldownSec: 4.8, windupSec: 1.2, phase: 1, description: 'Thả cột ma trận vuông đỏ xuống mặt sàn.' },
      { id: 'la-atk-grid', name: 'Biến Đổi Lưới Sàn', telegraphShape: 'line', damageMultiplier: 1.3, cooldownSec: 5.5, windupSec: 1.25, phase: 1, description: 'Kéo trượt năng lượng dọc theo hàng ma trận.' },
      { id: 'la-atk-singular', name: 'Ma Trận Suy Biến (det = 0)', telegraphShape: 'ring', damageMultiplier: 1.65, cooldownSec: 6.5, windupSec: 1.3, phase: 2, description: 'Phase 2: thu hẹp sân — phá 2 lõi Gram-Schmidt để hủy chiêu!' },
    ],
    lootTable: [
      { id: 'loot-eigen-signet', name: 'Ấn Ký Đường Chéo Chính', rarity: 'epic', type: 'relic', description: 'Tăng CRIT & giảm hồi chiêu CDR.', dropChance: 0.4 },
    ],
  },
  skills: [
    { id: 'la-skill-gauss', name: 'Khử Gauss Từng Bậc', requiredNodeId: 'la-gauss', hotkey: 1, mpCost: 15, cooldownSec: 4.0, damageMultiplier: 1.85, scalingStat: 'int', effectType: 'slash', description: 'Khử từng tầng giáp Boss thành ma trận bậc thang.', colorHex: '#3B82F6' },
    { id: 'la-skill-gram', name: 'Phép Chiếu Gram-Schmidt', requiredNodeId: 'la-space', hotkey: 2, mpCost: 22, cooldownSec: 6.8, damageMultiplier: 2.25, scalingStat: 'int', effectType: 'field', description: 'Trực chuẩn hóa đấu trường và phá nhanh lõi trực giao.', colorHex: '#8B5CF6' },
    { id: 'la-skill-eigen', name: 'Nhát Cắt Trị Riêng', requiredNodeId: 'la-transform', hotkey: 3, mpCost: 26, cooldownSec: 8.5, damageMultiplier: 2.6, scalingStat: 'int', effectType: 'slash', description: 'Tấn công trực diện dọc theo vector riêng bất biến.', colorHex: '#60A5FA' },
    { id: 'la-skill-det', name: 'Sụp Đổ Định Thức', requiredNodeId: 'la-eigen', hotkey: 4, mpCost: 35, cooldownSec: 12.2, damageMultiplier: 3.4, scalingStat: 'int', effectType: 'chain', description: 'Ép toàn bộ không gian Boss về định thức bằng 0.', colorHex: '#F59E0B' },
  ],
};
