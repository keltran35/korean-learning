---
name: fix-bug
description: Quy trình sửa lỗi của repo này. Dùng khi người dùng báo lỗi, bug, "bị lỗi", "không hiện", "check giúp", hoặc nhờ sửa một hành vi sai. Sửa trên nhánh `test`, review như senior, chạy test/build, rồi commit và push vào `test` (không push thẳng `main`).
---

# Sửa lỗi

Chỉ bản sửa lỗi mới đi vào nhánh `test`; tính năng mới viết thẳng trên `main`, không dùng skill này. Nhánh `main` chỉ nhận thay đổi qua pull request `test → main` do chủ repo duyệt; GitHub Pages chỉ deploy khi `main` thay đổi.

## Các bước

1. **Chuẩn bị nhánh**
   - `git status` phải sạch; có thay đổi dở dang thì hỏi người dùng trước.
   - `git switch test`, rồi `git fetch origin` và `git merge --ff-only origin/main` nếu `main` có commit mới hơn (không được thì báo người dùng, không tự rebase/force).
2. **Tìm nguyên nhân, không đoán**
   - Đọc code liên quan, tìm điều kiện làm lỗi xảy ra (thiết bị, chế độ PWA standalone hay trình duyệt, dữ liệu localStorage, cấp độ…).
   - Tái hiện được thì tái hiện (test Vitest cho logic `src/lib/`, Chrome headless cho giao diện). Không tái hiện được (vd. chỉ có trên iPhone thật) thì nói rõ đây là giả thuyết.
3. **Sửa tối thiểu, đúng chỗ.** Lỗi logic trong `src/lib/` hoặc `src/seoul/lib/` thì thêm test chặn tái diễn vào file cùng miền trong `tests/unit/` hoặc `tests/content.test.js`.
4. **Kiểm tra**: `npm test` và `npm run build` phải qua; lỗi giao diện thì kiểm tra cả màn 360px và chế độ tối.
5. **Review**: chạy skill `senior-review` trên diff, sửa các vấn đề nó tìm ra.
6. **Tài liệu**: lỗi làm thay đổi cách dùng hoặc giới hạn đã biết thì cập nhật README.md / CLAUDE.md.
7. **Commit và push**
   - Commit message tiếng Việt: dòng đầu nêu lỗi đã sửa, thân nêu nguyên nhân. Kết thúc bằng dòng attribution theo hướng dẫn hệ thống.
   - `git push origin test`. Không push `main`, không `--force`, không bỏ qua hook.
8. **Quay lại `main`** sau khi push (`git switch main`) để việc tiếp theo không vô tình nằm trên `test`.
9. **Báo cáo** cho người dùng (tiếng Việt): nguyên nhân, cách sửa, đã kiểm tra gì và chưa kiểm tra được gì; nhắc mở PR tại `https://github.com/keltran35/korean-learning/pull/new/test` để đưa vào `main` (bản sửa chỉ lên trang sau khi merge).
