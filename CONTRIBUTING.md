# Đóng góp cho Hàn ngữ 30 phút

Cảm ơn bạn muốn góp sức. Có 3 kiểu đóng góp, từ dễ đến khó:

1. **Báo lỗi / góp ý**: mở một Issue, ghi rõ ngày học, thiết bị và trình duyệt.
2. **Sửa nội dung giáo trình**: chỉ cần sửa file Markdown trong `content/`, không cần biết code.
3. **Sửa giao diện, thêm tính năng**: sửa code trong `src/`.

## Quy trình chung

1. Fork repo, tạo nhánh mới (vd. `sua-ngay-12`, `them-giong-doc`).
2. Sửa, rồi chạy `npm test`. Test phải qua hết.
3. Mở Pull Request vào `main`, điền mẫu PR. GitHub Actions sẽ tự chạy test và build.
4. Chờ chủ repo duyệt. Pull Request chỉ được merge khi test qua **và** đã được chủ repo approve. Nội dung giáo trình cũng được duyệt như code.

Chỉ sửa vài chữ trong giáo trình? Bạn có thể bấm nút ✏️ ngay trên GitHub để sửa file trong `content/` mà không cần cài gì.

## Sửa nội dung giáo trình

Giáo trình chia theo cấp độ. Mỗi cấp là một thư mục trong `content/`, file trong thư mục được gộp theo thứ tự tên file:

| Thư mục | Nội dung |
| --- | --- |
| `cap-0-nhap-mon/` | Nhập môn: học bảng chữ cái, 2 tuần; `00-` Tổng quan, `10-` các buổi, `22-` Đáp án |
| `cap-1-so-cap-1/` | Sơ cấp 1 (TOPIK I cấp 1): `00-`, `01-` Tổng quan, Lộ trình; `10-`…`15-` các giai đoạn, mỗi file 2 tuần; `20-` Ngân hàng câu hỏi; `22-` Đáp án; `30-`…`36-` bài đào sâu 7 kỹ năng |
| `cap-2-so-cap-2/` | Sơ cấp 2 (TOPIK I cấp 2), 84 buổi: `00-`, `01-` Tổng quan, Lộ trình; `10-` trở đi các giai đoạn, mỗi file 2 tuần; `22-` Đáp án; `30-`…`36-` bài đào sâu kỹ năng |
| `cap-3-trung-cap-1/` | Trung cấp 1 (TOPIK II cấp 3), 84 buổi, cấu trúc như Sơ cấp 2 |
| `cap-4-trung-cap-2/` | Trung cấp 2 (TOPIK II cấp 4), 84 buổi, cấu trúc như Sơ cấp 2 |
| `tai-lieu/` | Tài liệu dùng chung mọi cấp: Đề TOPIK, Công cụ phản xạ |
| `xep-lop/` | Ngân hàng câu hỏi bài test xếp lớp (quy ước soạn câu ghi ngay đầu file) |
| `thi-thu/` | Đề thi thử TOPIK, mỗi file một đề (xem mục *Đề thi thử* bên dưới) |
| `huong-dan/` | Hướng dẫn cho người học: `huong-dan.md` cả app (`#huong-dan`), `seoul.md` game Một năm ở Seoul (`#huong-dan-seoul`); sửa khi app thêm hoặc đổi tính năng |

Danh sách cấp (tên, mô tả, tên thư mục) nằm trong `src/lib/course/levels.js`. Trong mỗi cấp, số `Ngày N` đếm lại từ 1. Cấp nào cũng phải có một mục `## Đáp án …` riêng.

### Quy ước định dạng

```markdown
## Tuần 1–2: Tên giai đoạn          ← mở một giai đoạn (bắt buộc có "Tuần" và dấu ":")

Đoạn giới thiệu giai đoạn (dòng đầu hiện trong trang Lộ trình).

### Ngày 1 – Tên buổi                ← mở một buổi; dấu gạch giữa là "–" (en dash)
### Ngày 78–82 – Tên buổi           ← một mục kéo dài nhiều ngày
Kỹ năng: Ngữ pháp, Nói              ← tuỳ chọn, ngay dưới tiêu đề buổi; chọn trong:
                                       Phát âm, Từ vựng, Ngữ pháp, Nghe, Đọc, Nói, Viết

Nội dung bài giảng...

**Bài tập 1.1:** ...                ← đoạn mở đầu bằng **Bài tập**, **Áp dụng**
                                       hoặc **Bài kiểm tra** vào phần Bài tập
**Phản xạ:** ...                    ← vào phần Phản xạ
```

**Bài đào sâu kỹ năng** (mỗi kỹ năng một file, vd. `33-ky-nang-nghe.md`):

```markdown
## Kỹ năng: Nghe                     ← tên kỹ năng đúng như trong danh sách 7 kỹ năng

### Bài 3 – Nghe một ngày            ← đánh số từ 1 trong mỗi kỹ năng
Sau ngày: 35                         ← bắt buộc: bài được xếp ngay sau buổi Ngày 35,
                                       chỉ dùng kiến thức đã học đến buổi đó

**Bài tập Nghe 3:** ...              ← mã bài tập = tên kỹ năng + số bài, đáp án cùng mã

🔊 Đoạn 1: 저는 아침에 커피를 마셔요.   ← đoạn nghe: app hiện nút Nghe, giấu chữ tới khi bấm "Xem chữ";
                                       chỉ đọc phần tiếng Hàn (bỏ nhãn "Đoạn 1:", vai 남자:/여자:, chú thích trong ngoặc)
```

Người học chọn kỹ năng nào thì bài của kỹ năng đó mới xuất hiện trong lộ trình.

Mọi `## Tiêu đề` không bắt đầu bằng "Tuần" (hoặc "Kỹ năng:") sẽ thành một mục trong tab **Tài liệu**: tài liệu riêng của cấp hiện trước, tài liệu dùng chung (`tai-lieu/`) hiện sau.

**Để app tự tạo thẻ ôn và thẻ phản xạ**, viết từ/câu theo dạng `chữ Hàn (nghĩa tiếng Việt)`:

```markdown
- 어머니 (mẹ), 우유 (sữa)
- 밥 먹었어요? (Ăn cơm chưa?)
```

Trong ngoặc chỉ ghi nghĩa, không ghi chú (sai: `즐거웠어요 (bất quy tắc ㅂ)`). Mẫu câu có chỗ trống (`\_\_에서 왔습니다 (Tôi đến từ \_\_)`, `(으)세요`, `아/어서`) không thành thẻ.

Phiên âm để trong ngoặc vuông có dấu `\`: `학교 \[학꾜\]`. App sẽ bỏ qua phần này khi lấy từ luyện viết.

### Nguyên tắc nội dung

- Ví dụ dùng tên và hoàn cảnh chung chung, không dùng thông tin thật của ai.
- Giải thích bằng tiếng Việt tự nhiên, ngắn gọn; ưu tiên mẹo dành riêng cho người Việt.
- Trình bày dễ đọc trên điện thoại: quy tắc có nhiều trường hợp thì viết thành bảng hoặc mỗi trường hợp một dòng, không dồn nhiều vế nối bằng `;` và `→` vào một dòng. Nên nói thêm vì sao có quy tắc đó và một mẹo nhớ ngắn. Cách viết sai thì gạch bỏ bằng `~~...~~`.
- Phần bài tập cũng vậy: mỗi câu (1), (2)… một dòng `- (1) …`; câu có nhiều câu tiếng Hàn con (để chuyển, dịch, đọc) thì mỗi câu con một dòng thụt vào `  - …` (danh sách chỉ lồng được 1 cấp). Không chèn dòng trống trong khối bài tập.
- Mỗi buổi vừa đủ khoảng 30 phút. Thêm nội dung thì cân nhắc bớt chỗ khác.
- Buổi nào cũng phải có phần bài tập: `**Bài tập <tuần>.<số>:**` (vd. `**Bài tập 3.2:**`, tuần 1–2 dùng `1.<ngày>`), `**Bài kiểm tra <tuần>.<số>:**`, hoặc `**Áp dụng:**` cho bài nói tự do.
- Bài chia động từ viết `**Bài tập 5.1:** Chia sang 아요/어요: 가다, 오다.` (đáp án: `가요, 와요`, đúng thứ tự) hoặc từng dòng `- (1) 김치가 맵다` (đáp án: `(1) 김치가 매워요.`) thì app tự cho gõ và chấm.
- Bài có đánh số thì phải có một dòng đáp án cùng mã trong mục Đáp án của cấp đó (vd. `content/cap-1-so-cap-1/22-dap-an.md`) (bài đọc to ghi "tự so với audio", bài tự do ghi "Gợi ý: …"). App hiện đáp án ngay dưới bài, còn `npm test` báo lỗi nếu thiếu.
- Câu trắc nghiệm viết 4 lựa chọn trên 4 dòng liền nhau bắt đầu bằng `①` `②` `③` `④` (hoặc cả 4 trên cùng dòng với đề), dòng đề ghi `Câu N:`. Trong ô đáp án ghi `Câu N: ②` cho từng câu: app dùng chỗ này để biến lựa chọn thành nút bấm và chấm ngay, `npm test` báo lỗi nếu không tìm được đáp án của câu nào.
- Nội dung bạn đóng góp được phát hành theo CC BY-NC 4.0 (xem `LICENSE`).

### Thế giới ảo "Một năm ở Seoul" (`content/the-gioi/`)

Mỗi cảnh là một mục `## Cảnh:`; app gộp các file theo thứ tự tên. Người chơi gặp cảnh khi chạm vào nhân vật trong khu phố, hoặc mở hộp thư ở bàn làm việc trong công ty (vị trí người, cửa, kệ, bàn nằm trong `MAP` của `src/seoul/lib/map.js`). Mỗi nhân vật/bàn có danh sách `scenes`; cảnh mới phải được thêm vào danh sách của đúng chỗ (test báo nếu cảnh không nằm ở đâu). Nhân vật có `hours` chỉ có mặt trong khung giờ đó (vd. Minji ra quán ăn lúc 12:00–13:00).

```
## Cảnh: ca-phe – Mua cà phê trước giờ làm
Khung: Sáng · Nơi: ca-phe · Người: nv-cafe · Mở sau: 45 · Việc: Mua một ly cà phê mang đi

* Lời dẫn bằng tiếng Việt (in nghiêng giữa màn hình).
> nv-cafe: 어서 오세요. 주문하시겠어요? = Xin mời. Anh/chị gọi món ạ?
+ 아이스 아메리카노 한 잔 주세요. = Cho tôi một ly americano đá.
  Chấp nhận: 아이스 아메리카노 주세요 / 아메리카노 한 잔 주세요
~ 아이스 아메리카노 줘. = Đưa americano đá đây. | 줘 là 반말, nói với nhân viên nghe cộc lốc. Dùng 주세요.
- 아이스 아메리카노 일 잔 주세요. = (sai cách đếm) | Đếm ly dùng số thuần Hàn: 한 잔.
```

- `Khung`: Sáng (trước 12:00), Trưa (12:00–13:00), Chiều (13:00–18:00) hoặc Tối; cảnh chỉ diễn ra trong buổi đó và hiện trong menu Việc hôm nay theo buổi. `Nơi` là mã bản đồ trong `MAP` (`src/seoul/lib/map.js`) hoặc nền cũ `PLACES` (`src/seoul/art/backdrops.js`), `Người` là mã trong `PEOPLE` (`src/seoul/art/people.js`); thêm nơi hay nhân vật mới thì vẽ thêm ở đó. `Nơi: nha-moi` là căn phòng người chơi đã chọn ở Mùa 2 (`phong-gan` hoặc `phong-re`); người tới phòng cần thêm mã cảnh vào cả `scenes` lẫn `khi` trong `MAP`. `Mở sau`: số buổi dạy ngữ pháp cảnh cần dùng, tính theo `Cấp` (không ghi `Cấp` là Sơ cấp 1; cảnh cho cấp cao hơn ghi `Cấp: Sơ cấp 2`, `Cấp: Trung cấp 1`…). Tuỳ chọn: `Cần thân: minji 2` (mở khi đủ độ thân), `Ngày: cuối tuần` hoặc `Ngày: cả tuần` (mặc định chỉ ngày thường; cảnh mở cửa cửa hàng tiện lợi, quán cà phê phải là `cả tuần`), `Kiểu: tin nhắn` hoặc `Kiểu: email` (cảnh đọc trên máy tính ở bàn làm việc, phải nằm trong `scenes` của bàn `ban`).
- Việc và sự kiện: `Tùy chọn: có` (việc không bắt buộc, dấu ☆), `Một lần: có` (chơi xong là không gặp lại), `Cần cờ: <mã>` (chỉ mở khi cảnh `<mã>` đã từng chơi, hoặc sự kiện `giup-nhom` là đã ở lại làm thêm, `cho-dua` là đã mua đồ ở chợ về cho bà Kim, `dung-gio-3` là đi làm đúng giờ 3 ngày liền). `Thời tiết: trời quang, tuyết` (chỉ diễn ra những ngày như vậy; ghi `trời quang`, `mưa`, `tuyết`). `Mới đây: <mã> / <mã>` (chỉ mở 1–3 ngày sau khi một trong các chuyện đó xảy ra, mỗi lần xảy ra chỉ nhắc một lần; mã là mã cảnh, sự kiện ở trên, hoặc `xem-phim`, `an-mi`, `cuoi-tuan`: có chơi hôm cuối tuần). Cảnh có `Cần cờ`, `Một lần` hoặc `Mới đây` không hiện trong mục 🔒 Sắp mở. Ví dụ ở `content/the-gioi/05-su-kien.md`.
- Bản rút gọn cho người học Nhập môn: thêm `Cấp: Nhập môn · Thay cho: <mã cảnh Sơ cấp 1 cùng chỗ>` (vd. `content/the-gioi/03-nhap-mon.md`). Khi đó `Mở sau` là số buổi **Nhập môn**, câu `+` chỉ dùng câu đã học ở Nhập môn (안녕하세요, 감사합니다, 네, 아니요, 미안해요, 안녕히 가세요, 저는 … 이에요), cảnh trả tiền ghi giá bằng `{giá-số}` vì chưa học đọc số.
- Sau mỗi câu `>` cần người chơi đáp: đúng một câu `+` (hay nhất), thêm ít nhất một câu `~` (hiểu được nhưng chưa hợp, thường là sai mức lịch sự) hoặc `-` (sai, người kia không hiểu). Câu `~` và `-` bắt buộc có ghi chú sau `|` giải thích vì sao. Câu `>` không có câu đáp nào thì chỉ để nghe rồi bấm Tiếp.
- `Chấp nhận:` liệt kê cách nói khác cũng đúng khi người chơi tự gõ hoặc nói (ngăn cách bằng ` / `).
- Câu `+` nên chỉ dùng ngữ pháp đã học tới buổi `Mở sau`.
- Người chơi tự đặt tên, nên không viết thẳng tên mà dùng chỗ điền: `{tên}` (tên Hàn), `{tên-vi}` (tên Việt), `{tên+이에요}` và `{tên+이야}` (tự chọn 이에요/예요, 이야/야 theo patchim). Ở quầy: `{giá}` (tổng tiền đọc bằng chữ Hàn), `{giá-số}` (bằng số), `{hàng}` / `{hàng-vi}` (các món trong giỏ).
- Dòng `! tra-tien` mở ví để người chơi tự đếm tiền mặt trả (cảnh có dòng này phải có `{giá}`; giá là món đầu tiên trong `## Hàng:` của nơi đó nếu không có giỏ hàng). Dòng `! in` gửi tài liệu ra máy in: thêm việc lấy tài liệu ở máy in rồi đưa trưởng nhóm. Dòng `! hen` hiện các giờ để người chơi chọn giờ hẹn.
- Cuối tuần (`content/the-gioi/07-cuoi-tuan.md`, `08-song-han.md`): cảnh ở công viên, chợ, rạp phim, sông Hàn phải ghi `Ngày: cuối tuần`. Tin nhắn trên điện thoại nằm trong `PHONE` (`src/seoul/lib/map.js`). Chỗ điền riêng: `{đếm}`, `{đếm-sai}`, `{đếm-vi}` (giỏ có số lượng), `{giá-bớt}`, `{giá-bớt-số}` (giá đã bớt), `{món}`, `{món-vi}`, và cho vé phim `{phim}`, `{phim-vi}`, `{giờ}`, `{giờ-số}`, `{phòng}`, `{phòng-số}`, `{ghế}`, `{ghế-số}`. Code chỉ điền chúng ở đúng cảnh cần (cho-mua, ba-kim-nho-cho, an-vat, mua-ve). `{chuyện}`, `{chuyện-vi}`, `{chuyện-trống}`, `{chuyện-sai}` là việc người chơi đã làm cuối tuần rồi (câu mẫu trong `STORIES`, `src/seoul/lib/weekend.js`), dùng trong cảnh gặp người ở bản đồ.
- `npm test` báo lỗi nếu cảnh sai định dạng, thiếu ghi chú, dùng nơi/nhân vật chưa có hình, chỗ điền hay hành động lạ.

**Cốt truyện** (`content/the-gioi/09-cot-truyen.md`, Mùa 2 ở `10-mua-2.md` và `11-mua-2-tiep.md`): mỗi chương mở bằng `## Chương: 1 – Tên`, đoạn văn ngay dưới là lời mở chương, dòng `Kết: …` là lời kết. Cảnh truyện là cảnh thường có thêm `Chương: 1` ở dòng thông tin (tự hiểu là một lần và tùy chọn) và dòng riêng `Nhật ký: …` (một câu tiếng Việt ngôi "tôi", hiện trong Sổ hành trình). Truyện đi theo thứ tự trong file, mỗi ngày một cảnh. Rẽ nhánh: sau câu `>` viết từ hai dòng `? chon-<mã>: 한국어 = nghĩa` thay cho câu đáp; cảnh của nhánh ghi `Cần cờ: chon-<mã>`. Chương của Mùa 2 đánh số tiếp từ 7 (game hiện là "Mùa 2 · Chương 1"); người học có thể chơi Mùa 2 trước khi xong Mùa 1 nên đừng nhắc chuyện Mùa 1 như thể ai cũng đã chơi. Mã cảnh truyện đặt ở đầu danh sách `scenes` của nhân vật trong `MAP`.

Lời chào khi không còn chuyện gì để nói nằm ở mục `## Lời chào: <người>` (`content/the-gioi/06-loi-chao.md`): dòng `- 한국어 = nghĩa` là câu thường (mỗi người cần ít nhất một câu), dòng `- <mã>: 한국어 = nghĩa` chỉ nói 1–3 ngày sau khi cảnh `<mã>` (hoặc `giup-nhom`) xảy ra, nên đừng viết "hôm qua". Mã `quang`, `mua`, `tuyet` là thời tiết: câu đó chỉ nói vào ngày trời quang, mưa hoặc tuyết rơi. Trong cảnh và câu thường đừng khen hay chê thời tiết, vì hôm đó trời có thể đang mưa.

Hàng bày trong cửa hàng và trên bảng menu nằm ở mục `## Hàng: <nơi>`, mỗi dòng `- 우유 = Sữa · 1.500 · tu-lanh` (chữ Hàn = nghĩa · giá won, bội của 100 · kệ). Kệ phải có trên bản đồ (`shelf` của điểm chạm, hoặc `look` cho bảng menu). Thêm `· mượn` ở cuối dòng nếu tên món là từ mượn (콜라, 바나나…): người học Nhập môn chỉ nhận danh sách mua từ các món này. Danh sách mua mỗi sáng lấy ngẫu nhiên 2 món của cửa hàng tiện lợi. Mục `## Hàng: quan-an` là bảng menu quán ăn trưa. `## Hàng: cho` có kệ `trai-cay`, `rau` (bán theo 개) và `an-vat`; thêm `· tuyết` cuối dòng thì món chỉ bán ngày tuyết rơi; `## Hàng: song-han` là mì và trứng (bán chung một phần); `## Hàng: rap-phim` có `ve` (tên phim, giá vé) và `bap` (bỏng ngô, nước). Đổi tên phim thì sửa cả bảng giờ chiếu vẽ trong `src/seoul/3d/places.js` và `src/seoul/art/map-art.js`.

### Đề thi thử (`content/thi-thu/`)

Mỗi đề một file, tên file là mã đề, khai báo trong `EXAMS` của `src/lib/course/exam.js` (số phút, số câu mỗi phần, mốc cấp). Tự soạn câu mới theo cấu trúc TOPIK, **không chép đề thật**.

```
## Phần: Nghe                          ← rồi tới "## Phần: Đọc"
### [1~4] 다음을 듣고 … = Câu lệnh tiếng Việt
**Câu 1:**
🔊 남자: 학생이에요?                      ← 남자/여자 để đổi giọng; mỗi lượt lời một dòng
① 네, 학생이에요. ② … ③ … ④ …
Đáp án: ① | Giải thích bằng tiếng Việt.

### [49~50] 다음을 읽고 … = Đọc đoạn sau rồi trả lời 2 câu hỏi.
> Đoạn đọc chung đặt trước câu đầu tiên thì dùng cho cả nhóm (đoạn nghe 🔊 cũng vậy)
**Câu 49:** Câu hỏi riêng của câu này
```

- Phần Nghe cần dòng `🔊`, phần Đọc cần dòng `>`. Số câu liền nhau từ phần Nghe sang phần Đọc. Chỗ được hỏi tới thì in đậm `**…**`.
- Bốn lựa chọn khác nhau, chỉ một câu đúng, đáp án rải đều ①–④ (test báo lỗi khi một ký hiệu chiếm từ 35%).
- Đề đã phát hành thì không đổi thứ tự câu hay lựa chọn: bài đã nộp của người học lưu theo số câu và vị trí lựa chọn.

## Sửa code

```bash
npm install
npm run dev      # mở http://localhost:5173, sửa code là trang tự tải lại
npm test
```

- **`src/lib/`** là logic thuần (không đụng DOM), chia theo miền: `course/` giáo trình, `korean/` tiếng Hàn, `progress/` ôn thẻ và nhật ký, `games/` mini-game. Thêm hoặc sửa gì ở đây thì thêm test vào file cùng miền trong `tests/unit/`.
- **`src/seoul/`** là game Một năm ở Seoul: `lib/` logic thuần, `art/` hình SVG, `3d/` hình three.js, `view/` màn chơi. Chi tiết ở [docs/kien-truc-seoul.md](docs/kien-truc-seoul.md).
- **`src/views/`** mỗi file một màn hình, xếp theo tab: `learn/`, `practice/`, `me/`. Màn hình gọi `enter(tab)` khi mở và `onLeave(fn)` để dọn timer/animation.
- **Thứ tự nét** nằm trong `src/lib/korean/strokes.js`: mỗi chữ là danh sách nét theo đúng thứ tự viết, toạ độ trong ô 100×100. Test sẽ kiểm tra toạ độ hợp lệ.
- Giao diện phải dùng tốt ở màn hình 360px và cả chế độ tối.
- Không thêm thư viện nếu không thật cần: app nên nhẹ để tải nhanh và chạy offline. Ngoại lệ duy nhất là three.js, chỉ tải khi mở Một năm ở Seoul.
- Mọi chuỗi lấy từ nội dung đều phải qua `esc()` hoặc `textContent` trước khi chèn vào trang.

## Phát hành

Pull Request được duyệt và merge vào `main` là tự deploy. Service worker ưu tiên tải bản mới khi có mạng, nên người dùng nhận bản mới ở lần mở kế tiếp. Nếu đổi cách cache trong `public/sw.js`, tăng tên `CACHE` (vd. `han-ngu-v1` → `han-ngu-v2`).
