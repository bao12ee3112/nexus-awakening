import type { SubjectDefinition } from '../../types';

export const engineeringDrawingSubject: SubjectDefinition = {
  id: 'engineering-drawing',
  code: 'ME1007',
  name: 'Vẽ Kỹ Thuật: Hình Chiếu & Mặt Cắt 3D',
  category: 'Kỹ thuật Cơ khí (HK2)',
  description:
    'Rèn tư duy không gian 3D sang bản vẽ 2D theo TCVN/ISO-E: phép chiếu vuông góc góc thứ nhất, nét đứt khuất, mặt cắt và Phòng Soi Hình Chiếu 3D tương tác.',
  accentColor: '#F59E0B',
  iconName: 'Compass',
  difficulty: 'Trung bình',
  semester: 'HK2',
  archived: false,
  hasOrthographic3DLab: true,
  antiBlunderChecklist: [
    'Đã xác định đúng phương pháp chiếu góc thứ nhất (TCVN/ISO-E: Đứng trên Bằng, Cạnh bên phải Đứng khi nhìn từ trái)?',
    'Đã kiểm tra đủ nét đứt (nét khuất) của các lỗ xuyên, rãnh chữ U và bậc khuất bên trong chưa?',
    'Hình cắt đã gạch mặt cắt 45° đúng phần vật liệu bị cắt và KHÔNG gạch vào vùng lỗ rỗng chưa?',
    'Các đường gióng thẳng hàng và kích thước giữa hình Đứng – Bằng – Cạnh đã khớp tỷ lệ chưa?',
  ],
  nodes: [
    {
      id: 'ed-standards',
      title: 'Tiêu chuẩn Nét vẽ & Tỷ lệ Bản vẽ',
      tier: 1,
      prerequisites: [],
      position: { x: 80, y: 190 },
      whyItExists:
        'Bản vẽ kỹ thuật là "ngôn ngữ chung" giữa kỹ sư thiết kế và thợ gia công. Nếu mỗi người dùng một kiểu nét khác nhau, xưởng sẽ phay nhầm rãnh thành gờ và làm hỏng cả lô chi tiết.',
      coreMarkdown: `### 4 loại nét cốt lõi theo TCVN 8-20:2002
- **Nét liền đậm ($s$):** Đường bao thấy, cạnh thấy của vật thể.
- **Nét liền mảnh ($s/3 \\sim s/2$):** Đường kích thước, đường gióng, đường gạch mặt cắt 45°.
- **Nét đứt mảnh:** Đường bao khuất, cạnh khuất (lỗ xuyên, rãnh nằm phía sau mặt quan sát).
- **Nét gạch chấm mảnh:** Đường tâm, trục đối xứng của trụ, lỗ tròn.

> **Mẹo kiểm tra nhanh:** Mọi lỗ tròn đều cần đường tâm chữ thập ở hình chiếu nhìn thẳng vào miệng lỗ và một trục tâm chạy xuyên suốt ở hình chiếu bên cạnh.`,
      realWorldAnalogy:
        'Các loại nét giống hệ thống ký hiệu bản đồ giao thông: đường liền đậm là mặt đường nhìn thấy, nét đứt là đường hầm chạy ngầm bên dưới đất.',
      keyFormulas: [
        's_{\\text{mảnh}} \\approx \\frac{1}{3} s_{\\text{đậm}}',
        '\\text{Tỷ lệ} = \\frac{L_{\\text{bản vẽ}}}{L_{\\text{thực tế}}}',
      ],
      videoKeywords: ['TCVN line types engineering drawing', 'nét đứt nét tâm vẽ kỹ thuật'],
      estimatedMinutes: 15,
    },
    {
      id: 'ed-ortho-first-angle',
      title: 'Chiếu Vuông Góc Góc Thứ Nhất (ISO-E)',
      tier: 2,
      prerequisites: ['ed-standards'],
      position: { x: 350, y: 90 },
      whyItExists:
        'Thế giới thật là 3D nhưng giấy in/màn hình là 2D. Phép chiếu góc thứ nhất giữ **nguyên kích thước thật** trên 3 mặt vuông góc nhau để kỹ sư đo đạc chính xác từng milimét.',
      coreMarkdown: `### Quy tắc đặt 3 hình chiếu cơ bản (Góc thứ nhất)
Đặt vật thể nằm **giữa mắt người nhìn và mặt phẳng chiếu**:
1. **Hình chiếu Đứng (Front):** Nhìn từ trước tới — giữ chiều dài $L$ và chiều cao $H$.
2. **Hình chiếu Bằng (Top):** Nhìn từ trên xuống — đặt **phía dưới** hình Đứng, gióng thẳng chiều dài $L$.
3. **Hình chiếu Cạnh (Left Side):** Nhìn từ **bên trái** sang — đặt **bên phải** hình Đứng, gióng thẳng chiều cao $H$.

$$\\begin{aligned}
L_{\\text{Đứng}} &= L_{\\text{Bằng}} \\\\
H_{\\text{Đứng}} &= H_{\\text{Cạnh}} \\\\
W_{\\text{Bằng}} &= W_{\\text{Cạnh}}
\\end{aligned}$$

Hãy mở **Phòng Soi Hình Chiếu 3D** bên dưới và chuyển nhanh giữa **Isometric → Đứng → Bằng → Cạnh** để mắt quen ngay quy luật gióng!`,
      realWorldAnalogy:
        'Hãy đặt một chiếc hộp thủy tinh quanh vật thể và rọi đèn pin song song từ 3 phía: bóng in lên tấm nền phía sau chính là hình chiếu Đứng, bóng dưới đáy là Bằng, bóng bên phải là Cạnh.',
      keyFormulas: [
        'L_{\\text{Đứng}} = L_{\\text{Bằng}}, \\quad H_{\\text{Đứng}} = H_{\\text{Cạnh}}',
      ],
      videoKeywords: ['first angle projection 3 views animation', 'hình chiếu góc thứ nhất ISO-E'],
      estimatedMinutes: 25,
      unlockedSkillId: 'ed-skill-ortho',
    },
    {
      id: 'ed-hidden-lines',
      title: 'Phân tích Nét Khuất & Rãnh Giao Nhau',
      tier: 2,
      prerequisites: ['ed-standards'],
      position: { x: 350, y: 290 },
      whyItExists:
        'Chi tiết cơ khí luôn có lỗ khoan, bậc trong, rãnh then mà góc nhìn ngoài bị che mất. Đọc thiếu nét khuất nghĩa là nhìn vật thể rỗng thành đặc!',
      coreMarkdown: `### Quy tắc ưu tiên nét khi trùng nhau
Khi nhiều loại nét chiếu đè lên đúng một vị trí trên bản vẽ:
1. **Nét liền đậm** (đường thấy) thắng tuyệt đối.
2. **Nét đứt** (đường khuất) ưu tiên hơn nét gạch chấm.
3. **Nét gạch chấm** (đường tâm) chỉ thể hiện khi không bị hai nét trên che.

> **Thử ngay trên Lab 3D:** Bật công tắc **X-Ray / Wireframe** trong Phòng Soi Hình Chiếu 3D để quan sát ngay lỗ xuyên và rãnh bên trong biến thành nét khuất ở từng góc nhìn.`,
      realWorldAnalogy:
        'Chế độ X-Ray giống chụp phim X-quang: lớp vỏ kim loại mờ đi để lộ toàn bộ cấu trúc xương rỗng (lỗ xuyên, rãnh bậc) nằm ẩn bên trong.',
      keyFormulas: ['\\text{Liền đậm} > \\text{Nét đứt} > \\text{Gạch chấm}'],
      videoKeywords: ['hidden lines engineering drawing precedence', 'nét khuất ưu tiên vẽ kỹ thuật'],
      estimatedMinutes: 20,
      unlockedSkillId: 'ed-skill-xray',
    },
    {
      id: 'ed-sections',
      title: 'Hình Cắt & Mặt Cắt (Clipping Plane)',
      tier: 3,
      prerequisites: ['ed-ortho-first-angle', 'ed-hidden-lines'],
      position: { x: 650, y: 190 },
      whyItExists:
        'Khi bên trong chi tiết có quá nhiều lỗ bậc chồng chéo, hàng loạt nét đứt đan nhau gây rối mắt. Mặt phẳng cắt tưởng tượng "chẻ đôi" vật thể để biến đường khuất thành đường **thấy rõ ràng**.',
      coreMarkdown: `### Quy tắc gạch mặt cắt (Hatching)
- Gạch bằng **nét liền mảnh** nghiêng **45°** so với khung bản vẽ hoặc trục chính.
- **CHỈ gạch phần vật liệu rắn** bị mặt phẳng cắt đi qua. **KHÔNG gạch** vào khoảng trống (lỗ tròn, rãnh chữ U).
- Hai chi tiết lắp ghép tiếp xúc nhau phải gạch **ngược chiều nhau** (hoặc đổi bước gạch).
- Theo TCVN, **KHÔNG gạch mặt cắt** dọc theo gân tăng cứng mỏng khi mặt phẳng cắt đi dọc qua mặt phẳng giữa gân!

> **Thực hành ngay:** Kéo thanh trượt **Clipping Plane** theo trục **X / Y / Z** trong Lab 3D để tự tay cắt qua lỗ xuyên và rãnh của 4 khối cơ khí mẫu!`,
      realWorldAnalogy:
        'Cắt một ổ bánh mì có nhân sô-cô-la bên trong: lát dao cắt đi qua phần ruột bánh (gạch mặt cắt) nhưng để nguyên khoảng rỗng túi khí (không gạch).',
      keyFormulas: ['\\theta_{\\text{hatching}} = 45^\\circ'],
      videoKeywords: ['section view engineering drawing hatching', 'hình cắt mặt cắt vẽ kỹ thuật TCVN'],
      estimatedMinutes: 30,
      unlockedSkillId: 'ed-skill-slice',
    },
    {
      id: 'ed-dimensioning',
      title: 'Ghi Kích Thước & Dung Sai Lắp Ghép',
      tier: 4,
      prerequisites: ['ed-sections'],
      position: { x: 940, y: 190 },
      whyItExists:
        'Hình chiếu chỉ cho biết *hình dáng*, kích thước mới quyết định *chế tạo được*. Ghi thiếu hoặc ghi trùng (dư chuỗi kích thước) khiến xưởng phải đoán hoặc tạo ra hai yêu cầu mâu thuẫn.',
      coreMarkdown: `### Nguyên tắc vàng khi ghi kích thước
- Dùng **$\varnothing$** trước đường kính lỗ/trụ đầy đủ, **$R$** trước bán kính cung tròn.
- Mỗi kích thước chỉ ghi **1 lần duy nhất** trên hình chiếu thể hiện rõ đặc trưng hình học nhất.
- Luôn ưu tiên **kích thước định hình** (kích thước bản thân khối/lỗ) + **kích thước định vị** (tâm lỗ cách cạnh chuẩn bao xa) + **kích thước bao** ($L_{\\max}, W_{\\max}, H_{\\max}$).`,
      realWorldAnalogy:
        'Giống đặt đồ nội thất: bạn cần biết cái bàn dài bao nhiêu (định hình), cách tường trái bao xa (định vị), và tổng chiều dài căn phòng (kích thước bao).',
      keyFormulas: ['\\varnothing D \\text{ (đường kính)}, \\quad R \\text{ (bán kính)}'],
      videoKeywords: ['engineering drawing dimensioning rules', 'ghi kích thước bản vẽ kỹ thuật'],
      estimatedMinutes: 25,
      unlockedSkillId: 'ed-skill-caliper',
    },
  ],
  questions: [
    {
      id: 'ed-q1',
      nodeId: 'ed-standards',
      bloomLevel: 1,
      type: 'mcq',
      promptMarkdown: 'Theo TCVN/ISO, cạnh bị khuất (ví dụ thành lỗ khoan nằm sau mặt ngoài) được biểu diễn bằng loại nét nào?',
      options: ['Nét liền đậm', 'Nét liền mảnh', 'Nét đứt mảnh', 'Nét gạch chấm mảnh'],
      correctAnswer: 'Nét đứt mảnh',
      explanationMarkdown: 'Nét đứt mảnh dùng để biểu diễn đường bao khuất và cạnh khuất phía sau vật thể quan sát.',
      commonBlunderHint: 'Đừng nhầm nét đứt (đường khuất) với nét gạch chấm (đường tâm đối xứng).',
      expectedSeconds: 25,
    },
    {
      id: 'ed-q2',
      nodeId: 'ed-ortho-first-angle',
      bloomLevel: 2,
      type: 'mcq',
      promptMarkdown: 'Trong **phương pháp chiếu góc thứ nhất (ISO-E)**, hình chiếu Bằng và hình chiếu Cạnh (nhìn từ trái sang) lần lượt nằm ở đâu so với hình chiếu Đứng?',
      options: [
        'Bằng ở trên, Cạnh ở bên trái',
        'Bằng ở dưới, Cạnh ở bên phải',
        'Bằng ở dưới, Cạnh ở bên trái',
        'Bằng ở trên, Cạnh ở bên phải',
      ],
      correctAnswer: 'Bằng ở dưới, Cạnh ở bên phải',
      explanationMarkdown: 'Ở góc chiếu thứ nhất, vật thể đặt giữa mắt người nhìn và mặt phẳng chiếu: nhìn từ trên xuống bóng chiếu rơi xuống **dưới**, nhìn từ trái sang bóng rơi sang **bên phải** hình Đứng.',
      commonBlunderHint: 'Cực kỳ dễ nhầm với góc chiếu thứ ba (chuẩn Mỹ ANSI) vốn đặt Bằng ở trên!',
      expectedSeconds: 35,
    },
    {
      id: 'ed-q3',
      nodeId: 'ed-hidden-lines',
      bloomLevel: 3,
      type: 'fill_blank',
      promptMarkdown: 'Trên một bản vẽ, nếu một **đường thấy (liền đậm)**, một **đường khuất (nét đứt)** và một **đường tâm (gạch chấm)** chiếu trùng nhau tại đúng một đoạn thẳng, ta phải vẽ loại nét nào? (ghi 2 hoặc 3 từ tiếng Việt):',
      correctAnswer: 'nét liền đậm',
      explanationMarkdown: 'Thứ tự ưu tiên hiển thị: **Nét liền đậm** > **Nét đứt** > **Nét gạch chấm**.',
      commonBlunderHint: 'Đường bao thấy luôn che mất thông tin đường khuất và đường tâm phía sau cùng vị trí.',
      expectedSeconds: 30,
    },
    {
      id: 'ed-q4',
      nodeId: 'ed-sections',
      bloomLevel: 4,
      type: 'find_bug',
      promptMarkdown: 'Một sinh viên vẽ **hình cắt đứng** đi qua chính giữa một khối trụ rỗng có rãnh chữ U và **gạch mặt cắt 45° xuyên qua cả phần lỗ tròn ở giữa**. Lỗi sai nằm ở đâu?',
      options: [
        'Phải gạch nghiêng 60° thay vì 45°',
        'Không được gạch mặt cắt vào khoảng rỗng của lỗ',
        'Phải dùng nét liền đậm để gạch mặt cắt',
        'Không được vẽ đường tâm của lỗ tròn trên hình cắt',
      ],
      correctAnswer: 'Không được gạch mặt cắt vào khoảng rỗng của lỗ',
      explanationMarkdown: 'Đường gạch mặt cắt thể hiện vùng vật liệu rắn thực sự bị lưỡi cắt tưởng tượng đi qua; phần lỗ trống hoàn toàn không có vật liệu nên tuyệt đối để trắng.',
      commonBlunderHint: 'Khi soát lỗi hình cắt, luôn hỏi lại: "Chỗ gạch 45° này có thật sự là kim loại rắn không?"',
      expectedSeconds: 45,
    },
    {
      id: 'ed-q5',
      nodeId: 'ed-dimensioning',
      bloomLevel: 5,
      type: 'scenario',
      promptMarkdown: 'Khi ghi kích thước cho một mặt bích có 4 lỗ bu-lông giống hệt nhau đường kính 12mm nằm đều nhau, cách ghi nào chuẩn xác và gọn nhất?',
      options: [
        'Ghi $R6$ cho cả 4 lỗ ở 4 nơi khác nhau',
        'Ghi $4 \\times \\varnothing 12$ tại hình chiếu thể hiện rõ hình tròn nhất',
        'Ghi đường kính lỗ ở hình chiếu cắt và bỏ qua hình chiếu bằng',
        'Không ghi vì đã vẽ đúng tỷ lệ 1:1',
      ],
      correctAnswer: 'Ghi $4 \\times \\varnothing 12$ tại hình chiếu thể hiện rõ hình tròn nhất',
      explanationMarkdown: 'Lỗ tròn đầy đủ luôn dùng ký hiệu $\\varnothing$, gom nhóm số lượng bằng $4 \\times \\varnothing 12$ giúp bản vẽ sạch, không trùng lặp kích thước.',
      commonBlunderHint: 'Không dùng bán kính $R$ cho lỗ tròn trọn vẹn 360°; chỉ dùng $R$ cho cung/bo góc.',
      expectedSeconds: 45,
    },
    {
      id: 'ed-q6',
      nodeId: 'ed-sections',
      bloomLevel: 6,
      type: 'short_essay',
      promptMarkdown: 'Với **Gối đỡ chữ L có gân tăng cứng & lỗ xuyên** (khối mẫu 1 trong Lab 3D), nếu cắt dọc đúng theo mặt phẳng đối xứng giữa gân tăng cứng, em cần xử lý phần gân tăng cứng như thế nào trên hình cắt?',
      correctAnswer: 'không gạch mặt cắt gân tăng cứng',
      explanationMarkdown: 'Theo quy ước TCVN/ISO, khi mặt phẳng cắt đi dọc theo mặt phẳng đối xứng của **gân tăng cứng (rib)** hoặc nan hoa, ta **không gạch mặt cắt** vào phần gân đó để tránh hiểu nhầm chi tiết quá dày.',
      commonBlunderHint: 'Nhớ tách biệt quy tắc cắt dọc gân (không gạch) với cắt ngang gân (gạch bình thường).',
      expectedSeconds: 90,
    },
  ],
  boss: {
    id: 'boss-isometric-golem',
    name: 'ISOMETRIC GOLEM',
    title: 'Cự Khối Kiến Tạo',
    archetype: 'isometric_golem',
    maxHp: 5000,
    atk: 128,
    def: 56,
    accentColor: '#F59E0B',
    phaseTwoThreshold: 0.4,
    lore: 'Cự khối Blueprint ghép từ bánh răng, trục ren và gối đỡ viền xanh trắng. Phase 2 kích hoạt Cắt Tầng Bản Vẽ quét 2 mặt phẳng laser ngang/dọc toàn sân!',
    attacks: [
      { id: 'ed-atk-poly', name: 'Ném Khối Đa Diện', telegraphShape: 'circle', damageMultiplier: 1.25, cooldownSec: 4.8, windupSec: 1.2, phase: 1, description: 'Ném khối hộp cơ khí xuống vị trí mục tiêu.' },
      { id: 'ed-atk-wall', name: 'Dựng Tường Che Khuất', telegraphShape: 'line', damageMultiplier: 1.25, cooldownSec: 6.0, windupSec: 1.25, phase: 1, description: 'Tạo bức tường chắn tầm nhìn kèm sóng xung kích.' },
      { id: 'ed-atk-slice', name: 'Cắt Tầng Bản Vẽ', telegraphShape: 'line', damageMultiplier: 1.65, cooldownSec: 6.2, windupSec: 1.35, phase: 2, description: 'Phase 2: quét 2 mặt phẳng laser ngang/dọc toàn sân!' },
    ],
    lootTable: [
      { id: 'loot-iso-compass', name: 'Compa Vàng Góc Thứ Nhất', rarity: 'epic', type: 'relic', description: 'Tăng độ chính xác khi đọc hình chiếu 3D.', dropChance: 0.45 },
    ],
  },
  skills: [
    { id: 'ed-skill-xray', name: 'Tia X-Ray Nét Khuất', requiredNodeId: 'ed-standards', hotkey: 1, mpCost: 14, cooldownSec: 4.0, damageMultiplier: 1.85, scalingStat: 'int', effectType: 'slash', description: 'Soi xuyên lớp giáp ngoài lộ điểm yếu nét đứt.', colorHex: '#00F0FF' },
    { id: 'ed-skill-section', name: 'Mặt Cắt Toàn Phần', requiredNodeId: 'ed-sections', hotkey: 2, mpCost: 22, cooldownSec: 7.0, damageMultiplier: 2.35, scalingStat: 'int', effectType: 'slash', description: 'Chém đôi cấu trúc Golem theo mặt phẳng cắt 45°.', colorHex: '#F59E0B' },
    { id: 'ed-skill-ortho', name: 'Chiếu Vuông Góc 3 Chiều', requiredNodeId: 'ed-ortho-first-angle', hotkey: 3, mpCost: 24, cooldownSec: 8.8, damageMultiplier: 2.55, scalingStat: 'int', effectType: 'field', description: 'Khóa mục tiêu đồng thời trên 3 hình chiếu Đứng–Bằng–Cạnh.', colorHex: '#38BDF8' },
    { id: 'ed-skill-thread', name: 'Khóa Ren Tiêu Chuẩn', requiredNodeId: 'ed-dimensioning', hotkey: 4, mpCost: 34, cooldownSec: 11.8, damageMultiplier: 3.3, scalingStat: 'int', effectType: 'shield', description: 'Xiết dung sai tuyệt đối, vừa gây sát thương vừa tạo lá chắn.', colorHex: '#10B981' },
  ],
};
