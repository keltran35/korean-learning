# CLAUDE.md

Ứng dụng web học tiếng Hàn (PWA) theo cấp độ từ Nhập môn tới Trung cấp (TOPIK I–II), người học và người đóng góp là người Việt.

## Lệnh

- `npm run dev`: chạy thử tại http://localhost:5173
- `npm test`: Vitest, kiểm tra cả nội dung `content/` lẫn logic `src/lib/`. Chạy sau mọi thay đổi.
- `npm run build`: build ra `dist/`. CI (`.github/workflows/deploy.yml`) chạy test + build, deploy lên GitHub Pages khi push `main`.

## Kiến trúc

- `content/<cấp>/*.md`: giáo trình từng cấp (danh sách cấp trong `src/lib/levels.js`), mỗi cấp tải riêng (lazy) và có mục Đáp án riêng; `content/tai-lieu/`: tài liệu dùng chung. Gộp theo thứ tự tên file (`src/content.js`). `## Tuần …: Tên` mở giai đoạn, `### Ngày N – Tên` mở buổi (N đếm lại từ 1 mỗi cấp), `## …` khác là tài liệu tham khảo. Quy ước đầy đủ trong CONTRIBUTING.md.
- `src/lib/`: logic thuần, không đụng DOM, có test trong `tests/lib.test.js`. `course.js` parse giáo trình và chia 5 phần của buổi học (`PLAN`); `levels.js` định nghĩa cấp, kỹ năng, mã buổi (`cap-1:15`, URL `#day-cap-1-15`); `strokes.js` chứa thứ tự nét Hangul (ô 100×100).
- `src/views/`: mỗi màn hình một file; gọi `enter(tab)` khi mở, `onLeave(fn)` để dọn timer/animation. `panels.js` vẽ nội dung 5 phần của buổi học.
- `src/router.js`: điều hướng theo `#hash`, tự bắt click link nội bộ (không chỉ dựa vào `hashchange`, vì một số webview chặn).
- `src/state.js`: tiến độ lưu localStorage (`kh_profile` = { level, skills, minutes }, `kh_done` = mã buổi, `kh_ok`, `kh_slow`, `kh_srs` = bộ thẻ ôn theo chữ Hàn, `kh_log` = nhật ký theo ngày { m phút, c lượt chấm thẻ, n thẻ mới, d buổi xong }, `kh_backup` = lần sao lưu gần nhất, `kh_game` = kỷ lục game, ngày xong thử thách, điểm tích lũy `xp`, điểm còn tiêu `coins`, số đóng băng chuỗi `freezes`); tự chuyển `kh_done` dạng số cũ sang mã buổi, người dùng cũ được tạo hồ sơ mặc định. Chưa có hồ sơ thì router đưa về `#start`. Không có backend.
- `src/lib/plan.js`: `planFor(phút)` co giãn 5 phần buổi học (15/30/45), `buildPath` xen bài đào sâu của kỹ năng đã chọn vào ngay sau buổi `Sau ngày: N`.
- Bài đào sâu kỹ năng: `## Kỹ năng: X` + `### Bài N – Tên` trong thư mục cấp (`30-`…`36-ky-nang-*.md`), parse thành `course.tracks`; mã `cap-1:nghe-3`, URL `#day-cap-1-nghe-3`, mã bài tập `Nghe 3`. Đoạn `🔊 …` thành nút nghe giấu chữ (`mdNode` trong `src/ui/dom.js`).
- `src/lib/srs.js`: lịch ôn thẻ kiểu SM-2 rút gọn (4 mức Quên/Khó/Nhớ/Dễ), ngày dạng `YYYY-MM-DD` truyền vào để test; `src/lib/stats.js`: nhật ký, chuỗi ngày học. Thẻ lấy từ cặp `chữ Hàn (nghĩa)` của buổi (`cardsOf`), tự thêm khi bấm Hoàn thành; `src/ui/reviewer.js` là lượt ôn dùng chung cho tab Flashcard (`#review`) và phần Ôn bài cũ. Đồng hồ buổi học ghi số phút thật đã chạy vào `kh_log`.
- `src/lib/backup.js`: sao lưu/chuyển máy, đóng gói các khoá `KEYS` thành file JSON hoặc mã `KH1.` (nén deflate bằng `CompressionStream`, base64url); `checkBackup` làm sạch và từ chối dữ liệu lạ. Thêm khoá tiến độ mới thì thêm vào `KEYS` và kiểm tra trong `checkBackup`. Giao diện ở `src/views/backup.js` (tab Tôi, `#me-sao-luu`, và màn chọn cấp lần đầu).
- `src/lib/conjugate.js`: chia động từ/tính từ (`conjugate(từ, dạng)`: hiện tại 아요/어요, quá khứ, 습니다, (으)세요; bất quy tắc ㅂ ㄷ ㅅ ㅎ ghi sẵn trong `VERBS`, 하다/르/ㄹ/ㅡ tự nhận), `mistakes` sinh lỗi hay gặp làm lựa chọn sai (bỏ các dạng vẫn đúng trong `variants`), `verbScope(cấp, đã xong?)` mở dạng và loại bất quy tắc theo tiến độ (Sơ cấp 1: buổi 29, 33, 51; từ Sơ cấp 2 đủ cả). Game ⚡ Chia động từ (`verbQuestions` trong games.js) dùng phạm vi này qua `conjScope()` của state.
- `src/lib/dictation.js`: game 📝 Nghe chép (`compare` so bài gõ với đáp án theo LCS âm tiết, bỏ khoảng trắng/dấu câu; `dictationPoints`), câu lấy từ kho đã học qua `dictationItems` trong games.js; cần TTS (`say(text, slow)`).
- `src/lib/search.js` + `src/views/lookup.js`: Tra cứu (`#tra-cuu`: `searchWords`, `searchItems`, bỏ dấu tiếng Việt bằng `fold`, giữ nguyên vị trí ký tự để cắt đoạn trích) và Sổ tay ngữ pháp (`#so-tay`, `grammarList`: buổi có kỹ năng Ngữ pháp trừ buổi ôn + bài đào sâu Ngữ pháp). Nạp giáo trình mọi cấp (lazy, cache trong module); bài cấp đang học là link buổi, cấp khác mở `<details>` đọc tại chỗ.
- `src/lib/games.js`: mini-game của tab Luyện tập (`#practice`, `src/views/practice.js`; màn chơi `#game-<mã>`, `src/views/game.js`): tạo câu hỏi, đọc số Hán-Hàn (`sino`), điểm, điều kiện mở khoá game (`lockReason`; state bọc thành `gameLock`, thêm điều kiện Nghe chép cần Web Speech), thử thách hôm nay (`dailyGame`, chỉ chọn game chơi được; state gọi qua `todayGame`). Kho từ là `learnedCards()` trong state (flashcard + buổi đã xong); từ trả lời sai được hẹn ôn hôm nay (`reviewSoon`), thời gian chơi cộng vào `kh_log`. Điểm game cộng vào `xp` (danh hiệu `rankOf`, không giảm) và `coins` (đổi lấy đóng băng chuỗi `buyFreeze`); khi mở app `useFreezes` tự đánh dấu ngày quên học là `f: 1` trong `kh_log` nếu đủ đóng băng, `streak` coi ngày đó là nối chuỗi nhưng không đếm. Luyện viết (`#write`) nằm trong tab Luyện tập.
- `src/lib/mcq.js`: bài tập tự chấm. `splitMcq` tách câu trắc nghiệm ①②③④ khỏi Markdown phần Bài tập, `mcqKeys` tìm đáp án đúng trong ô đáp án (theo "Câu N: ②", không có số câu thì theo thứ tự ký hiệu); tìm được thì `panels.js` vẽ lựa chọn thành nút chấm ngay, không thì hiện bài như cũ. Không lưu kết quả. Chọn sai thì `mcqWords` lấy tối đa 3 thẻ (từ `cardsOf` của bài hoặc `kh_srs`, ≤ 10 âm tiết) có trong vài dòng đề + đáp án đúng + lựa chọn đã chọn, `reviewWrong` (state) thêm thẻ mới / hẹn ôn hôm nay.
- `src/lib/answers.js`: trình bày đáp án. `answerMd` tách một ô đáp án dài thành từng dòng theo "Câu N", "1.", "(1)", "a)", "㉠" (số phải tăng liên tiếp) và "; ② …", dùng cho "Xem đáp án" trong buổi học (`answersBlockMd`) và trang Đáp án ở tab Tài liệu (`answerPageMd`, chỉ đổi bảng `| Bài | Đáp án |`). File đáp án giữ nguyên dạng bảng. `src/lib/markdown.js` hỗ trợ danh sách lồng 1 cấp (dòng thụt `  - `).
- `src/lib/support.js` + `src/views/support.js`: báo lỗi/góp ý gửi thẳng vào Google Form bằng `fetch` `no-cors` (cấu hình `FEEDBACK`, lấy từ link điền sẵn của form bằng `fromPrefill`; chưa cấu hình thì mở issue GitHub điền sẵn), kèm phiên bản `__APP_VERSION__` từ `vite.config.js` và thông tin máy nếu người học đồng ý, không kèm tiến độ; và "Mời chủ sốp ly cà phê" ở tab Tôi (`#me-gop-y`, `#me-moi-cafe`). Thông tin nhận ủng hộ điền trong `DONATE`; để trống thì phần mời cà phê tự ẩn.
- `content/huong-dan/huong-dan.md`: hướng dẫn sử dụng cho người học, gói sẵn vào app (`src/views/guide.js`, `#huong-dan`, mở được cả khi chưa có hồ sơ; mục lục lấy từ các dòng `## `). Test trong `tests/content.test.js` bắt buộc hướng dẫn nhắc đủ 5 tab, mọi game và 5 phần của buổi học.
- `src/lib/quiz.js` + `content/xep-lop/xep-lop.md`: bài test xếp lớp (`#test`, `src/views/test.js`). Nhóm `### Tên (cap-N)` kiểm tra cấp N, làm từ dễ lên và dừng ở nhóm đầu tiên đúng dưới 60%; cấp đề xuất chưa có nội dung thì lùi về cấp gần nhất đã có. `#test` và `#start-cap-N` (chọn sẵn cấp) mở được cả khi chưa có hồ sơ.
- `public/sw.js`: service worker, network-first cho app, cache-first cho `assets/` có hash và Google Fonts.

## Quy tắc

- Giao diện, chú thích code và nội dung viết bằng tiếng Việt.
- Không thêm thư viện runtime trừ khi thật cần; app phải nhẹ và chạy offline.
- Chuỗi từ nội dung chèn vào HTML phải qua `esc()` hoặc `textContent`.
- Phải dùng tốt ở màn hình 360px và chế độ tối; giọng đọc dùng Web Speech API (`ko-KR`).
- Ví dụ trong giáo trình dùng tên chung chung (vd. "Lan"), không dùng thông tin cá nhân thật.
- Thêm bài tập có đánh số thì thêm đáp án cùng mã vào mục Đáp án của cấp đó (vd. `content/cap-1-so-cap-1/22-dap-an.md`).

## Quy trình làm việc

- **Nhánh**: tính năng mới viết thẳng trên `main`. Chỉ khi sửa lỗi mới chuyển sang nhánh `test`: dùng skill `fix-bug` (`.claude/skills/fix-bug/`), commit và push vào `test`, đưa vào `main` bằng pull request `test → main` do chủ repo duyệt.
- **Trước khi commit** (sửa lỗi hay tính năng): chạy skill `senior-review` (`.claude/skills/senior-review/`) trên diff, sửa các vấn đề tìm được.
- **Thêm hoặc đổi tính năng**: cập nhật README.md (phần giới thiệu, hướng dẫn người học, cấu trúc), hướng dẫn sử dụng `content/huong-dan/huong-dan.md` (cách dùng, số liệu như số phút, điểm, giới hạn) và CLAUDE.md (kiến trúc, khoá localStorage) trong cùng commit.
