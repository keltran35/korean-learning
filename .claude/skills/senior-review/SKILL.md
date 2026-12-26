---
name: senior-review
description: Review code như một senior fullstack developer trước khi commit. Dùng sau khi sửa lỗi hoặc thêm tính năng, hoặc khi người dùng nhờ "review", "xem lại code". Soi diff về đúng/sai, dữ liệu người học, bảo mật, hiệu năng, PWA/iOS, khả năng bảo trì và tài liệu.
---

# Review như senior fullstack

Mục tiêu: tìm lỗi thật trước khi người học gặp, không phải liệt kê ý thích cá nhân. Mỗi phát hiện phải chỉ ra **file:dòng, tình huống cụ thể gây sai, và cách sửa**.

## Cách làm

1. Lấy phạm vi: `git diff` (chưa commit) hoặc `git diff main...HEAD` (cả nhánh). Đọc cả code xung quanh chỗ đổi, không chỉ dòng đổi.
2. Đi qua checklist bên dưới. Với mỗi nghi vấn, tự kiểm chứng (đọc code gọi tới, chạy test, thử trong Chrome headless) trước khi kết luận.
3. Sửa ngay các vấn đề rõ ràng; vấn đề cần người dùng quyết định thì nêu ra.
4. Báo cáo ngắn: đã sửa gì, còn rủi ro gì. Không có gì đáng nêu thì nói thẳng "không thấy vấn đề".

## Checklist

**Đúng/sai và trường hợp biên**
- Dữ liệu rỗng (chưa học buổi nào, bộ flashcard trống, chưa có hồ sơ), dữ liệu rất lớn, ngày qua nửa đêm/đổi múi giờ, chuyển cấp.
- Logic thuần nằm trong `src/lib/` hoặc `src/seoul/lib/` và có test trong `tests/unit/`; ngày truyền vào thay vì gọi `new Date()` bên trong.

**Dữ liệu người học (localStorage, không có backend)**
- Đổi cấu trúc khoá `kh_*` phải tương thích dữ liệu cũ (giá trị mặc định, chuyển đổi một lần), không làm mất tiến độ.
- Khoá mới: thêm vào `KEYS` và làm sạch trong `checkBackup` (`src/app/backup.js`), có test sao lưu ↔ khôi phục.

**Bảo mật**
- Chuỗi từ nội dung/người dùng chèn vào HTML phải qua `esc()` hoặc `textContent`; không `innerHTML` với dữ liệu chưa escape, không `eval`/`new Function`.
- Không thêm thư viện runtime, không gọi dịch vụ ngoài, không gửi dữ liệu người học đi đâu.

**Giao diện, PWA, thiết bị**
- Màn 360px không tràn ngang, chế độ tối đủ tương phản, vùng chạm ≥ 44px, có `aria-label` cho nút chỉ có biểu tượng.
- iOS: chế độ standalone (thêm vào màn hình chính, thanh trạng thái `black-translucent`) khác Safari thường: safe-area, thanh tab cố định, trang ngắn hơn màn hình, Web Speech cần thao tác người dùng.
- Chạy offline: tài nguyên mới phải được service worker (`public/sw.js`) cache được.
- Timer/animation/listener của màn hình được dọn bằng `onLeave`.

**Hiệu năng**
- Không parse lại giáo trình hay duyệt toàn bộ `kh_srs` trong vòng lặp nóng; không tạo lại DOM lớn mỗi giây.
- Nội dung từng cấp vẫn tải lười (chunk riêng) trong `npm run build`.

**Bảo trì và quy ước repo**
- Giao diện, chú thích, nội dung bằng tiếng Việt; tên ví dụ chung chung.
- Code mới theo cấu trúc sẵn có (`src/lib` thuần theo miền, `src/views` mỗi màn một file, game Seoul nằm gọn trong `src/seoul`, tầng dưới không import tầng trên: xem `docs/kien-truc.md`; route trong `src/app/router.js`); không trùng lặp hàm đã có (`esc`, `mdNode`, `say`, `toast`…).
- Bài tập đánh số có đáp án trong mục Đáp án của cấp.

**Tài liệu**
- Tính năng mới hoặc đổi hành vi: README.md (phần người học và cấu trúc), hướng dẫn sử dụng `content/huong-dan/huong-dan.md`, riêng Một năm ở Seoul là `content/huong-dan/seoul.md` (số liệu phải khớp code) và `docs/kien-truc.md`, `docs/kien-truc-seoul.md` (kiến trúc, khoá lưu trữ), CLAUDE.md nếu đổi thư mục hay quy tắc đã cập nhật chưa.
- Test và build: `npm test`, `npm run build` đều qua.
