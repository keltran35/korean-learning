# CLAUDE.md

Ứng dụng web học tiếng Hàn (PWA) theo cấp độ từ Nhập môn tới Trung cấp (TOPIK I–II), người học và người đóng góp là người Việt.

## Lệnh

- `npm run dev`: chạy thử tại http://localhost:5173
- `npm test`: Vitest, kiểm tra cả nội dung `content/` lẫn logic `src/lib/`, `src/seoul/lib/`. Chạy sau mọi thay đổi.
- `npm run build`: build ra `dist/`. CI (`.github/workflows/deploy.yml`) chạy test + build, deploy lên GitHub Pages khi push `main`.

## Kiến trúc

Đọc [docs/kien-truc.md](docs/kien-truc.md) trước khi sửa phần chưa quen; game Seoul ở [docs/kien-truc-seoul.md](docs/kien-truc-seoul.md). Định dạng nội dung ở CONTRIBUTING.md.

- `content/`: giáo trình Markdown, mỗi cấp một thư mục, tải lười; `the-gioi/` cảnh của Seoul, `huong-dan/` hướng dẫn người học, `tai-lieu/` dùng chung, `xep-lop/` đề xếp lớp, `thi-thu/` đề thi thử TOPIK.
- `src/app/`: điều phối. `router.js` (màn hình theo `#hash`), `state.js` (tiến độ, khoá localStorage `kh_*`), `content.js` (nạp giáo trình), `backup.js` (sao lưu; thêm khoá tiến độ thì thêm vào `KEYS` và `checkBackup`).
- `src/lib/`: logic thuần theo miền `course/`, `korean/`, `progress/`, `games/`. Không đụng DOM, ngày truyền qua tham số.
- `src/ui/`: tiện ích giao diện dùng chung (`mdNode`, `toast`, `say`, `enter`/`onLeave`…).
- `src/views/`: mỗi màn hình một file, xếp theo tab `learn/`, `practice/`, `me/`.
- `src/seoul/`: game Một năm ở Seoul, module khép kín: `lib/` logic thuần, `art/` SVG, `3d/` three.js, `view/` màn chơi. Luôn giữ cả bản 3D lẫn SVG.
- `src/styles/`: CSS theo khu vực, thứ tự nạp trong `index.css`.
- `tests/unit/`: test logic theo miền, `architecture.test.js` giữ ranh giới các tầng; `tests/content.test.js`: test giáo trình.

Tầng dưới không import tầng trên: `lib/`, `seoul/lib/` không import `ui/`, `views/`, `app/`; `lib/` không import `seoul/`.

## Quy tắc

- Giao diện, chú thích code và nội dung viết bằng tiếng Việt.
- Không thêm thư viện runtime trừ khi thật cần (hiện chỉ có three.js, chỉ được import trong `src/seoul/3d/` để không vào chunk chính); app phải nhẹ và chạy offline.
- Chuỗi từ nội dung chèn vào HTML phải qua `esc()` hoặc `textContent`.
- Phải dùng tốt ở màn hình 360px và chế độ tối; giọng đọc dùng Web Speech API (`ko-KR`).
- Ví dụ trong giáo trình dùng tên chung chung (vd. "Lan"), không dùng thông tin cá nhân thật.
- Thêm bài tập có đánh số thì thêm đáp án cùng mã vào mục Đáp án của cấp đó (vd. `content/cap-1-so-cap-1/22-dap-an.md`).

## Quy trình làm việc

- **Nhánh**: tính năng mới viết thẳng trên `main`. Chỉ khi sửa lỗi mới chuyển sang nhánh `test`: dùng skill `fix-bug` (`.claude/skills/fix-bug/`), commit và push vào `test`, đưa vào `main` bằng pull request `test → main` do chủ repo duyệt.
- **Trước khi commit** (sửa lỗi hay tính năng): chạy skill `senior-review` (`.claude/skills/senior-review/`) trên diff, sửa các vấn đề tìm được.
- **Thêm hoặc đổi tính năng**: cập nhật README.md (phần giới thiệu, hướng dẫn người học, cấu trúc), hướng dẫn sử dụng `content/huong-dan/huong-dan.md` (cách dùng, số liệu như số phút, điểm, giới hạn; thay đổi của Một năm ở Seoul thì ghi vào `content/huong-dan/seoul.md`, README và hướng dẫn chung chỉ giữ vài dòng giới thiệu) và `docs/kien-truc.md`, `docs/kien-truc-seoul.md` (kiến trúc, khoá localStorage) trong cùng commit; đổi thư mục hay quy tắc thì sửa cả CLAUDE.md.
