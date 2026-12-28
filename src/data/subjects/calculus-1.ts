import type { SubjectDefinition } from '../../types';

export const calculus1Subject: SubjectDefinition = {
  id: 'calculus-1',
  code: 'MT1003',
  name: 'Giải tích 1: Tư duy Vi Tích Phân',
  category: 'Di Sản HK1',
  description:
    'Đi từ bản chất của giới hạn, tốc độ biến thiên tức thời đến tích lũy diện tích và khai triển chuỗi — nền móng cho Vật lý, AI và Tối ưu hóa.',
  accentColor: '#00F0FF',
  iconName: 'Sigma',
  difficulty: 'Trung bình',
  semester: 'HK1',
  archived: true,
  antiBlunderChecklist: [
    'Đã kiểm tra dạng vô định (0/0, ∞/∞, 1^∞) trước khi thay trực tiếp giá trị giới hạn chưa?',
    'Với bài toán hàm hợp, đã nhân đủ đạo hàm lớp trong (Chain Rule) và kiểm tra dấu +/- chưa?',
    'Nếu là tích phân đổi biến hoặc Giải tích 2, đã đổi cận và nhân Jacobian (r, r² sin φ...) chưa?',
    'Đã phân biệt rõ điều kiện cần/đủ (chuỗi), quãng đường (|v|) vs độ dịch chuyển (v), và chia n! trong Taylor chưa?',
  ],
  nodes: [
    {
      id: 'calc-limits',
      title: 'Giới hạn & Vô cùng bé',
      tier: 1,
      prerequisites: [],
      position: { x: 80, y: 180 },
      whyItExists:
        'Đại số thông thường "chịu thua" khi chia cho 0 hoặc đi tới vô cực. Giới hạn ra đời để hỏi: khi ta tiến **cực kỳ sát** đến một điểm (mà không cần chạm hẳn vào nó), hành vi của hàm số đang hướng về đâu?',
      coreMarkdown: `### Định nghĩa cốt lõi (Epsilon–Delta)
Ta nói $\\lim_{x \\to a} f(x) = L$ nếu với mọi sai số mục tiêu $\\varepsilon > 0$ nhỏ tùy ý, luôn tồn tại bán kính $\\delta > 0$ sao cho:

$$0 < |x - a| < \\delta \\implies |f(x) - L| < \\varepsilon$$

### 3 Giới hạn "Kim chỉ nam" cần khắc cốt
- **Lượng giác cơ bản:** $\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1$
- **Hằng số Euler:** $\\lim_{n \\to \\infty} \\left(1 + \\frac{1}{n}\\right)^n = e \\approx 2.71828$
- **Cẩn trọng vô định:** Dạng $\\frac{0}{0}, \\frac{\\infty}{\\infty}, 1^\\infty$ **không có giá trị ngay**, phải biến đổi khử dạng vô định (phân tích nhân tử, nhân liên hợp, hoặc L'Hôpital).

> **Lưu ý bản chất:** $\\lim_{x \\to a} f(x)$ chỉ quan tâm vùng *lân cận* $a$, không nhất thiết $f(a)$ phải tồn tại!`,
      realWorldAnalogy:
        'Hãy tưởng tượng bạn chạy xe tới một bức tường kính. Giới hạn là vị trí *bạn đang lao về* dựa trên quỹ đạo trước khi chạm kính — ngay cả khi bức tường tại đúng tọa độ đó bị khoét một lỗ nhỏ.',
      keyFormulas: [
        '\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1',
        '\\lim_{n \\to \\infty} \\left(1 + \\frac{1}{n}\\right)^n = e',
        '\\lim_{x \\to a^-} f(x) = \\lim_{x \\to a^+} f(x) = L',
      ],
      estimatedMinutes: 25,
    },
    {
      id: 'calc-continuity',
      title: 'Tính liên tục & Định lý Giá trị Trung gian',
      tier: 2,
      prerequisites: ['calc-limits'],
      position: { x: 340, y: 80 },
      whyItExists:
        'Nếu đồ thị bị "đứt gãy" bất ngờ, ta không thể dự đoán được tương lai từ hiện tại và không thể dùng đạo hàm hay tìm nghiệm xấp xỉ.',
      coreMarkdown: `### Ba điều kiện liên tục tại $x = a$
1. $f(a)$ xác định.
2. $\\lim_{x \\to a} f(x)$ tồn tại hữu hạn.
3. $\\lim_{x \\to a} f(x) = f(a)$.

### Định lý Giá trị Trung gian (IVT)
Nếu $f$ liên tục trên $[a, b]$ và $f(a) \\cdot f(b) < 0$, chắc chắn tồn tại ít nhất một nghiệm $c \\in (a, b)$ sao cho:

$$f(c) = 0$$

Đây là nền tảng toán học của thuật toán **chia đôi (Bisection Method)** dùng để tìm nghiệm trong kỹ thuật và máy tính.`,
      realWorldAnalogy:
        'Khi bạn leo từ chân núi (cao độ 100m) lên đỉnh núi (cao độ 1000m) mà không có cổng dịch chuyển tức thời, kiểu gì bạn cũng phải đi qua mốc 500m ít nhất một lần.',
      keyFormulas: [
        '\\lim_{x \\to a} f(x) = f(a)',
        'f(a) \\cdot f(b) < 0 \\implies \\exists c \\in (a,b): f(c) = 0',
      ],
      estimatedMinutes: 20,
    },
    {
      id: 'calc-derivative',
      title: 'Đạo hàm & Tốc độ Biến thiên',
      tier: 2,
      prerequisites: ['calc-limits'],
      position: { x: 340, y: 280 },
      whyItExists:
        'Biết quãng đường trung bình cả chuyến đi không giúp bạn biết đồng hồ tốc độ đang chỉ bao nhiêu ngay lúc qua camera phạt nguội. Đạo hàm đo **độ nhạy tức thời** của đầu ra khi đầu vào nhích một chút.',
      coreMarkdown: `### Định nghĩa đạo hàm
Đạo hàm là giới hạn của hệ số góc dây cung khi khoảng cách $\\Delta x$ co lại về 0:

$$f'(x) = \\lim_{h \\to 0} \\frac{f(x + h) - f(x)}{h}$$

### Quy tắc Dây chuyền (Chain Rule) — Vũ khí tối thượng
Trong Machine Learning (Backpropagation), mọi hàm mất mát đều là hàm hợp $y = f(g(x))$:

$$\\frac{dy}{dx} = \\frac{dy}{du} \\cdot \\frac{du}{dx} = f'(g(x)) \\cdot g'(x)$$

- Ý nghĩa hình học: **hệ số góc tiếp tuyến** tại $x$.
- Ý nghĩa tối ưu: Nơi $f'(x) = 0$ hoặc không tồn tại là các **điểm tới hạn** (ứng viên cực trị).`,
      realWorldAnalogy:
        'Nếu hàm số là **vị trí** chiếc xe trên đường, thì đạo hàm bậc 1 là **kim tốc độ**, còn đạo hàm bậc 2 là cảm giác **dính ghế hoặc chúi đầu** khi đạp ga/phanh (gia tốc).',
      keyFormulas: [
        "f'(x) = \\lim_{h \\to 0} \\frac{f(x+h)-f(x)}{h}",
        "\\big(f(g(x))\\big)' = f'(g(x)) \\cdot g'(x)",
        "(uv)' = u'v + uv'",
      ],
      estimatedMinutes: 30,
      unlockedSkillId: 'calc-skill-slash',
    },
    {
      id: 'calc-integral',
      title: 'Tích phân & Tích lũy Vô hạn',
      tier: 3,
      prerequisites: ['calc-continuity', 'calc-derivative'],
      position: { x: 640, y: 180 },
      whyItExists:
        'Làm sao tính diện tích một hồ nước cong ngoằn ngoèo hay tổng quãng đường khi vận tốc thay đổi từng mili-giây? Tích phân **cắt nhỏ thành vô hạn mảnh hình chữ nhật siêu mảnh** rồi cộng dồn lại.',
      coreMarkdown: `### Tổng Riemann & Định lý Cơ bản Giải tích (FTC)
Tích phân xác định là giới hạn tổng diện tích có dấu:

$$\\int_{a}^{b} f(x)\\,dx = \\lim_{n \\to \\infty} \\sum_{i=1}^{n} f(x_i^*)\\,\\Delta x$$

Điều kỳ diệu nhất của Giải tích là phép **cộng dồn** (tích phân) và phép **chia nhỏ tức thời** (đạo hàm) lại là **hai phép toán ngược nhau**:

$$\\int_{a}^{b} f(x)\\,dx = F(b) - F(a), \\quad \\text{với } F'(x) = f(x)$$

### Kỹ thuật cốt lõi: Tích phân từng phần
$$\\int u\\,dv = uv - \\int v\\,du$$`,
      realWorldAnalogy:
        'Nếu đồng hồ xe báo tốc độ biến thiên liên tục, tích phân chính là bộ đếm công-tơ-mét âm thầm cộng dồn từng mẩu quãng đường siêu nhỏ $v(t)\\cdot dt$ để ra tổng số km đã đi.',
      keyFormulas: [
        '\\int_a^b f(x)\\,dx = F(b) - F(a)',
        '\\int u\\,dv = uv - \\int v\\,du',
        '\\frac{d}{dx} \\int_a^x f(t)\\,dt = f(x)',
      ],
      estimatedMinutes: 30,
      unlockedSkillId: 'calc-skill-grid',
    },
    {
      id: 'calc-series',
      title: 'Chuỗi số & Tiêu chuẩn Hội tụ',
      tier: 4,
      prerequisites: ['calc-integral'],
      position: { x: 920, y: 90 },
      whyItExists:
        'Cộng vô hạn số hạng dương có lúc ra vô cực, nhưng có lúc lại dừng ở một con số hữu hạn tuyệt đẹp. Kiểm tra hội tụ giúp đảm bảo mô phỏng kỹ thuật không bị "nổ số".',
      coreMarkdown: `### Phân biệt sống còn: Điều kiện cần vs. đủ
- Nếu $\\sum_{n=1}^{\\infty} a_n$ hội tụ thì **chắc chắn** $\\lim_{n \\to \\infty} a_n = 0$.
- **CẢNH BÁO BẪY:** Chiều ngược lại **SAI**! Chuỗi điều hòa $\\sum_{n=1}^{\\infty} \\frac{1}{n}$ có $\\frac{1}{n} \\to 0$ nhưng vẫn **phân kỳ** ra $+\\infty$.

### Tiêu chuẩn D'Alembert (Tỷ số)
Đặt $L = \\lim_{n \\to \\infty} \\left|\\frac{a_{n+1}}{a_n}\\right|$:
- $L < 1$: Hội tụ tuyệt đối.
- $L > 1$: Phân kỳ.
- $L = 1$: Chưa kết luận được (cần dùng tiêu chuẩn khác).`,
      realWorldAnalogy:
        'Mỗi bước đi bạn tiến thêm đúng bằng một nửa quãng đường còn lại ($1 + \\frac{1}{2} + \\frac{1}{4} + \\dots$): bạn bước vô hạn lần nhưng tổng vẫn không vượt quá 2 mét.',
      keyFormulas: [
        '\\sum_{n=0}^{\\infty} r^n = \\frac{1}{1-r} \\quad (|r| < 1)',
        '\\sum_{n=1}^{\\infty} \\frac{1}{n^p} \\text{ hội tụ} \\iff p > 1',
      ],
      estimatedMinutes: 25,
      unlockedSkillId: 'calc-skill-shield',
    },
    {
      id: 'calc-taylor',
      title: 'Khai triển Taylor & Xấp xỉ Hàm',
      tier: 4,
      prerequisites: ['calc-derivative', 'calc-series'],
      position: { x: 920, y: 270 },
      whyItExists:
        'Máy tính chỉ giỏi cộng, trừ, nhân, chia. Khai triển Taylor biến những hàm phức tạp như $\\sin x$, $e^x$, $\\ln(1+x)$ thành **đa thức** để tính xấp xỉ cực nhanh với sai số kiểm soát được.',
      coreMarkdown: `### Công thức Taylor tại $x = a$
Khớp giá trị hàm, độ dốc, độ cong và mọi đạo hàm bậc cao tại điểm neo $a$:

$$f(x) = \\sum_{n=0}^{\\infty} \\frac{f^{(n)}(a)}{n!}(x - a)^n$$

### Khai triển Maclaurin ($a = 0$) hay dùng nhất
- $e^x = 1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + \\cdots$
- $\\sin x = x - \\frac{x^3}{3!} + \\frac{x^5}{5!} - \\cdots$
- $\\cos x = 1 - \\frac{x^2}{2!} + \\frac{x^4}{4!} - \\cdots$

Khi $x$ rất nhỏ, $\\sin x \\approx x$ chính là cắt chuỗi Taylor ở bậc 1!`,
      realWorldAnalogy:
        'Bạn chỉ cần nhìn một bức ảnh tại một điểm: bậc 0 đoán độ cao, bậc 1 đoán hướng đi (tiếp tuyến), bậc 2 đoán độ uốn cong — càng thêm thông tin đạo hàm, bản sao đa thức càng khít với hàm gốc.',
      keyFormulas: [
        'f(x) = \\sum_{n=0}^{\\infty} \\frac{f^{(n)}(a)}{n!}(x-a)^n',
        'e^x = \\sum_{n=0}^{\\infty} \\frac{x^n}{n!}',
      ],
      estimatedMinutes: 30,
      unlockedSkillId: 'calc-skill-meteor',
    },
  ],
  questions: [
    {
      id: 'calc-q1',
      nodeId: 'calc-limits',
      bloomLevel: 1,
      type: 'mcq',
      promptMarkdown: 'Giá trị của giới hạn kinh điển $\\lim_{x \\to 0} \\frac{\\sin(3x)}{x}$ bằng bao nhiêu?',
      options: ['0', '1', '3', 'Không tồn tại'],
      correctAnswer: '3',
      explanationMarkdown:
        'Nhân và chia mẫu cho $3$: $\\lim_{x \\to 0} 3 \\cdot \\frac{\\sin(3x)}{3x} = 3 \\cdot 1 = 3$.',
      commonBlunderHint: 'Nhiều bạn vội chọn 1 vì thấy dạng sin/x mà quên hệ số 3 bên trong hàm sin.',
      expectedSeconds: 30,
    },
    {
      id: 'calc-q2',
      nodeId: 'calc-continuity',
      bloomLevel: 2,
      type: 'mcq',
      promptMarkdown:
        'Cho hàm $f(x)$ liên tục trên $[0, 2]$ với $f(0) = -3$ và $f(2) = 5$. Kết luận nào chắc chắn đúng?',
      options: [
        'Hàm có đúng 1 nghiệm trong $(0, 2)$',
        'Hàm có ít nhất 1 nghiệm trong $(0, 2)$',
        'Hàm đồng biến trên $[0, 2]$',
        'Đạo hàm $f\'(1) = 4$',
      ],
      correctAnswer: 'Hàm có ít nhất 1 nghiệm trong $(0, 2)$',
      explanationMarkdown:
        'Theo Định lý Giá trị Trung gian (IVT), do $f(0) \\cdot f(2) = -15 < 0$ và $f$ liên tục nên tồn tại **ít nhất** một $c \\in (0, 2)$ sao cho $f(c) = 0$. Hàm có thể dao động lên xuống cắt trục hoành nhiều lần.',
      commonBlunderHint: 'Đừng đánh đồng "ít nhất 1 nghiệm" với "duy nhất 1 nghiệm" (cần thêm tính đơn điệu mới suy ra duy nhất).',
      expectedSeconds: 40,
    },
    {
      id: 'calc-q3',
      nodeId: 'calc-derivative',
      bloomLevel: 3,
      type: 'fill_blank',
      promptMarkdown: 'Tính đạo hàm của hàm hợp $y = e^{2x^2 + 1}$ tại $x = 0$ (nhập một con số):',
      correctAnswer: '0',
      explanationMarkdown:
        "Áp dụng quy tắc dây chuyền: $y' = 4x \\cdot e^{2x^2+1}$. Thay $x = 0 \\implies y'(0) = 0$.",
      commonBlunderHint: 'Quên nhân đạo hàm phần mũ $(2x^2+1)\' = 4x$ sẽ dẫn đến đáp án sai là $e$.',
      expectedSeconds: 45,
    },
    {
      id: 'calc-q4',
      nodeId: 'calc-series',
      bloomLevel: 4,
      type: 'find_bug',
      promptMarkdown:
        'Một học sinh lập luận: *"Vì $\\lim_{n \\to \\infty} \\frac{1}{n} = 0$ nên chuỗi $\\sum_{n=1}^{\\infty} \\frac{1}{n}$ hội tụ."* Lỗi tư duy nằm ở đâu?',
      options: [
        'Giới hạn của 1/n không bằng 0',
        'Nhầm điều kiện cần thành điều kiện đủ',
        'Phải dùng quy tắc L\'Hôpital trước',
        'Chuỗi điều hòa luôn hội tụ về ln(2)',
      ],
      correctAnswer: 'Nhầm điều kiện cần thành điều kiện đủ',
      explanationMarkdown:
        'Điều kiện $\\lim a_n = 0$ chỉ là **điều kiện cần** để chuỗi hội tụ, không phải điều kiện đủ. Với $p$-chuỗi $\\sum 1/n^p$, chỉ hội tụ khi $p > 1$.',
      commonBlunderHint: 'Luôn kiểm tra chiều mũi tên suy luận logic ($A \\Rightarrow B$ khác $B \\Rightarrow A$).',
      expectedSeconds: 50,
    },
    {
      id: 'calc-q5',
      nodeId: 'calc-integral',
      bloomLevel: 5,
      type: 'scenario',
      promptMarkdown:
        'Một tên lửa có vận tốc $v(t) = 3t^2 - 6t$ (m/s) trong khoảng $t \\in [0, 3]$. Nếu đề hỏi **tổng quãng đường đã đi** (không phải độ dịch chuyển), cách tính nào là đúng?',
      options: [
        '$\\int_0^3 (3t^2 - 6t)\\,dt = 0$ m',
        '$\\int_0^3 |3t^2 - 6t|\\,dt = 8$ m',
        '$v(3) - v(0) = 9$ m',
        '$\\frac{v(0)+v(3)}{2} \\cdot 3 = 13.5$ m',
      ],
      correctAnswer: '$\\int_0^3 |3t^2 - 6t|\\,dt = 8$ m',
      explanationMarkdown:
        'Trên $[0, 2]$, $v(t) \\le 0$ (tên lửa đi ngược chiều dương, quãng đường $|-4| = 4$ m). Trên $[2, 3]$, $v(t) \\ge 0$ (đi tiến $+4$ m). Vậy tổng quãng đường là $4 + 4 = 8$ m, còn độ dịch chuyển mới bằng $0$ m.',
      commonBlunderHint: 'Phân biệt cực kỹ **quãng đường** (tích phân $|v(t)|$) và **độ dịch chuyển** (tích phân $v(t)$).',
      expectedSeconds: 70,
    },
    {
      id: 'calc-q6',
      nodeId: 'calc-taylor',
      bloomLevel: 6,
      type: 'short_essay',
      promptMarkdown:
        'Hãy thiết kế đa thức Taylor bậc 2 tại $a = 0$ để xấp xỉ $\\sqrt{1+x}$ và giải thích ngắn gọn tại sao trong Vật lý hẹp/cổ điển người ta thường thay $\\sqrt{1+x} \\approx 1 + \\frac{x}{2}$.',
      correctAnswer: '1 + x/2 - x^2/8',
      explanationMarkdown:
        'Với $f(x) = (1+x)^{1/2}$: $f(0) = 1$, $f\'(0) = \\frac{1}{2}$, $f\'\'(0) = -\\frac{1}{4}$. Do đó $P_2(x) = 1 + \\frac{1}{2}x - \\frac{1}{8}x^2$. Khi $|x| \\ll 1$, số hạng $x^2$ nhỏ hơn bậc nhất rất nhiều nên có thể bỏ qua để tuyến tính hóa phương trình.',
      commonBlunderHint: 'Đừng quên chia cho $n! = 2!$ ở số hạng bậc 2 (rất hay ghi nhầm $-x^2/4$ thay vì $-x^2/8$).',
      expectedSeconds: 120,
    },
  ],
  boss: {
    id: 'boss-calculus-guardian',
    name: 'Hộ Vệ Vi Tích Phân',
    title: 'Kẻ Canh Giữ Ranh Giới Vô Cực',
    archetype: 'calculus_guardian',
    maxHp: 2800,
    atk: 135,
    def: 50,
    accentColor: '#00F0FF',
    phaseTwoThreshold: 0.4,
    lore: 'Được sinh ra từ những phương trình vô định $\\frac{0}{0}$ bị bỏ quên. Nó bóp méo không gian xung quanh bằng sóng tiệm cận và cơn mưa đạo hàm bậc cao.',
    attacks: [
      {
        id: 'calc-atk-asymptote',
        name: 'Tia Tiệm Cận',
        telegraphShape: 'line',
        damageMultiplier: 1.25,
        cooldownSec: 5.5,
        windupSec: 1.3,
        phase: 'both',
        description: 'Quét tia laser xuyên ngang sàn đấu theo đường tiệm cận.',
      },
      {
        id: 'calc-atk-riemann-slam',
        name: 'Chấn Động Riemann',
        telegraphShape: 'ring',
        damageMultiplier: 1.4,
        cooldownSec: 7.5,
        windupSec: 1.6,
        phase: 1,
        description: 'Phóng vòng sóng xung kích lan rộng — nhấn Space đúng nhịp để i-frame.',
      },
      {
        id: 'calc-atk-taylor-storm',
        name: 'Bão Khai Triển Vô Hạn',
        telegraphShape: 'meteor_rain',
        damageMultiplier: 1.7,
        cooldownSec: 6.5,
        windupSec: 1.4,
        phase: 2,
        description: 'Phase 2 Cuồng Nộ: triệu hồi mưa đa thức rơi khắp đấu trường.',
      },
    ],
    lootTable: [
      {
        id: 'loot-euler-blade',
        name: 'Lưỡi Kiếm Hằng Số e',
        rarity: 'epic',
        type: 'weapon',
        description: 'Vũ khí năng lượng Cyan cộng hưởng với chỉ số INT.',
        dropChance: 0.45,
      },
      {
        id: 'loot-limit-crest',
        name: 'Ấn Ký Vô Cực',
        rarity: 'legendary',
        type: 'relic',
        description: 'Chứng nhận đã chinh phục tầng Hầm Ngục Giải tích 1.',
        dropChance: 0.2,
      },
    ],
  },
  skills: [
    {
      id: 'calc-skill-slash',
      name: 'Nhát Chém Đạo Hàm',
      requiredNodeId: 'calc-derivative',
      hotkey: 1,
      mpCost: 15,
      cooldownSec: 4,
      damageMultiplier: 1.85,
      scalingStat: 'int',
      effectType: 'slash',
      description: 'Cắt phăng giáp Boss bằng độ dốc tiếp tuyến sắc lẹm.',
      colorHex: '#00F0FF',
    },
    {
      id: 'calc-skill-grid',
      name: 'Lưới Tích Phân',
      requiredNodeId: 'calc-integral',
      hotkey: 2,
      mpCost: 24,
      cooldownSec: 7,
      damageMultiplier: 2.2,
      scalingStat: 'str',
      effectType: 'field',
      description: 'Giam mục tiêu trong vùng cộng dồn Riemann gây sát thương liên tục.',
      colorHex: '#38BDF8',
    },
    {
      id: 'calc-skill-shield',
      name: 'Khiên Hội Tụ',
      requiredNodeId: 'calc-series',
      hotkey: 3,
      mpCost: 20,
      cooldownSec: 10,
      damageMultiplier: 1.0,
      scalingStat: 'wis',
      effectType: 'shield',
      description: 'Triệu hồi lá chắn toán học hấp thụ sát thương và hồi nhẹ MP.',
      colorHex: '#10B981',
    },
    {
      id: 'calc-skill-meteor',
      name: 'Thiên Thạch Taylor',
      requiredNodeId: 'calc-taylor',
      hotkey: 4,
      mpCost: 38,
      cooldownSec: 14,
      damageMultiplier: 3.4,
      scalingStat: 'int',
      effectType: 'meteor',
      description: 'Giáng đa thức bậc cao xuống đầu Boss gây nổ chí mạng diện rộng.',
      colorHex: '#F59E0B',
    },
  ],
};
