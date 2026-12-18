# CLAUDE.md

Ứng dụng web học tiếng Hàn sơ cấp (PWA), lộ trình 12 tuần bám TOPIK I, người học và người đóng góp là người Việt.

## Lệnh

- `npm run dev`: chạy thử tại http://localhost:5173
- `npm test`: Vitest, kiểm tra cả nội dung `content/` lẫn logic `src/lib/`. Chạy sau mọi thay đổi.
- `npm run build`: build ra `dist/`. CI (`.github/workflows/deploy.yml`) chạy test + build, deploy lên GitHub Pages khi push `main`.

## Kiến trúc

- `content/*.md`: giáo trình, gộp theo thứ tự tên file (`src/content.js`). `## Tuần …: Tên` mở giai đoạn, `### Ngày N – Tên` mở buổi, `## …` khác là tài liệu tham khảo. Quy ước đầy đủ trong CONTRIBUTING.md.
- `src/lib/`: logic thuần, không đụng DOM, có test trong `tests/lib.test.js`. `course.js` parse giáo trình và chia 5 phần của buổi học (`PLAN`); `strokes.js` chứa thứ tự nét Hangul (ô 100×100).
- `src/views/`: mỗi màn hình một file; gọi `enter(tab)` khi mở, `onLeave(fn)` để dọn timer/animation. `panels.js` vẽ nội dung 5 phần của buổi học.
- `src/router.js`: điều hướng theo `#hash`, tự bắt click link nội bộ (không chỉ dựa vào `hashchange`, vì một số webview chặn).
- `src/state.js`: tiến độ lưu localStorage (`kh_done`, `kh_ok`, `kh_slow`). Không có backend.
- `public/sw.js`: service worker, network-first cho app, cache-first cho `assets/` có hash và Google Fonts.

## Quy tắc

- Giao diện, chú thích code và nội dung viết bằng tiếng Việt.
- Không thêm thư viện runtime trừ khi thật cần; app phải nhẹ và chạy offline.
- Chuỗi từ nội dung chèn vào HTML phải qua `esc()` hoặc `textContent`.
- Phải dùng tốt ở màn hình 360px và chế độ tối; giọng đọc dùng Web Speech API (`ko-KR`).
- Ví dụ trong giáo trình dùng tên chung chung (vd. "Lan"), không dùng thông tin cá nhân thật.
- Thêm bài tập thì thêm đáp án vào `content/22-dap-an.md`.
