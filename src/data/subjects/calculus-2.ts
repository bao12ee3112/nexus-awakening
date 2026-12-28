import type { SubjectDefinition } from '../../types';

export const calculus2Subject: SubjectDefinition = {
  id: 'calculus-2',
  code: 'MT1005',
  name: 'Giải tích 2: Đa Biến & Giải Tích Vector',
  category: 'Toán học Cơ sở (HK2)',
  description:
    'Chinh phục đạo hàm riêng, cực trị Lagrange, tích phân bội 2–3 kèm Jacobian và bộ ba định lý Green – Stokes – Gauss của Giải tích Vector HK2.',
  accentColor: '#00F0FF',
  iconName: 'Sigma',
  difficulty: 'Nâng cao',
  semester: 'HK2',
  archived: false,
  antiBlunderChecklist: [
    'Đã nhân đủ định thức Jacobian khi đổi biến (tọa độ cực: r, trụ: r, cầu: r² sin φ) chưa?',
    'Đã vẽ miền lấy tích phân, đổi đúng cận mới và kiểm tra thứ tự lấy tích phân chưa?',
    'Đã kiểm tra chiều đường cong kín (Green) và dấu vector pháp tuyến hướng ra ngoài (Gauss/Stokes) chưa?',
    'Đã kiểm tra đủ điểm biên khi tìm GTLN/GTNN và dấu của AC - B² với đạo hàm riêng cấp 2 chưa?',
  ],
  nodes: [
    {
      id: 'c2-partial',
      title: 'Hàm nhiều biến & Đạo hàm riêng',
      tier: 1,
      prerequisites: [],
      position: { x: 80, y: 180 },
      whyItExists:
        'Thực tế không có đại lượng nào chỉ phụ thuộc 1 biến $x$ duy nhất. Đạo hàm riêng đo tốc độ thay đổi khi **đóng băng mọi biến khác** và chỉ cho 1 biến nhích nhẹ.',
      coreMarkdown: `### Vector Gradient $\\nabla f$
$$\\nabla f(x, y) = \\left( \\frac{\\partial f}{\\partial x},\\; \\frac{\\partial f}{\\partial y} \\right)$$

- Gradient luôn chỉ theo hướng hàm số **tăng dốc nhất**.
- Đạo hàm theo hướng đơn vị $\\vec{u}$: $D_{\\vec{u}} f = \\nabla f \\cdot \\vec{u}$ (đừng quên chuẩn hóa $|\\vec{u}| = 1$!).`,
      realWorldAnalogy:
        'Đứng trên sườn núi 3D: đi hướng Đông là $\\frac{\\partial f}{\\partial x}$, đi hướng Bắc là $\\frac{\\partial f}{\\partial y}$, còn **Gradient** là mũi tên chỉ hướng leo thẳng lên đỉnh nhanh nhất.',
      keyFormulas: [
        '\\nabla f = \\left(f_x, f_y, f_z\\right)',
        'D_{\\vec{u}}f = \\nabla f \\cdot \\vec{u} \\quad (|\\vec{u}| = 1)',
      ],
      videoKeywords: ['partial derivatives gradient multivariable calculus', 'đạo hàm riêng gradient giải tích 2'],
      estimatedMinutes: 25,
    },
    {
      id: 'c2-extrema',
      title: 'Cực trị Tự do & Nhân tử Lagrange',
      tier: 2,
      prerequisites: ['c2-partial'],
      position: { x: 350, y: 90 },
      whyItExists:
        'Tối ưu chi phí sản xuất hay khoảng cách gần nhất đều cần tìm cực trị dưới một **ràng buộc** $g(x, y) = c$.',
      coreMarkdown: `### Điều kiện cực trị tự do tại điểm dừng ($f_x = f_y = 0$)
Đặt $A = f_{xx},\\; B = f_{xy},\\; C = f_{yy}$ và $\\Delta = AC - B^2$:
- $\\Delta > 0, A > 0$: **Cực tiểu**
- $\\Delta > 0, A < 0$: **Cực đại**
- $\\Delta < 0$: **Điểm yên ngựa**

### Nhân tử Lagrange (cực trị có điều kiện $g(x,y) = 0$)
$$\\nabla f(x, y) = \\lambda \\nabla g(x, y)$$`,
      realWorldAnalogy:
        'Tìm điểm cao nhất khi bắt buộc phải đi trên một con đường mòn quanh núi: tại đỉnh cao nhất trên đường mòn, vector dốc nhất của núi phải vuông góc với con đường.',
      keyFormulas: ['\\Delta = f_{xx}f_{yy} - f_{xy}^2', '\\nabla f = \\lambda \\nabla g'],
      videoKeywords: ['Lagrange multipliers intuition 3Blue1Brown', 'nhân tử Lagrange giải tích 2'],
      estimatedMinutes: 30,
      unlockedSkillId: 'c2-skill-grad',
    },
    {
      id: 'c2-jacobian',
      title: 'Tích phân Bội 2–3 & Jacobian',
      tier: 2,
      prerequisites: ['c2-partial'],
      position: { x: 350, y: 280 },
      whyItExists:
        'Miền tròn, trụ, cầu viết bằng $(x, y, z)$ rất rối. Đổi biến tọa độ cực/trụ/cầu giúp miền lấy tích phân thành **hình hộp chữ nhật đơn giản** — nhưng bắt buộc nhân **Jacobian** để bù phần diện tích/thể tích bị co giãn.',
      coreMarkdown: `### Hệ số Jacobian bắt buộc nhớ thuộc lòng
- **Tọa độ cực (2D):** $dx\\,dy = \\mathbf{r}\\,dr\\,d\\varphi$
- **Tọa độ trụ (3D):** $dx\\,dy\\,dz = \\mathbf{r}\\,dr\\,d\\varphi\\,dz$
- **Tọa độ cầu (3D):** $dx\\,dy\\,dz = \\mathbf{r^2 \\sin\\theta}\\,dr\\,d\\theta\\,d\\varphi$

$$\\iint_D f(x,y)\\,dx\\,dy = \\iint_{D'} f(u,v)\\,|J|\\,du\\,dv$$`,
      realWorldAnalogy:
        'Cắt một chiếc bánh pizza: càng ra xa tâm, miếng bánh góc $d\\varphi$ càng rộng hơn đúng tỷ lệ bán kính $r$ — đó chính là lý do chữ $r$ xuất hiện!',
      keyFormulas: [
        'dx\\,dy = r\\,dr\\,d\\varphi',
        'dx\\,dy\\,dz = r^2\\sin\\theta\\,dr\\,d\\theta\\,d\\varphi',
      ],
      videoKeywords: ['Jacobian polar spherical coordinates intuition', 'đổi biến Jacobian giải tích 2'],
      estimatedMinutes: 35,
      unlockedSkillId: 'c2-skill-jacobian',
    },
    {
      id: 'c2-green',
      title: 'Tích phân Đường & Định lý Green',
      tier: 3,
      prerequisites: ['c2-jacobian'],
      position: { x: 650, y: 180 },
      whyItExists:
        'Biến một tích phân đường loằng ngoằng quanh biên kín $C$ thành một tích phân kép cực gọn trên miền $D$ bên trong!',
      coreMarkdown: `### Định lý Green (biên $C$ định hướng **dương — ngược chiều kim đồng hồ**)
$$\\oint_C (P\\,dx + Q\\,dy) = \\iint_D \\left( \\frac{\\partial Q}{\\partial x} - \\frac{\\partial P}{\\partial y} \\right) dx\\,dy$$

> **Bẫy sai ngu:** Nếu đề cho biên quay *cùng chiều kim đồng hồ*, nhớ thêm dấu **trừ (-)** trước tích phân kép!`,
      realWorldAnalogy:
        'Đo độ xoáy tổng thể của dòng nước quanh mép hồ bằng cách cộng hết các xoáy nước nhỏ li ti bên trong mặt hồ.',
      keyFormulas: [
        '\\oint_C P\\,dx + Q\\,dy = \\iint_D (Q_x - P_y)\\,dA',
      ],
      videoKeywords: ['Green theorem intuition curl', 'định lý Green giải tích 2'],
      estimatedMinutes: 30,
      unlockedSkillId: 'c2-skill-green',
    },
    {
      id: 'c2-gauss-stokes',
      title: 'Tích phân Mặt & Định lý Gauss–Stokes',
      tier: 4,
      prerequisites: ['c2-extrema', 'c2-green'],
      position: { x: 940, y: 180 },
      whyItExists:
        'Đỉnh cao hợp nhất của Giải tích 2: kết nối thông lượng xuyên mặt kín với tích phân thể tích (**Gauss**) và hoàn lưu trên biên với thông lượng xoáy (**Stokes**).',
      coreMarkdown: `### Định lý Gauss (Divergence Theorem)
Với mặt kín $S$ có pháp tuyến hướng **ra ngoài**:
$$\\oiint_S \\vec{F} \\cdot d\\vec{S} = \\iiint_V (\\nabla \\cdot \\vec{F})\\,dV$$

### Định lý Stokes
$$\\oint_C \\vec{F} \\cdot d\\vec{r} = \\iint_S (\\nabla \\times \\vec{F}) \\cdot d\\vec{S}$$`,
      realWorldAnalogy:
        'Tổng lưu lượng nước thoát ra khỏi một bể kín bằng tổng công suất của mọi vòi bơm (divergence > 0) trừ đi mọi lỗ thoát nước (divergence < 0) bên trong bể.',
      keyFormulas: [
        '\\oiint_S \\vec{F}\\cdot d\\vec{S} = \\iiint_V \\operatorname{div}\\vec{F}\\,dV',
        '\\oint_C \\vec{F}\\cdot d\\vec{r} = \\iint_S \\operatorname{curl}\\vec{F}\\cdot d\\vec{S}',
      ],
      videoKeywords: ['divergence theorem Stokes theorem visual', 'định lý Gauss Stokes giải tích 2'],
      estimatedMinutes: 35,
      unlockedSkillId: 'c2-skill-stokes',
    },
  ],
  questions: [
    {
      id: 'c2-q1',
      nodeId: 'c2-partial',
      bloomLevel: 1,
      type: 'mcq',
      promptMarkdown: 'Vector Gradient $\\nabla f(x, y)$ luôn chỉ về hướng nào trên mặt cong $z = f(x, y)$?',
      options: ['Hướng hàm tăng nhanh nhất', 'Hướng hàm giảm nhanh nhất', 'Hướng tiếp tuyến đường mức', 'Vuông góc với mặt phẳng Oxy'],
      correctAnswer: 'Hướng hàm tăng nhanh nhất',
      explanationMarkdown: 'Vì $D_{\\vec{u}}f = |\\nabla f|\\cos\\alpha$ đạt giá trị lớn nhất khi $\\cos\\alpha = 1$, tức $\\vec{u}$ cùng hướng $\\nabla f$.',
      commonBlunderHint: 'Đừng nhầm với $-\\nabla f$ (hướng giảm nhanh nhất dùng trong Gradient Descent).',
      expectedSeconds: 25,
    },
    {
      id: 'c2-q2',
      nodeId: 'c2-jacobian',
      bloomLevel: 2,
      type: 'mcq',
      promptMarkdown: 'Khi đổi sang **tọa độ cầu** $(r, \\theta, \\varphi)$ với $\\theta$ là góc hợp bởi tia và trục $+Oz$, nhân tử Jacobian $|J|$ bằng bao nhiêu?',
      options: ['$r$', '$r^2$', '$r^2 \\sin\\theta$', '$r \\cos\\theta$'],
      correctAnswer: '$r^2 \\sin\\theta$',
      explanationMarkdown: 'Thể tích vi phân trong tọa độ cầu: $dV = r^2 \\sin\\theta\\,dr\\,d\\theta\\,d\\varphi$.',
      commonBlunderHint: 'Rất hay nhầm tọa độ cầu ($r^2\\sin\\theta$) với tọa độ trụ ($r$).',
      expectedSeconds: 30,
    },
    {
      id: 'c2-q3',
      nodeId: 'c2-jacobian',
      bloomLevel: 3,
      type: 'fill_blank',
      promptMarkdown: 'Tính tích phân kép $\\iint_{x^2+y^2 \\le 4} 1\\,dx\\,dy$ chia cho $\\pi$ (nhập một con số):',
      correctAnswer: '4',
      explanationMarkdown: 'Đổi sang tọa độ cực: $\\int_0^{2\\pi} d\\varphi \\int_0^2 r\\,dr = 2\\pi \\cdot 2 = 4\\pi$. Chia cho $\\pi$ bằng $4$.',
      commonBlunderHint: 'Quên nhân Jacobian $r$ sẽ ra $2$ thay vì $4$!',
      expectedSeconds: 35,
    },
    {
      id: 'c2-q4',
      nodeId: 'c2-green',
      bloomLevel: 4,
      type: 'find_bug',
      promptMarkdown: 'Một bạn áp dụng định lý Green cho đường tròn kín đi **cùng chiều kim đồng hồ** nhưng lại ghi $\\oint_C P\\,dx + Q\\,dy = +\\iint_D (Q_x - P_y)\\,dA$. Sai sót nằm ở đâu?',
      options: [
        'Thiếu dấu trừ (-) vì biên đang định hướng âm',
        'Phải viết $(P_x - Q_y)$ thay vì $(Q_x - P_y)$',
        'Phải nhân thêm Jacobian $r^2$',
        'Định lý Green không áp dụng cho đường tròn',
      ],
      correctAnswer: 'Thiếu dấu trừ (-) vì biên đang định hướng âm',
      explanationMarkdown: 'Chiều dương chuẩn của biên miền đơn liên là **ngược chiều kim đồng hồ**; cùng chiều thì phải đổi dấu (-).',
      commonBlunderHint: 'Luôn vẽ mũi tên hướng đi trên biên $C$ trước khi dùng Green.',
      expectedSeconds: 40,
    },
    {
      id: 'c2-q5',
      nodeId: 'c2-extrema',
      bloomLevel: 5,
      type: 'scenario',
      promptMarkdown: 'Tại điểm dừng $(x_0, y_0)$ có $f_{xx} = 4, f_{yy} = 1, f_{xy} = 3$. Kết luận nào chính xác?',
      options: ['Cực tiểu địa phương', 'Cực đại địa phương', 'Điểm yên ngựa (không có cực trị)', 'Chưa đủ điều kiện kết luận'],
      correctAnswer: 'Điểm yên ngựa (không có cực trị)',
      explanationMarkdown: '$\\Delta = f_{xx}f_{yy} - f_{xy}^2 = 4 \\cdot 1 - 3^2 = -5 < 0$, nên đây là điểm yên ngựa.',
      commonBlunderHint: 'Đừng chỉ nhìn $f_{xx} > 0$ mà kết luận ngay cực tiểu khi chưa tính $\\Delta = AC - B^2$!',
      expectedSeconds: 40,
    },
    {
      id: 'c2-q6',
      nodeId: 'c2-gauss-stokes',
      bloomLevel: 6,
      type: 'short_essay',
      promptMarkdown: 'Dùng **Định lý Gauss**, giải thích cách tính nhanh thông lượng của trường $\\vec{F} = (x, y, z)$ đi ra khỏi mặt cầu bán kính $R$ mà không cần tham số hóa mặt cầu.',
      correctAnswer: 'div F = 3 nhan the tich cau 4/3 pi R^3 = 4 pi R^3',
      explanationMarkdown: 'Ta có $\\nabla \\cdot \\vec{F} = 1 + 1 + 1 = 3$. Theo Gauss, $\\oiint_S \\vec{F}\\cdot d\\vec{S} = \\iiint_V 3\\,dV = 3 \\cdot \\frac{4}{3}\\pi R^3 = 4\\pi R^3$.',
      commonBlunderHint: 'Nhớ kiểm tra mặt $S$ đã thực sự **kín** và pháp tuyến hướng **ra ngoài** chưa.',
      expectedSeconds: 85,
    },
  ],
  boss: {
    id: 'boss-jacobian-titan',
    name: 'JACOBIAN TITAN',
    title: 'Hộ Vệ Đa Chiều',
    archetype: 'jacobian_titan',
    maxHp: 5000,
    atk: 145,
    def: 55,
    accentColor: '#10B981',
    phaseTwoThreshold: 0.4,
    lore: 'Khối paraboloid, torus và lưới tọa độ vàng lục. Phase 2 kích hoạt Xoáy Stokes cuốn toàn bộ đấu trường kèm mưa mảnh chuỗi phân kỳ!',
    attacks: [
      { id: 'c2-atk-polar', name: 'Tia Tọa Độ Cực', telegraphShape: 'line', damageMultiplier: 1.25, cooldownSec: 4.8, windupSec: 1.2, phase: 1, description: 'Quét tia laser quay quanh gốc tọa độ cực.' },
      { id: 'c2-atk-saddle', name: 'Điểm Yên Ngựa', telegraphShape: 'circle', damageMultiplier: 1.3, cooldownSec: 6.0, windupSec: 1.25, phase: 1, description: 'Vùng kéo/đẩy làm lệch quỹ đạo di chuyển của Anh Hùng.' },
      { id: 'c2-atk-stokes', name: 'Xoáy Stokes & Chuỗi Phân Kỳ', telegraphShape: 'meteor_rain', damageMultiplier: 1.7, cooldownSec: 6.2, windupSec: 1.3, phase: 2, description: 'Phase 2: trường vector xoáy quanh sân kèm mưa mảnh phân kỳ.' },
    ],
    lootTable: [
      { id: 'loot-jacobian-prism', name: 'Lăng Kính Jacobian', rarity: 'legendary', type: 'weapon', description: 'Tăng sát thương chí mạng theo INT & DEX.', dropChance: 0.3 },
    ],
  },
  skills: [
    { id: 'c2-skill-grad', name: 'Nhát Chém Gradient', requiredNodeId: 'c2-partial', hotkey: 1, mpCost: 16, cooldownSec: 4.0, damageMultiplier: 1.95, scalingStat: 'int', effectType: 'slash', description: 'Chém theo hướng vector tăng dốc nhất.', colorHex: '#10B981' },
    { id: 'c2-skill-lagrange', name: 'Xiềng Xích Lagrange', requiredNodeId: 'c2-extrema', hotkey: 2, mpCost: 22, cooldownSec: 6.8, damageMultiplier: 2.2, scalingStat: 'int', effectType: 'field', description: 'Khóa Boss bằng điều kiện ràng buộc cực trị.', colorHex: '#00F0FF' },
    { id: 'c2-skill-jacobian', name: 'Khuếch Đại Jacobian', requiredNodeId: 'c2-jacobian', hotkey: 3, mpCost: 26, cooldownSec: 8.5, damageMultiplier: 2.65, scalingStat: 'int', effectType: 'pulse', description: 'Nhân bội sát thương vùng theo hệ số r² sin θ.', colorHex: '#F59E0B' },
    { id: 'c2-skill-taylor', name: 'Bão Hội Tụ Taylor', requiredNodeId: 'c2-gauss-stokes', hotkey: 4, mpCost: 36, cooldownSec: 12.5, damageMultiplier: 3.45, scalingStat: 'int', effectType: 'meteor', description: 'Giáng cơn bão đa thức hội tụ nghiền nát Boss.', colorHex: '#34D399' },
  ],
};
