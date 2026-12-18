# Hàn ngữ 30 phút

Ứng dụng web học tiếng Hàn sơ cấp, mỗi ngày 30 phút, lộ trình 12 tuần bám đề TOPIK I.

- 81 buổi học, mỗi buổi chia 5 phần: Ôn bài cũ → Bài giảng → Bài tập → Phản xạ → Flashcard
- Chạm vào chữ Hàn để nghe phát âm (giọng đọc có sẵn của máy)
- Luyện viết tay: tô theo mẫu, xem thứ tự nét bảng chữ cái Hangul, viết nhớ và chấm điểm
- Cài lên màn hình chính điện thoại như một app, dùng được khi không có mạng
- Tiến độ lưu trên chính thiết bị, không cần tài khoản

## Dành cho người học

**Cài lên điện thoại**
- iPhone (Safari): mở trang → nút Chia sẻ → *Thêm vào MH chính*.
- Android (Chrome): mở trang → menu ⋮ → *Cài đặt ứng dụng*.

**Không nghe thấy tiếng?** Máy cần có giọng đọc tiếng Hàn.
- iPhone: Settings › Accessibility › Spoken Content › Voices › Korean → tải *Yuna (Enhanced)*. Kiểm tra cả công tắc im lặng.
- Android: Cài đặt › Chuyển văn bản thành giọng nói › cài dữ liệu giọng Tiếng Hàn.

**Tiến độ được lưu thế nào**
- Lưu ngay trên trình duyệt của thiết bị (localStorage), không gửi đi đâu.
- Không đồng bộ giữa các máy. Trên iPhone, app ở màn hình chính và trang mở trong Safari lưu riêng nhau.
- Xoá dữ liệu trình duyệt hoặc gỡ app sẽ mất tiến độ.

## Dành cho người phát triển

Cần Node.js 20 trở lên.

```bash
npm install
npm run dev      # chạy thử tại http://localhost:5173
npm test         # kiểm tra nội dung giáo trình và code
npm run build    # build ra thư mục dist/
```

Muốn đóng góp? Đọc [CONTRIBUTING.md](CONTRIBUTING.md).

### Cấu trúc

```
content/          Giáo trình (Markdown): mỗi cấp một thư mục (cap-1-so-cap-1/…), tai-lieu/ dùng chung
src/
  lib/            Logic thuần, có test: đọc giáo trình, Markdown, Hangul, dữ liệu thứ tự nét
  ui/             Tiện ích giao diện: DOM, giọng đọc, vẽ canvas, khung app
  views/          Các màn hình: Hôm nay, Lộ trình, Buổi học, Luyện viết, Tài liệu
  router.js       Điều hướng theo #hash
  state.js        Tiến độ học (localStorage)
  main.js         Điểm khởi động
public/           manifest, service worker, icon (copy nguyên vào bản build)
tests/            Test bằng Vitest
```

### Đưa lên GitHub Pages

1. Đẩy code lên repo public trên GitHub (nhánh `main`).
2. Vào **Settings › Pages** → Source: chọn **GitHub Actions**.
3. Mỗi lần push lên `main`, workflow `.github/workflows/deploy.yml` sẽ chạy test, build và deploy.
   Trang chạy tại `https://<tên-tài-khoản>.github.io/<tên-repo>/`.

## Giấy phép

Mã nguồn: MIT. Nội dung giáo trình (thư mục `content/`): CC BY-NC 4.0. Xem [LICENSE](LICENSE).
