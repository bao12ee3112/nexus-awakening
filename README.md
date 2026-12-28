# NEXUS AWAKENING — Hệ Thống Học Tập & Chuyển Sinh Anh Hùng

Ứng dụng web học tập cá nhân hóa tối ưu cho **Desktop / Laptop (1280px+)**, kết hợp phương pháp học khoa học (*First Principles, Knowledge Graph, Bloom's Taxonomy, Feynman Technique, Anti-Blunder, Spaced Repetition SM-2*) với trải nghiệm **Anime System RPG**, **Đấu Trường Đánh Boss 3D** và **Khế Ước Hiện Thực (Di Sản HK1 & Thưởng Điểm Thật)**.

- **100% Tiếng Việt** (hỗ trợ LaTeX qua KaTeX & Syntax Highlighting).
- **Zero-Auth, Local-First:** Lưu dữ liệu cục bộ bằng **IndexedDB (Dexie.js v4)** + **Zustand**, kèm Xuất/Nhập sao lưu `.json`.
- **AI Gemini (`@google/genai`) + Chế độ Demo/Offline Thông minh.**
- **Chuẩn hóa 4 môn HK2 HCMUT:** `PH1005` (Vật lý 2), `MT1005` (Giải tích 2), `MT1007` (Đại số tuyến tính), `ME1007` (Vẽ kỹ thuật — có Phòng Soi Hình Chiếu 3D trực giao & mặt cắt).

## Cài đặt & Chạy trên máy cá nhân

Yêu cầu **Node.js 18+** (khuyến nghị Node 20/22).

```bash
git clone https://github.com/bao12ee3112/nexus-awakening.git
cd nexus-awakening
npm install
npm run dev
```

Sau đó mở trình duyệt tại địa chỉ hiển thị trên terminal (mặc định `http://localhost:5173`).

## Kiểm tra build production

```bash
npx tsc --noEmit
npm run build
```

## Mở rộng kiến trúc

Xem chi tiết cách thêm môn học mới, Boss 3D mới và dạng bài tập mới tại [ARCHITECTURE_AND_EXPANSION.md](./ARCHITECTURE_AND_EXPANSION.md).
