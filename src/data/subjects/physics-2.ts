import type { SubjectDefinition } from '../../types';

export const physics2Subject: SubjectDefinition = {
  id: 'physics-2',
  code: 'PH1005',
  name: 'Vật lý 2: Điện từ – Quang – Lượng tử',
  category: 'Khoa học Tự nhiên (HK2)',
  description:
    'Từ trường điện tĩnh, định luật Gauss, cảm ứng Faraday–Lenz, giao thoa/nhiễu xạ ánh sáng và nền móng cơ học lượng tử HCMUT.',
  accentColor: '#38BDF8',
  iconName: 'Orbit',
  difficulty: 'Nâng cao',
  semester: 'HK2',
  archived: false,
  antiBlunderChecklist: [
    'Đã đổi đồng nhất đơn vị (eV ↔ J, nm ↔ m, cm ↔ m, μC ↔ C) trước khi bấm máy chưa?',
    'Đã kiểm tra dấu (-) của định luật Lenz và quy tắc bàn tay phải cho lực Lorentz / từ trường chưa?',
    'Đã soát bậc độ lớn (10⁻⁹, 10⁻¹⁹, h = 6.626×10⁻³⁴, c = 3×10⁸) để loại trừ đáp án vô lý chưa?',
    'Đã đọc kỹ đề hỏi cường độ điện trường/từ trường (có hướng) hay độ lớn (vô hướng)?',
  ],
  nodes: [
    {
      id: 'ph2-gauss',
      title: 'Điện trường & Định luật Gauss',
      tier: 1,
      prerequisites: [],
      position: { x: 80, y: 180 },
      whyItExists:
        'Tính tích phân Coulomb cho khối cầu hay mặt trụ vô hạn rất cực. Định luật Gauss biến bài toán tích phân 3D thành phép chia đối xứng cực nhanh.',
      coreMarkdown: `### Định luật Gauss dạng tích phân
Thông lượng điện trường đi xuyên qua mặt kín bất kỳ chỉ phụ thuộc vào **điện tích nằm gọn bên trong mặt kín đó**:

$$\\oint_S \\vec{E} \\cdot d\\vec{A} = \\frac{q_{\\text{in}}}{\\varepsilon_0}$$

- Với mặt cầu bán kính $r$: $E(r) = \\frac{q_{\\text{in}}}{4\\pi\\varepsilon_0 r^2}$.
- Với dây dẫn thẳng dài vô hạn mật độ $\\lambda$: $E(r) = \\frac{\\lambda}{2\\pi\\varepsilon_0 r}$.`,
      realWorldAnalogy:
        'Giống như vòi phun nước đặt trong một chiếc lồng lưới: dù lồng hình cầu hay hình hộp, tổng lượng nước chảy qua lưới trong 1 giây vẫn đúng bằng lưu lượng vòi phun bên trong.',
      keyFormulas: [
        '\\oint_S \\vec{E}\\cdot d\\vec{A} = \\frac{q_{\\text{in}}}{\\varepsilon_0}',
        '\\vec{F} = q\\vec{E}',
      ],
      videoKeywords: ['Gauss law electric flux intuition', 'định luật Gauss vật lý 2'],
      estimatedMinutes: 25,
    },
    {
      id: 'ph2-faraday',
      title: 'Từ trường & Cảm ứng Faraday–Lenz',
      tier: 2,
      prerequisites: ['ph2-gauss'],
      position: { x: 350, y: 90 },
      whyItExists:
        'Cảm ứng điện từ là lý do thế giới có máy phát điện, sạc không dây và động cơ điện. Khi từ thông **biến thiên**, tự nhiên sinh ra dòng điện để *chống lại sự thay đổi đó*.',
      coreMarkdown: `### Định luật Faraday–Lenz
$$\\mathcal{E} = -\\frac{d\\Phi_B}{dt}, \\quad \\Phi_B = \\int_S \\vec{B}\\cdot d\\vec{A}$$

- **CẢNH BÁO DẤU (-):** Dấu âm của **định luật Lenz** là biểu hiện bảo toàn năng lượng. Dòng cảm ứng luôn tạo ra từ trường **ngược chiều sự biến thiên** $\\Delta \\Phi_B$!
- Lực Lorentz: $\\vec{F} = q(\\vec{E} + \\vec{v} \\times \\vec{B})$ (chú ý quy tắc bàn tay phải và dấu của $q$).`,
      realWorldAnalogy:
        'Từ thông giống một cánh cửa lò xo: bạn đẩy mạnh vào thì lò xo đẩy ngược lại, bạn kéo ra thì lò xo níu lại.',
      keyFormulas: [
        '\\mathcal{E} = -N\\frac{d\\Phi_B}{dt}',
        '\\vec{F}_B = q\\vec{v} \\times \\vec{B}',
      ],
      videoKeywords: ['Faraday Lenz law negative sign animation', 'định luật cảm ứng điện từ Lenz'],
      estimatedMinutes: 30,
      unlockedSkillId: 'ph2-skill-lorentz',
    },
    {
      id: 'ph2-interference',
      title: 'Giao thoa & Nhiễu xạ Ánh sáng',
      tier: 2,
      prerequisites: ['ph2-gauss'],
      position: { x: 350, y: 280 },
      whyItExists:
        'Ánh sáng không chỉ đi thẳng như tia hình học — khi qua khe hẹp cỡ micromét, bản chất **sóng** lộ diện qua các vân sáng tối xen kẽ.',
      coreMarkdown: `### Điều kiện giao thoa Young (2 khe)
Hiệu quang lộ $\\Delta d = a\\frac{x}{D}$:
- **Vân sáng bậc $k$:** $\\Delta d = k\\lambda \\implies x_s = k\\frac{\\lambda D}{a}$
- **Vân tối:** $\\Delta d = \\left(k + \\frac{1}{2}\\right)\\lambda$
- **Khoảng vân:** $i = \\frac{\\lambda D}{a}$ (đổi $\\lambda$ từ **nm sang m**!).`,
      realWorldAnalogy:
        'Hai viên sỏi ném xuống mặt hồ tạo 2 hệ sóng vòng: nơi 2 đỉnh gặp nhau nước dâng cao (vân sáng), nơi đỉnh gặp đáy mặt nước phẳng lặng (vân tối).',
      keyFormulas: [
        'i = \\frac{\\lambda D}{a}',
        'a\\sin\\theta = k\\lambda \\text{ (cực tiểu nhiễu xạ 1 khe)}',
      ],
      videoKeywords: ['double slit interference diffraction visualization', 'giao thoa Young vật lý 2'],
      estimatedMinutes: 25,
      unlockedSkillId: 'ph2-skill-wave',
    },
    {
      id: 'ph2-photoelectric',
      title: 'Quang học Lượng tử & Hiệu ứng Quang điện',
      tier: 3,
      prerequisites: ['ph2-interference'],
      position: { x: 650, y: 180 },
      whyItExists:
        'Vật lý cổ điển không giải thích nổi vì sao ánh sáng đỏ dù chói đến đâu cũng không bật được electron ra khỏi kẽm, còn ánh sáng tử ngoại yếu vẫn bật được ngay.',
      coreMarkdown: `### Phương trình Einstein cho hiệu ứng quang điện
$$\\frac{hc}{\\lambda} = A + K_{\\max} = A + eU_h$$

### Chuyển đổi đơn vị "sống còn"
- $1\\text{ eV} = 1.6 \\times 10^{-19}\\text{ J}$
- Mẹo nhanh siêu tốc: $hc \\approx 1240\\text{ eV}\\cdot\\text{nm}$!`,
      realWorldAnalogy:
        'Mỗi photon giống một đồng xu năng lượng riêng lẻ: dù bạn ném 1000 đồng 1.000đ vẫn không mua được ổ bánh mì 10.000đ nếu máy bán hàng không cho gom xu.',
      keyFormulas: [
        'E_{\\text{photon}} = hf = \\frac{hc}{\\lambda}',
        'hc \\approx 1240\\text{ eV}\\cdot\\text{nm}',
      ],
      videoKeywords: ['photoelectric effect Einstein explanation', 'hiệu ứng quang điện vật lý 2'],
      estimatedMinutes: 25,
      unlockedSkillId: 'ph2-skill-photon',
    },
    {
      id: 'ph2-quantum',
      title: 'Sóng De Broglie & Hệ thức Bất định Heisenberg',
      tier: 4,
      prerequisites: ['ph2-faraday', 'ph2-photoelectric'],
      position: { x: 940, y: 180 },
      whyItExists:
        'Ở thang nguyên tử, electron vừa mang tính hạt vừa mang tính sóng. Ta không thể đồng thời biết chính xác tuyệt đối cả vị trí lẫn động lượng của nó.',
      coreMarkdown: `### Hai trụ cột cơ học lượng tử cơ bản
- **Bước sóng De Broglie:** $\\lambda = \\frac{h}{p} = \\frac{h}{mv}$
- **Hệ thức bất định Heisenberg:**
$$\\Delta x \\cdot \\Delta p_x \\ge \\frac{\\hbar}{2}, \\quad \\hbar = \\frac{h}{2\\pi}$$`,
      realWorldAnalogy:
        'Chụp một viên đạn bay trong đêm: nếu màn trập cực nhanh để biết rõ *vị trí*, bức ảnh mất hẳn vệt chuyển động nên không đoán được *tốc độ*.',
      keyFormulas: [
        '\\lambda = \\frac{h}{p}',
        '\\Delta x \\cdot \\Delta p_x \\ge \\frac{\\hbar}{2}',
      ],
      videoKeywords: ['de Broglie wavelength Heisenberg uncertainty intuition', 'sóng vật chất lượng tử'],
      estimatedMinutes: 30,
      unlockedSkillId: 'ph2-skill-quantum',
    },
  ],
  questions: [
    {
      id: 'ph2-q1',
      nodeId: 'ph2-gauss',
      bloomLevel: 1,
      type: 'mcq',
      promptMarkdown: 'Theo định luật Gauss, thông lượng điện trường qua mặt kín $S$ bằng đại lượng nào?',
      options: ['$\\frac{q_{\\text{in}}}{\\varepsilon_0}$', '$q_{\\text{in}} \\cdot \\varepsilon_0$', '$\\frac{q_{\\text{out}}}{4\\pi\\varepsilon_0}$', '$0$ nếu $S$ là hình hộp'],
      correctAnswer: '$\\frac{q_{\\text{in}}}{\\varepsilon_0}$',
      explanationMarkdown: 'Thông lượng $\\Phi_E = \\oint_S \\vec{E}\\cdot d\\vec{A} = \\frac{q_{\\text{in}}}{\\varepsilon_0}$, không phụ thuộc hình dạng mặt kín hay điện tích bên ngoài.',
      commonBlunderHint: 'Đừng cộng cả điện tích nằm ngoài mặt kín vào $q_{\\text{in}}$.',
      expectedSeconds: 25,
    },
    {
      id: 'ph2-q2',
      nodeId: 'ph2-faraday',
      bloomLevel: 2,
      type: 'mcq',
      promptMarkdown: 'Dấu âm $(-)$ trong định luật Faraday–Lenz $\\mathcal{E} = -\\frac{d\\Phi_B}{dt}$ mang ý nghĩa bản chất nào?',
      options: [
        'Từ thông luôn âm theo quy ước',
        'Suất điện động cảm ứng luôn chống lại nguyên nhân sinh ra sự biến thiên từ thông',
        'Chỉ đúng khi dây dẫn làm bằng đồng',
        'Có thể bỏ qua khi tính chiều dòng điện cảm ứng',
      ],
      correctAnswer: 'Suất điện động cảm ứng luôn chống lại nguyên nhân sinh ra sự biến thiên từ thông',
      explanationMarkdown: 'Đó là hệ quả trực tiếp của định luật bảo toàn năng lượng (ngăn dòng điện tự tăng vô hạn).',
      commonBlunderHint: 'Nhầm chiều từ trường cảm ứng ngược chiều $\\vec{B}$ thay vì ngược chiều biến thiên $\\Delta\\vec{B}$.',
      expectedSeconds: 30,
    },
    {
      id: 'ph2-q3',
      nodeId: 'ph2-photoelectric',
      bloomLevel: 3,
      type: 'fill_blank',
      promptMarkdown: 'Một photon có bước sóng $\\lambda = 620\\text{ nm}$. Dùng mẹo $hc \\approx 1240\\text{ eV}\\cdot\\text{nm}$, năng lượng photon bằng bao nhiêu **eV**? (nhập số):',
      correctAnswer: '2',
      explanationMarkdown: '$E = \\frac{hc}{\\lambda} = \\frac{1240}{620} = 2\\text{ eV}$.',
      commonBlunderHint: 'Cực kỳ cẩn thận đơn vị: nếu dùng J thì phải đổi $620\\text{ nm} = 6.2\\times 10^{-7}\\text{ m}$ và $1\\text{ eV} = 1.6\\times 10^{-19}\\text{ J}$.',
      expectedSeconds: 35,
    },
    {
      id: 'ph2-q4',
      nodeId: 'ph2-interference',
      bloomLevel: 4,
      type: 'find_bug',
      promptMarkdown: 'Một sinh viên thay $\\lambda = 500\\text{ nm}$, $a = 1\\text{ mm}$, $D = 2\\text{ m}$ vào $i = \\frac{\\lambda D}{a}$ và ghi kết quả $i = 1000\\text{ mm}$. Sai lầm nằm ở đâu?',
      options: [
        'Quên đổi $\\lambda$ từ nm và $a$ từ mm sang cùng đơn vị mét',
        'Sai công thức khoảng vân (phải nhân $a$ chia $D$)',
        'Phải nhân thêm hệ số $2\\pi$',
        'Ánh sáng 500 nm không gây giao thoa được',
      ],
      correctAnswer: 'Quên đổi $\\lambda$ từ nm và $a$ từ mm sang cùng đơn vị mét',
      explanationMarkdown: 'Đổi chuẩn SI: $i = \\frac{500\\times 10^{-9} \\cdot 2}{1\\times 10^{-3}} = 10^{-3}\\text{ m} = 1\\text{ mm}$.',
      commonBlunderHint: 'Luôn kiểm tra bậc độ lớn: khoảng vân thường cỡ **0.1 mm – 5 mm**, không bao giờ 1000 mm!',
      expectedSeconds: 45,
    },
    {
      id: 'ph2-q5',
      nodeId: 'ph2-photoelectric',
      bloomLevel: 5,
      type: 'scenario',
      promptMarkdown: 'Chiếu ánh sáng đơn sắc có $E_{\\text{photon}} = 3.2\\text{ eV}$ vào kim loại có công thoát $A = 4.5\\text{ eV}$. Nếu tăng cường độ chùm sáng lên gấp 100 lần thì điều gì xảy ra?',
      options: [
        'Electron bật ra với động năng lớn gấp 100 lần',
        'Vẫn KHÔNG có electron nào bật ra khỏi bề mặt',
        'Công thoát kim loại tự giảm xuống 3.2 eV',
        'Xuất hiện dòng quang điện sau đúng 1 giây tích lũy',
      ],
      correctAnswer: 'Vẫn KHÔNG có electron nào bật ra khỏi bề mặt',
      explanationMarkdown: 'Vì $E_{\\text{photon}} < A$, năng lượng từng photon riêng lẻ không đủ thắng công thoát; tăng cường độ chỉ tăng *số lượng* photon chứ không tăng năng lượng mỗi photon.',
      commonBlunderHint: 'Tách biệt rạch ròi: **bước sóng/tần số** quyết định *có bật ra không*; **cường độ** quyết định *số lượng* electron.',
      expectedSeconds: 45,
    },
    {
      id: 'ph2-q6',
      nodeId: 'ph2-quantum',
      bloomLevel: 6,
      type: 'short_essay',
      promptMarkdown: 'Giải thích ngắn gọn tại sao một hạt bị giam trong hộp nano càng hẹp ($\\Delta x$ càng nhỏ) thì năng lượng tối thiểu của nó lại **càng lớn** dựa trên hệ thức bất định Heisenberg.',
      correctAnswer: 'heisenberg delta x nho delta p lon dong nang tang',
      explanationMarkdown: 'Theo $\\Delta x \\cdot \\Delta p_x \\ge \\frac{\\hbar}{2}$, khi ép $\\Delta x$ càng nhỏ thì độ bất định động lượng $\\Delta p_x$ bắt buộc tăng mạnh, kéo theo động năng tối thiểu $K \\sim \\frac{p^2}{2m}$ tăng vọt (năng lượng điểm không).',
      commonBlunderHint: 'Nhớ liên hệ động lượng $p$ với động năng $K = p^2 / (2m)$.',
      expectedSeconds: 95,
    },
  ],
  boss: {
    id: 'boss-maxwell-overlord',
    name: 'MAXWELL OVERLORD',
    title: 'Cự Thú Sóng Hạt',
    archetype: 'maxwell_overlord',
    maxHp: 5000,
    atk: 140,
    def: 52,
    accentColor: '#38BDF8',
    phaseTwoThreshold: 0.4,
    lore: 'Hai vòng sóng điện – từ vuông góc xoay quanh lõi quang tử. Dưới 40% HP sẽ kích hoạt Sụp Đổ Hàm Sóng, phân thân 3 bóng mờ lượng tử — đánh trúng bản thể thật phát sáng bước sóng ngắn để gây choáng!',
    attacks: [
      { id: 'ph2-atk-sine', name: 'Sóng Hình Sin', telegraphShape: 'line', damageMultiplier: 1.25, cooldownSec: 4.8, windupSec: 1.2, phase: 1, description: 'Quét sóng điện từ hình sin ngang sàn đấu.' },
      { id: 'ph2-atk-ring', name: 'Giao Thoa Đồng Tâm', telegraphShape: 'ring', damageMultiplier: 1.35, cooldownSec: 5.5, windupSec: 1.3, phase: 'both', description: 'Vòng giao thoa đồng tâm nở rộng — nhấn Space lướt né.' },
      { id: 'ph2-atk-collapse', name: 'Sụp Đổ Hàm Sóng', telegraphShape: 'circle', damageMultiplier: 1.65, cooldownSec: 6.5, windupSec: 1.25, phase: 2, description: 'Phase 2: phân thân 3 bóng mờ lượng tử, bản thể thật phát sáng mạnh.' },
    ],
    lootTable: [
      { id: 'loot-planck-core', name: 'Lõi Hằng Số Planck', rarity: 'legendary', type: 'relic', description: 'Khuếch đại sát thương phép MATK theo lượng tử.', dropChance: 0.3 },
    ],
  },
  skills: [
    { id: 'ph2-skill-lenz', name: 'Phản Lực Lenz', requiredNodeId: 'ph2-gauss', hotkey: 1, mpCost: 16, cooldownSec: 4.2, damageMultiplier: 1.9, scalingStat: 'int', effectType: 'slash', description: 'Bắn xung điện từ ngược dấu xuyên giáp Boss.', colorHex: '#38BDF8' },
    { id: 'ph2-skill-interfer', name: 'Giao Thoa Hủy Diệt', requiredNodeId: 'ph2-interference', hotkey: 2, mpCost: 22, cooldownSec: 6.8, damageMultiplier: 2.25, scalingStat: 'int', effectType: 'field', description: 'Cộng hưởng sóng giao thoa cực đại xóa vùng nhiễu.', colorHex: '#00F0FF' },
    { id: 'ph2-skill-lorentz', name: 'Giãn Nở Thời Gian (Lorentz)', requiredNodeId: 'ph2-faraday', hotkey: 3, mpCost: 24, cooldownSec: 9.0, damageMultiplier: 2.1, scalingStat: 'int', effectType: 'shield', description: 'Bẻ cong nhịp thời gian, làm chậm đòn Boss và tạo lá chắn.', colorHex: '#10B981' },
    { id: 'ph2-skill-tunnel', name: 'Hầm Xuyên Lượng Tử', requiredNodeId: 'ph2-quantum', hotkey: 4, mpCost: 34, cooldownSec: 12.0, damageMultiplier: 3.35, scalingStat: 'int', effectType: 'chain', description: 'Xuyên thẳng rào thế năng gây sát thương chí mạng diện rộng.', colorHex: '#8B5CF6' },
  ],
};
