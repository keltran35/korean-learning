# Đóng góp cho Hàn ngữ 30 phút

Cảm ơn bạn muốn góp sức. Có 3 kiểu đóng góp, từ dễ đến khó:

1. **Báo lỗi / góp ý**: mở một Issue, ghi rõ ngày học, thiết bị và trình duyệt.
2. **Sửa nội dung giáo trình**: chỉ cần sửa file Markdown trong `content/`, không cần biết code.
3. **Sửa giao diện, thêm tính năng**: sửa code trong `src/`.

## Quy trình chung

1. Fork repo, tạo nhánh mới (vd. `sua-ngay-12`, `them-giong-doc`).
2. Sửa, rồi chạy `npm test`. Test phải qua hết.
3. Mở Pull Request vào `main`, điền mẫu PR. GitHub Actions sẽ tự chạy test và build.

Chỉ sửa vài chữ trong giáo trình? Bạn có thể bấm nút ✏️ ngay trên GitHub để sửa file trong `content/` mà không cần cài gì.

## Sửa nội dung giáo trình

Mỗi file trong `content/` là một phần, sắp xếp theo tên file:

| File | Nội dung |
| --- | --- |
| `00-`…`02-` | Tài liệu đầu sách: Tổng quan, Lộ trình, Đề TOPIK |
| `10-`…`15-` | Các giai đoạn học, mỗi file 2 tuần |
| `20-`…`22-` | Tài liệu cuối sách: Ngân hàng câu hỏi, Công cụ phản xạ, Đáp án |

### Quy ước định dạng

```markdown
## Tuần 1–2: Tên giai đoạn          ← mở một giai đoạn (bắt buộc có "Tuần" và dấu ":")

Đoạn giới thiệu giai đoạn (dòng đầu hiện trong trang Lộ trình).

### Ngày 1 – Tên buổi                ← mở một buổi; dấu gạch giữa là "–" (en dash)
### Ngày 78–82 – Tên buổi           ← một mục kéo dài nhiều ngày

Nội dung bài giảng...

**Bài tập 1.1:** ...                ← đoạn mở đầu bằng **Bài tập**, **Áp dụng**
                                       hoặc **Bài kiểm tra** vào phần Bài tập
**Phản xạ:** ...                    ← vào phần Phản xạ
```

Mọi `## Tiêu đề` không bắt đầu bằng "Tuần" sẽ thành một mục trong tab **Tài liệu**.

**Để app tự tạo thẻ ôn và thẻ phản xạ**, viết từ/câu theo dạng `chữ Hàn (nghĩa tiếng Việt)`:

```markdown
- 어머니 (mẹ), 우유 (sữa)
- 밥 먹었어요? (Ăn cơm chưa?)
```

Phiên âm để trong ngoặc vuông có dấu `\`: `학교 \[학꾜\]`. App sẽ bỏ qua phần này khi lấy từ luyện viết.

### Nguyên tắc nội dung

- Ví dụ dùng tên và hoàn cảnh chung chung, không dùng thông tin thật của ai.
- Giải thích bằng tiếng Việt tự nhiên, ngắn gọn; ưu tiên mẹo dành riêng cho người Việt.
- Mỗi buổi vừa đủ khoảng 30 phút. Thêm nội dung thì cân nhắc bớt chỗ khác.
- Buổi nào cũng phải có phần bài tập: `**Bài tập <tuần>.<số>:**` (vd. `**Bài tập 3.2:**`, tuần 1–2 dùng `1.<ngày>`), `**Bài kiểm tra <tuần>.<số>:**`, hoặc `**Áp dụng:**` cho bài nói tự do.
- Bài có đánh số thì phải có một dòng đáp án cùng mã trong `content/22-dap-an.md` (bài đọc to ghi "tự so với audio", bài tự do ghi "Gợi ý: …"). App hiện đáp án ngay dưới bài, còn `npm test` báo lỗi nếu thiếu.
- Nội dung bạn đóng góp được phát hành theo CC BY-NC 4.0 (xem `LICENSE`).

## Sửa code

```bash
npm install
npm run dev      # mở http://localhost:5173, sửa code là trang tự tải lại
npm test
```

- **`src/lib/`** là logic thuần (không đụng DOM): đọc giáo trình, Markdown, Hangul, thứ tự nét. Thêm hoặc sửa gì ở đây thì thêm test trong `tests/lib.test.js`.
- **`src/views/`** mỗi file một màn hình. Màn hình gọi `enter(tab)` khi mở và `onLeave(fn)` để dọn timer/animation.
- **Thứ tự nét** nằm trong `src/lib/strokes.js`: mỗi chữ là danh sách nét theo đúng thứ tự viết, toạ độ trong ô 100×100. Test sẽ kiểm tra toạ độ hợp lệ.
- Giao diện phải dùng tốt ở màn hình 360px và cả chế độ tối.
- Không thêm thư viện nếu không thật cần: app nên nhẹ để tải nhanh và chạy offline.
- Mọi chuỗi lấy từ nội dung đều phải qua `esc()` hoặc `textContent` trước khi chèn vào trang.

## Phát hành

Merge vào `main` là tự deploy. Service worker ưu tiên tải bản mới khi có mạng, nên người dùng nhận bản mới ở lần mở kế tiếp. Nếu đổi cách cache trong `public/sw.js`, tăng tên `CACHE` (vd. `han-ngu-v1` → `han-ngu-v2`).
