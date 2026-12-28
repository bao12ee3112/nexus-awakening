import type { SubjectDefinition } from '../../types';

export const pythonCoreSubject: SubjectDefinition = {
  id: 'python-core',
  code: 'PY-101',
  name: 'Lập trình Python Nền tảng',
  category: 'Di Sản HK1',
  description:
    'Hiểu Python từ mô hình bộ nhớ, luồng điều khiển, cấu trúc dữ liệu O(1), hàm bậc cao đến tư duy xử lý lỗi sạch sẽ và kiến trúc hướng đối tượng.',
  accentColor: '#8B5CF6',
  iconName: 'Terminal',
  difficulty: 'Cơ bản',
  semester: 'HK1',
  archived: true,
  antiBlunderChecklist: [
    'Đã kiểm tra bẫy tham chiếu (list/dict mutable chia sẻ vùng nhớ hoặc default arg `=[]`) chưa?',
    'Đã soát điều kiện biên vòng lặp (chỉ số 0, n-1, danh sách rỗng, off-by-one) chưa?',
    'Đã phân biệt rõ `is` (địa chỉ) với `==` (giá trị) và độ phức tạp O(1) vs O(n) chưa?',
    'Với xử lý lỗi, đã chắc chắn KHÔNG nuốt lỗi bằng `except: pass` và đã có Base Case cho đệ quy chưa?',
  ],
  nodes: [
    {
      id: 'py-memory',
      title: 'Biến, Tham chiếu & Kiểu dữ liệu',
      tier: 1,
      prerequisites: [],
      position: { x: 80, y: 180 },
      whyItExists:
        'Rất nhiều bug "ma quái" khi mới học Python xuất phát từ việc tưởng biến là *cái hộp chứa giá trị*. Thực chất trong Python, biến là **nhãn tên gắn vào đối tượng** trong bộ nhớ Heap.',
      coreMarkdown: `### Mutable vs. Immutable — Khác biệt sinh tử
- **Immutable (bất biến):** \`int\`, \`float\`, \`str\`, \`tuple\`. Sửa là tạo đối tượng mới.
- **Mutable (khả biến):** \`list\`, \`dict\`, \`set\`. Nhiều biến trỏ chung có thể vô tình sửa lẫn nhau!

\`\`\`python
a = [1, 2, 3]
b = a          # b trỏ CÙNG địa chỉ vùng nhớ với a!
b.append(4)
print(a)       # [1, 2, 3, 4]  <-- Bẫy kinh điển!

c = a.copy()   # Sao chép nông (shallow copy) để tách tham chiếu
c.append(5)
print(a)       # Vẫn là [1, 2, 3, 4]
\`\`\`

Dùng toán tử \`is\` để kiểm tra **cùng địa chỉ đối tượng**, và \`==\` để kiểm tra **bằng giá trị**.`,
      realWorldAnalogy:
        'Biến không phải cái két sắt riêng. Nó giống tờ giấy nhớ ghi tên "Sếp" và "Trưởng phòng" cùng dán lên một người: bạn đổi kiểu tóc cho "Sếp" thì "Trưởng phòng" cũng bị đổi theo.',
      keyFormulas: ['\\text{id}(a) = \\text{id}(b) \\iff a \\text{ is } b'],
      estimatedMinutes: 20,
    },
    {
      id: 'py-control-flow',
      title: 'Luồng Điều khiển & Vòng lặp Tối ưu',
      tier: 2,
      prerequisites: ['py-memory'],
      position: { x: 340, y: 80 },
      whyItExists:
        'Máy tính trở nên siêu phàm nhờ khả năng ra quyết định và lặp lại hàng triệu lần không mỏi mệt. Viết vòng lặp rõ ràng giúp tránh lỗi Off-by-One và giảm độ phức tạp không cần thiết.',
      coreMarkdown: `### Tư duy Pythonic với \`enumerate\`, \`zip\` và Comprehension
Tránh dùng \`range(len(items))\` thủ công khi có thể lặp trực tiếp:

\`\`\`python
scores = [85, 92, 78, 96]

# List comprehension: ngắn gọn, nhanh hơn append thủ công
high_scores = [s for s in scores if s >= 90]

# Lặp kèm chỉ số an toàn
for rank, score in enumerate(sorted(scores, reverse=True), start=1):
    print(f"Hạng {rank}: {score} điểm")
\`\`\`

### Độ phức tạp thời gian
- 1 vòng lặp duyệt $n$ phần tử: $O(n)$.
- 2 vòng lặp lồng nhau không tối ưu: $O(n^2)$ — với $n = 10^5$, chương trình có thể treo nhiều giây!`,
      realWorldAnalogy:
        'List comprehension giống dây chuyền phân loại tự động một phát ra luôn thùng hàng sạch, thay vì cầm từng quả táo bỏ vào rổ mới bằng tay.',
      keyFormulas: ['T(n) = O(n)', 'T_{\\text{nested}}(n) = O(n^2)'],
      estimatedMinutes: 25,
      unlockedSkillId: 'py-skill-pulse',
    },
    {
      id: 'py-functions',
      title: 'Hàm, Scope & Đệ quy',
      tier: 2,
      prerequisites: ['py-memory'],
      position: { x: 340, y: 280 },
      whyItExists:
        'Chia nhỏ vấn đề lớn thành các khối độc lập có tên rõ ràng giúp não không bị quá tải, dễ kiểm thử và tái sử dụng logic ở nhiều nơi.',
      coreMarkdown: `### Cái bẫy Tham số Mặc định Khả biến (Mutable Default Argument)
Python chỉ đánh giá giá trị mặc định **một lần duy nhất** lúc định nghĩa hàm!

\`\`\`python
# SAI — danh sách bị chia sẻ giữa các lần gọi!
def add_item_bad(x, bag=[]):
    bag.append(x)
    return bag

# ĐÚNG — luôn dùng None làm giá trị mặc định an toàn
def add_item(x, bag=None):
    if bag is None:
        bag = []
    bag.append(x)
    return bag
\`\`\`

### Quy tắc vàng khi viết Đệ quy (Recursion)
1. Phải có **Base Case** (điều kiện dừng rõ ràng).
2. Mỗi bước gọi lại phải tiến gần hơn về Base Case.`,
      realWorldAnalogy:
        'Hàm giống máy pha cà phê đóng hộp: bạn chỉ cần biết bỏ hạt gì vào và nhận ly gì ra (input/output), không cần nhớ mạch điện bên trong mỗi lần muốn uống.',
      keyFormulas: ['T(n) = T(n-1) + O(1) \\implies O(n)', 'T(n) = 2T(n/2) + O(n) \\implies O(n \\log n)'],
      estimatedMinutes: 25,
      unlockedSkillId: 'py-skill-recursion',
    },
    {
      id: 'py-hashmaps',
      title: 'Cấu trúc Dữ liệu & Bảng Băm (dict / set)',
      tier: 3,
      prerequisites: ['py-control-flow', 'py-functions'],
      position: { x: 640, y: 180 },
      whyItExists:
        'Tra cứu trong \`list\` phải dò từng phần tử tốn $O(n)$, trong khi \`dict\` và \`set\` dùng bảng băm (Hash Table) cho phép tìm kiếm trung bình chỉ mất $O(1)$ bất kể dữ liệu lớn cỡ nào.',
      coreMarkdown: `### Mẫu kinh điển: Two-Sum từ $O(n^2)$ xuống $O(n)$
\`\`\`python
def two_sum(nums: list[int], target: int) -> tuple[int, int] | None:
    seen: dict[int, int] = {}  # giá trị -> chỉ số
    for i, value in enumerate(nums):
        need = target - value
        if need in seen:       # Tra cứu O(1)!
            return (seen[need], i)
        seen[value] = i
    return None

print(two_sum([2, 7, 11, 15], 9))  # (0, 1)
\`\`\`

### Điều kiện để làm key của \`dict\` / phần tử của \`set\`
Đối tượng phải **hashable** (thường là immutable: \`str\`, \`int\`, \`tuple\` chứa immutable). \`list\` không thể làm key!`,
      realWorldAnalogy:
        'Tìm trong `list` giống lật từng trang sách từ đầu tới cuối. Tìm trong `dict` giống mở thẳng mục lục số trang — dù sách dày 100 hay 10.000 trang vẫn ra ngay trong 1 bước.',
      keyFormulas: ['\\text{Lookup}_{\\text{list}} = O(n)', '\\text{Lookup}_{\\text{dict/set}} = O(1)'],
      estimatedMinutes: 30,
      unlockedSkillId: 'py-skill-hashmap',
    },
    {
      id: 'py-exceptions',
      title: 'Xử lý Ngoại lệ & Phòng thủ Mã nguồn',
      tier: 4,
      prerequisites: ['py-hashmaps'],
      position: { x: 920, y: 90 },
      whyItExists:
        'Chương trình thực tế luôn gặp dữ liệu bẩn, file mất tích hoặc mạng rớt. Xử lý ngoại lệ giúp hệ thống **ngã an toàn** và báo lỗi đúng chỗ thay vì sập mù.',
      coreMarkdown: `### Cấu trúc \`try / except / else / finally\` chuẩn mực
\`\`\`python
def parse_positive_int(raw: str) -> int | None:
    try:
        value = int(raw.strip())
        if value <= 0:
            raise ValueError("Phải là số nguyên dương")
    except ValueError as err:
        print(f"[CẢNH BÁO] Đầu vào không hợp lệ: {err}")
        return None
    else:
        return value
    finally:
        # Luôn chạy để dọn tài nguyên nếu cần
        pass
\`\`\`

> **Nguyên tắc sống còn:** Không bao giờ viết \`except:\` trần trụi nuốt hết mọi lỗi vì nó sẽ giấu cả lỗi gõ sai tên biến và \`KeyboardInterrupt\`.`,
      realWorldAnalogy:
        'Khối `try / except` giống lưới an toàn dưới nghệ sĩ xiếc — bắt đúng tình huống hụt tay để không rơi xuống sàn, nhưng vẫn gắn đèn báo để đội kỹ thuật biết vì sao trượt.',
      keyFormulas: ['\\text{Fail Fast} + \\text{Specific Exceptions}'],
      estimatedMinutes: 20,
      unlockedSkillId: 'py-skill-shield',
    },
    {
      id: 'py-oop',
      title: 'Lập trình Hướng Đối tượng (OOP) & Dataclass',
      tier: 4,
      prerequisites: ['py-functions', 'py-hashmaps'],
      position: { x: 920, y: 270 },
      whyItExists:
        'Khi hệ thống có hàng trăm thực thể (Anh hùng, Boss, Kỹ năng, Vật phẩm), OOP đóng gói **dữ liệu + hành vi** lại với nhau để dễ bảo trì và mở rộng.',
      coreMarkdown: `### Thiết kế gọn gàng với \`@dataclass\`
\`\`\`python
from dataclasses import dataclass

@dataclass
class Skill:
    name: str
    mp_cost: int
    power: float

    def cast(self, current_mp: int, intel: int) -> tuple[int, float]:
        if current_mp < self.mp_cost:
            raise RuntimeError(f"Không đủ MP để dùng {self.name}")
        damage = self.power * (1 + intel * 0.05)
        return current_mp - self.mp_cost, round(damage, 1)

slash = Skill("Xung Nhịp Vòng Lặp", mp_cost=15, power=80)
print(slash.cast(current_mp=50, intel=20))  # (35, 160.0)
\`\`\``,
      realWorldAnalogy:
        'Class giống bản thiết kế khuôn đúc nhân vật game; mỗi Object được sinh ra là một anh hùng thật có thanh máu, vũ khí và trạng thái riêng trên chiến trường.',
      keyFormulas: ['\\text{Encapsulation} + \\text{Composition} > \\text{Deep Inheritance}'],
      estimatedMinutes: 30,
    },
  ],
  questions: [
    {
      id: 'py-q1',
      nodeId: 'py-memory',
      bloomLevel: 1,
      type: 'mcq',
      promptMarkdown: 'Trong Python, kết quả của đoạn mã sau là gì?\n```python\na = [10, 20]\nb = a\nb[0] = 99\nprint(a[0])\n```',
      options: ['10', '99', 'Lỗi TypeError', 'None'],
      correctAnswer: '99',
      explanationMarkdown:
        '`b = a` không sao chép danh sách mà chỉ gán thêm một nhãn tham chiếu tới cùng object `list` trong bộ nhớ. Sửa qua `b` làm `a` thay đổi theo.',
      commonBlunderHint: 'Đừng tưởng phép gán `=` trong Python luôn sao chép giá trị như biến nguyên thủy trong C.',
      expectedSeconds: 30,
    },
    {
      id: 'py-q2',
      nodeId: 'py-hashmaps',
      bloomLevel: 2,
      type: 'mcq',
      promptMarkdown: 'Vì sao kiểm tra `x in my_set` nhanh hơn vượt trội so với `x in my_list` khi có $10^6$ phần tử?',
      options: [
        'Vì set luôn được sắp xếp theo bảng chữ cái',
        'Vì set dùng bảng băm (Hash Table) với thời gian tra cứu trung bình O(1)',
        'Vì set chiếm nhiều RAM hơn nên CPU ưu tiên hơn',
        'Vì list phải gọi hàm đệ quy mỗi lần tìm kiếm',
      ],
      correctAnswer: 'Vì set dùng bảng băm (Hash Table) với thời gian tra cứu trung bình O(1)',
      explanationMarkdown:
        'Hàm băm tính trực tiếp vị trí bucket của `x` thay vì duyệt tuần tự qua từng phần tử từ đầu đến cuối như `list` ($O(n)$).',
      commonBlunderHint: 'Ghi nhớ: `set` và `dict` là lựa chọn số 1 khi cần kiểm tra tồn tại lặp lại nhiều lần.',
      expectedSeconds: 35,
    },
    {
      id: 'py-q3',
      nodeId: 'py-control-flow',
      bloomLevel: 3,
      type: 'fill_blank',
      promptMarkdown: 'Hoàn thiện list comprehension để lấy bình phương các số chẵn trong `nums` (nhập phần trong ngoặc vuông `[...]`):',
      correctAnswer: 'x**2 for x in nums if x % 2 == 0',
      explanationMarkdown:
        'Cú pháp chuẩn: `[biểu_thức for phần_tử in iterable if điều_kiện]`. Kết quả: `[x**2 for x in nums if x % 2 == 0]`.',
      commonBlunderHint: 'Đừng đặt `if` ở trước `for` khi không có `else` (dễ gây SyntaxError).',
      expectedSeconds: 50,
    },
    {
      id: 'py-q4',
      nodeId: 'py-functions',
      bloomLevel: 4,
      type: 'find_bug',
      promptMarkdown: 'Đoạn code dưới đây in ra gì ở lần gọi thứ hai?\n```python\ndef push(v, arr=[]):\n    arr.append(v)\n    return arr\n\npush(1)\nprint(push(2))\n```',
      options: ['[2]', '[1, 2]', '[[1], [2]]', 'Lỗi NameError'],
      correctAnswer: '[1, 2]',
      explanationMarkdown:
        'Giá trị mặc định `arr=[]` chỉ được tạo **1 lần duy nhất** lúc Python định nghĩa hàm `push`, do đó lần gọi thứ 2 tiếp tục append vào đúng danh sách cũ `[1]`.',
      commonBlunderHint: 'Luôn dùng `arr=None` rồi khởi tạo `if arr is None: arr = []` bên trong hàm.',
      expectedSeconds: 45,
    },
    {
      id: 'py-q5',
      nodeId: 'py-exceptions',
      bloomLevel: 5,
      type: 'scenario',
      promptMarkdown:
        'Một dịch vụ web đặt `except Exception: pass` quanh hàm thanh toán để "tránh sập server". Đánh giá nào chính xác nhất?',
      options: [
        'Tốt vì người dùng không bao giờ thấy lỗi đỏ',
        'Nguy hiểm vì nuốt lỗi khiến giao dịch hỏng âm thầm, cực khó truy vết',
        'Tối ưu hiệu năng hơn vì Python không phải in stack trace',
        'Chỉ cần thêm `finally: return True` là an toàn',
      ],
      correctAnswer: 'Nguy hiểm vì nuốt lỗi khiến giao dịch hỏng âm thầm, cực khó truy vết',
      explanationMarkdown:
        'Nuốt ngoại lệ làm mất hoàn toàn tín hiệu chẩn đoán. Nên bắt đúng loại lỗi cụ thể, ghi log có ngữ cảnh, và trả về thông điệp xử lý rõ ràng.',
      commonBlunderHint: 'Lỗi âm thầm (silent failure) luôn tệ hơn crash sớm có log.',
      expectedSeconds: 50,
    },
    {
      id: 'py-q6',
      nodeId: 'py-oop',
      bloomLevel: 6,
      type: 'short_essay',
      promptMarkdown:
        'Hãy phác thảo ngắn gọn cách dùng `@dataclass` để biểu diễn một vật phẩm `Potion` trong game RPG có khả năng hồi HP/MP mà không vượt quá giới hạn `max_hp` của nhân vật.',
      correctAnswer: 'min(max_hp, hp + heal)',
      explanationMarkdown:
        'Tạo `@dataclass class Potion` với `name: str`, `heal_hp: int`, `heal_mp: int`. Trong method `apply(hero)`, luôn chặn trần bằng `min(hero.max_hp, hero.hp + self.heal_hp)` để tránh tràn chỉ số.',
      commonBlunderHint: 'Đừng quên kiểm tra điều kiện biên (chặn trần `max_hp` và kiểm tra số lượng bình còn lại > 0).',
      expectedSeconds: 100,
    },
  ],
  boss: {
    id: 'boss-exception-behemoth',
    name: 'Cự Thú Ngoại Lệ Mã Nguồn',
    title: 'Bóng Ma Của Stack Overflow',
    archetype: 'exception_behemoth',
    maxHp: 2600,
    atk: 128,
    def: 42,
    accentColor: '#8B5CF6',
    phaseTwoThreshold: 0.4,
    lore: 'Quái vật kết tụ từ hàng nghìn `NullPointer` và vòng lặp vô hạn chưa từng có điều kiện dừng. Nó tấn công bằng lỗi dây chuyền và bẫy tham chiếu.',
    attacks: [
      {
        id: 'py-atk-segfault',
        name: 'Xung Đột Tham Chiếu',
        telegraphShape: 'circle',
        damageMultiplier: 1.3,
        cooldownSec: 5,
        windupSec: 1.25,
        phase: 'both',
        description: 'Gây nổ bộ nhớ tại vị trí người chơi đứng sau 1.25 giây cảnh báo đỏ.',
      },
      {
        id: 'py-atk-infinite-loop',
        name: 'Xoáy Vòng Lặp Vô Hạn',
        telegraphShape: 'ring',
        damageMultiplier: 1.45,
        cooldownSec: 7,
        windupSec: 1.5,
        phase: 1,
        description: 'Cơn lốc `while True` khép dần vào trung tâm đấu trường.',
      },
      {
        id: 'py-atk-traceback-rain',
        name: 'Mưa Đỏ Traceback',
        telegraphShape: 'meteor_rain',
        damageMultiplier: 1.75,
        cooldownSec: 6,
        windupSec: 1.3,
        phase: 2,
        description: 'Phase 2 Cuồng Nộ: dội hàng loạt khối lỗi đỏ từ trên không.',
      },
    ],
    lootTable: [
      {
        id: 'loot-zen-staff',
        name: 'Trượng Triết Lý Zen of Python',
        rarity: 'epic',
        type: 'weapon',
        description: 'Tăng mạnh tốc độ thi triển kỹ năng và sát thương phép MATK.',
        dropChance: 0.45,
      },
      {
        id: 'loot-hash-signet',
        name: 'Nhẫn Bảng Băm O(1)',
        rarity: 'legendary',
        type: 'relic',
        description: 'Giảm thời gian hồi chiêu toàn bộ kỹ năng học thuật.',
        dropChance: 0.2,
      },
    ],
  },
  skills: [
    {
      id: 'py-skill-pulse',
      name: 'Xung Nhịp Vòng Lặp',
      requiredNodeId: 'py-control-flow',
      hotkey: 1,
      mpCost: 14,
      cooldownSec: 3.5,
      damageMultiplier: 1.75,
      scalingStat: 'agi',
      effectType: 'slash',
      description: 'Tung 3 nhát xung năng lượng liên hoàn theo nhịp lặp tối ưu.',
      colorHex: '#8B5CF6',
    },
    {
      id: 'py-skill-hashmap',
      name: 'Lồng Giam Bảng Băm',
      requiredNodeId: 'py-hashmaps',
      hotkey: 2,
      mpCost: 22,
      cooldownSec: 6.5,
      damageMultiplier: 2.15,
      scalingStat: 'dex',
      effectType: 'field',
      description: 'Khóa mục tiêu trong mạng lưới O(1), tăng tỷ lệ chí mạng.',
      colorHex: '#A78BFA',
    },
    {
      id: 'py-skill-shield',
      name: 'Khiên Try-Except',
      requiredNodeId: 'py-exceptions',
      hotkey: 3,
      mpCost: 18,
      cooldownSec: 9.5,
      damageMultiplier: 1.0,
      scalingStat: 'vit',
      effectType: 'shield',
      description: 'Bắt và vô hiệu hóa hoàn toàn một đòn tấn công nguy hiểm.',
      colorHex: '#10B981',
    },
    {
      id: 'py-skill-recursion',
      name: 'Đệ Quy Vô Cực',
      requiredNodeId: 'py-functions',
      hotkey: 4,
      mpCost: 34,
      cooldownSec: 12,
      damageMultiplier: 3.2,
      scalingStat: 'int',
      effectType: 'chain',
      description: 'Tạo chuỗi sát thương nhân đôi qua 4 tầng gọi hàm lồng nhau.',
      colorHex: '#F59E0B',
    },
  ],
};
