# Kiến trúc

App là PWA tĩnh (Vite, JavaScript thuần), không có backend; tiến độ nằm trong localStorage của máy người học.

## Các tầng

```
main.js → app/ (router, state, content, backup)
            ↓
          views/  seoul/view/        màn hình
            ↓
          ui/  seoul/art/  seoul/3d/  tiện ích giao diện, hình vẽ
            ↓
          lib/  seoul/lib/           logic thuần, không đụng DOM, có test
```

- Tầng dưới không import tầng trên. `lib/` không biết tới `seoul/`; `seoul/lib/` được dùng `lib/`. `tests/unit/architecture.test.js` kiểm tra hai điều này.
- `views/`, `ui/`, `seoul/view/` được đọc và ghi tiến độ qua `app/state.js`; `lib/` nhận dữ liệu và ngày qua tham số.
- `src/seoul/` là một module khép kín: phần còn lại của app chỉ gọi `showSeoul` (`seoul/view/index.js`); `app/state.js` và `app/backup.js` dùng thêm logic tiến độ trong `seoul/lib/progress.js`. Chi tiết: [kien-truc-seoul.md](kien-truc-seoul.md).

| Muốn sửa | Xem ở |
| --- | --- |
| Đọc giáo trình, cấp độ, lộ trình, đáp án, trắc nghiệm, tra cứu | `src/lib/course/` |
| Hangul, thứ tự nét, chia động từ, trợ từ, đọc số, chấm câu đọc to | `src/lib/korean/` |
| Lịch ôn thẻ, nhật ký, chuỗi ngày | `src/lib/progress/` |
| Mini-game, điểm | `src/lib/games/` |
| Màn hình theo tab | `src/views/learn/`, `practice/`, `me/` |
| Màu, khoảng cách, bố cục | `src/styles/` (thứ tự nạp trong `index.css`) |

## Điều phối và dữ liệu

- `content/<cấp>/*.md`: giáo trình từng cấp (danh sách cấp trong `src/lib/course/levels.js`), mỗi cấp tải riêng (lazy) và có mục Đáp án riêng; `content/tai-lieu/`: tài liệu dùng chung. Gộp theo thứ tự tên file (`src/app/content.js`). `## Tuần …: Tên` mở giai đoạn, `### Ngày N – Tên` mở buổi (N đếm lại từ 1 mỗi cấp), `## …` khác là tài liệu tham khảo. Quy ước đầy đủ trong CONTRIBUTING.md.
- `src/app/router.js`: điều hướng theo `#hash`, tự bắt click link nội bộ (không chỉ dựa vào `hashchange`, vì một số webview chặn). Màn Seoul, Thi thử và Hướng dẫn tải lười qua `lazy` (chunk riêng, có màn "Đang tải…" và nút Thử lại); `main.js` tải sẵn chunk Hướng dẫn 3 giây sau khi mở app (`preloadGuide`) để đọc được khi mất mạng. Đừng import tĩnh các màn này ở chỗ khác, nếu không chúng quay lại chunk chính (test `architecture.test.js`).
- Font Google trong `index.html` tải ngầm (`media="print"` rồi đổi thành `all`), không chặn lần vẽ đầu; `seoul.css` được import trong `src/seoul/view/index.js` nên cũng chỉ tải khi mở game.
- `src/app/state.js`: tiến độ lưu localStorage (`kh_profile` = { level, skills, minutes }, `kh_done` = mã buổi, `kh_ok`, `kh_slow`, `kh_srs` = bộ thẻ ôn theo chữ Hàn, `kh_log` = nhật ký theo ngày { m phút, c lượt chấm thẻ, n thẻ mới, d buổi xong }, `kh_backup` = lần sao lưu gần nhất, `kh_game` = kỷ lục game, ngày xong thử thách, điểm tích lũy `xp`, điểm còn tiêu `coins`, số đóng băng chuỗi `freezes`, `kh_thi` = thi thử TOPIK { cur, log }, `kh_world` = Một năm ở Seoul { day, date, ended, seen, noi, tu, ontime, rel, m, plays, name, vi, look, cash, today: { date, t, loc, x, y, list, bag, cho, da, hen, ve, did, cup, end, pts } }); tự chuyển `kh_done` dạng số cũ sang mã buổi, người dùng cũ được tạo hồ sơ mặc định. Chưa có hồ sơ thì router đưa về `#start`. Không có backend.
- `src/app/backup.js`: sao lưu/chuyển máy, đóng gói các khoá `KEYS` thành file JSON hoặc mã `KH1.` (nén deflate bằng `CompressionStream`, base64url); `checkBackup` làm sạch và từ chối dữ liệu lạ. Thêm khoá tiến độ mới thì thêm vào `KEYS` và kiểm tra trong `checkBackup`. Giao diện ở `src/views/me/backup.js` (tab Tôi, `#me-sao-luu`, và màn chọn cấp lần đầu).
- `public/sw.js`: service worker, network-first cho app, cache-first cho `assets/` có hash và Google Fonts.

## Buổi học và lộ trình

- `src/lib/course/course.js` parse giáo trình và chia 5 phần của buổi học (`PLAN`); `src/lib/course/levels.js` định nghĩa cấp, kỹ năng, mã buổi (`cap-1:15`, URL `#day-cap-1-15`); `src/lib/korean/strokes.js` chứa thứ tự nét Hangul (ô 100×100).
- `src/views/`: mỗi màn hình một file; gọi `enter(tab)` khi mở, `onLeave(fn)` để dọn timer/animation. `src/views/learn/panels.js` vẽ nội dung 5 phần của buổi học.
- `src/lib/course/plan.js`: `planFor(phút)` co giãn 5 phần buổi học (15/30/45), `buildPath` xen bài đào sâu của kỹ năng đã chọn vào ngay sau buổi `Sau ngày: N`.
- Bài đào sâu kỹ năng: `## Kỹ năng: X` + `### Bài N – Tên` trong thư mục cấp (`30-`…`36-ky-nang-*.md`), parse thành `course.tracks`; mã `cap-1:nghe-3`, URL `#day-cap-1-nghe-3`, mã bài tập `Nghe 3`. Đoạn `🔊 …` thành nút nghe giấu chữ (`mdNode` trong `src/ui/dom.js`).
- `src/lib/progress/srs.js`: lịch ôn thẻ kiểu SM-2 rút gọn (4 mức Quên/Khó/Nhớ/Dễ), ngày dạng `YYYY-MM-DD` truyền vào để test; `src/lib/progress/stats.js`: nhật ký, chuỗi ngày học. Thẻ lấy từ cặp `chữ Hàn (nghĩa)` của buổi (`cardsOf`), tự thêm khi bấm Hoàn thành; `src/ui/reviewer.js` là lượt ôn dùng chung cho tab Flashcard (`#review`) và phần Ôn bài cũ. Đồng hồ buổi học ghi số phút thật đã chạy vào `kh_log`.
- `src/lib/course/conj.js`: bài chia động từ tự chấm. `splitExercises` tách phần Bài tập thành từng bài, `conjSegs` nhận bài có lời đề “Chia…”, “Đổi sang…” (danh sách “가다, 오다.” hoặc từng dòng “(1) …다”) rồi ghép với ô đáp án cùng thứ tự; không khớp số ý thì hiện như bài thường. Đáp án lấy từ mục Đáp án, thêm cách viết khác theo `variants` của `conjugate.js`; so sánh bỏ qua dấu câu, khoảng trắng.
- `src/lib/course/mcq.js`: bài tập tự chấm. `splitMcq` tách câu trắc nghiệm ①②③④ khỏi Markdown phần Bài tập, `mcqKeys` tìm đáp án đúng trong ô đáp án (theo "Câu N: ②", không có số câu thì theo thứ tự ký hiệu); tìm được thì `panels.js` vẽ lựa chọn thành nút chấm ngay, không thì hiện bài như cũ. Không lưu kết quả. Chọn sai thì `mcqWords` lấy tối đa 3 thẻ (từ `cardsOf` của bài hoặc `kh_srs`, ≤ 10 âm tiết) có trong vài dòng đề + đáp án đúng + lựa chọn đã chọn, `reviewWrong` (state) thêm thẻ mới / hẹn ôn hôm nay.
- `src/lib/course/answers.js`: trình bày đáp án. `answerMd` tách một ô đáp án dài thành từng dòng theo "Câu N", "1.", "(1)", "a)", "㉠" (số phải tăng liên tiếp) và "; ② …", dùng cho "Xem đáp án" trong buổi học (`answersBlockMd`) và trang Đáp án ở tab Tài liệu (`answerPageMd`, chỉ đổi bảng `| Bài | Đáp án |`). File đáp án giữ nguyên dạng bảng. `src/lib/markdown.js` hỗ trợ danh sách lồng 1 cấp (dòng thụt `  - `).
- `src/lib/course/quiz.js` + `content/xep-lop/xep-lop.md`: bài test xếp lớp (`#test`, `src/views/me/test.js`). Nhóm `### Tên (cap-N)` kiểm tra cấp N, làm từ dễ lên và dừng ở nhóm đầu tiên đúng dưới 60%; cấp đề xuất chưa có nội dung thì lùi về cấp gần nhất đã có. `#test` và `#start-cap-N` (chọn sẵn cấp) mở được cả khi chưa có hồ sơ.
- `src/lib/course/search.js` + `src/views/learn/lookup.js`: Tra cứu (`#tra-cuu`: `searchWords`, `searchItems`, bỏ dấu tiếng Việt bằng `fold`, giữ nguyên vị trí ký tự để cắt đoạn trích) và Sổ tay ngữ pháp (`#so-tay`, `grammarList`: buổi có kỹ năng Ngữ pháp trừ buổi ôn + bài đào sâu Ngữ pháp). Nạp giáo trình mọi cấp (lazy, cache trong module); bài cấp đang học là link buổi, cấp khác mở `<details>` đọc tại chỗ.

## Mini-game

- `src/lib/games/games.js` + `score.js` (điểm, danh hiệu, kỷ lục, khoá `kh_game`): mini-game của tab Luyện tập (`#practice`, `src/views/practice/practice.js`; màn chơi `#game-<mã>`, `src/views/practice/game.js`): tạo câu hỏi, điều kiện mở khoá game (`lockReason`; state bọc thành `gameLock`, thêm điều kiện Nghe chép cần đọc được tiếng Hàn, Đọc to cần nhận được giọng nói), thử thách hôm nay (`dailyGame`, chỉ chọn game chơi được; state gọi qua `todayGame`). Kho từ là `learnedCards()` trong state (flashcard + buổi đã xong); từ trả lời sai được hẹn ôn hôm nay (`reviewSoon`), thời gian chơi cộng vào `kh_log`. Điểm game cộng vào `xp` (danh hiệu `rankOf`, không giảm) và `coins` (đổi lấy đóng băng chuỗi `buyFreeze`); khi mở app `useFreezes` tự đánh dấu ngày quên học là `f: 1` trong `kh_log` nếu đủ đóng băng, `streak` coi ngày đó là nối chuỗi nhưng không đếm. Luyện viết (`#write`) nằm trong tab Luyện tập.
- `src/lib/games/quick.js`: game ⚡ Ôn nhanh, nơi gom mọi câu trắc nghiệm chọn 1 trong 4 (mỗi game trong `GAMES` phải là một kiểu chơi khác nhau; thêm nội dung trắc nghiệm mới thì thêm chủ đề vào `TOPICS`, không thêm game). `topicLock`/`openTopics` mở chủ đề theo kho từ và `scope`, `quickQuestions(chủ đề, { pool, scope, rank })` trả câu có `kind` để màn chơi (`present` trong views/game.js) chọn lời hỏi; 'tron' xoay vòng các chủ đề đã mở, câu Gọi món luôn đi theo cặp gọi món → tính tiền. Route `#game-on-nhanh` (chọn chủ đề), `#game-on-nhanh-<chủ đề>`; đường dẫn game cũ chuyển sang chủ đề theo `OLD_GAMES`; nút thử thách hôm nay dùng `gameHref` của state (Ôn nhanh vào thẳng Trộn). Kỷ lục game cũ đã gộp (nghe, di-cho, chia-dong-tu) chuyển sang `on-nhanh` qua `migrateBest` (khi mở app và trong `cleanGameStore`).
- `src/lib/korean/conjugate.js`: chia động từ/tính từ (`conjugate(từ, dạng)`: hiện tại 아요/어요, quá khứ, 습니다, (으)세요; bất quy tắc ㅂ ㄷ ㅅ ㅎ ghi sẵn trong `VERBS`, 하다/르/ㄹ/ㅡ tự nhận), `mistakes` sinh lỗi hay gặp làm lựa chọn sai (bỏ các dạng vẫn đúng trong `variants`), `verbScope(cấp, đã xong?)` mở dạng và loại bất quy tắc theo tiến độ (Sơ cấp 1: buổi 29, 33, 51; từ Sơ cấp 2 đủ cả). Chủ đề Chia động từ của Ôn nhanh (`verbQuestions` trong games.js) dùng phạm vi này qua `gameScope()` của state.
- `src/lib/korean/particles.js`: chủ đề 🔗 Trợ từ (`particle(vai trò, danh từ)` chọn dạng theo patchim, `ROLES` gắn buổi học Sơ cấp 1, `TEMPLATES` câu mẫu có danh sách `bad` là trợ từ chắc chắn sai để không có hai đáp án đúng, `particleRoles(cấp, đã xong?)`). `src/lib/games/restaurant.js`: chủ đề 🏮 Gọi món (`MENU`, `shopOf(hạng)` mở thêm món/món gọi kèm theo `rankOf`, `night` tạo khách: nghe gọi món chọn `orderVi`, rồi chọn cách đọc tổng tiền bằng `sino`). Chủ đề ⏰ Giờ, tuổi, đếm (`clockQuestions`, `native` số thuần Hàn, `clockKo`) nằm trong games.js, số đọc ở `src/lib/korean/numbers.js`; `numberScope` mở `native` (buổi 45) và `clock` (buổi 46). `gameScope()` của state gộp { forms, types, roles, native, clock } truyền cho `lockReason`, `topicLock` và màn chơi.
- `src/lib/games/dictation.js`: game 📝 Nghe chép (`compare` so bài gõ với đáp án theo LCS âm tiết, bỏ khoảng trắng/dấu câu; `dictationPoints`), câu lấy từ kho đã học qua `dictationItems` trong games.js; cần TTS (`say(text, slow)`).
- `src/lib/korean/voice.js` (chọn giọng đọc rõ nhất, chia câu dài) dùng trong `src/ui/speech.js`; `src/ui/listen.js` tự kết thúc khi máy không báo xong (dừng 1,5 giây, im lặng 20 giây) và dùng cả chữ tạm. `canListen` sai trên iPhone/iPad mở từ màn hình chính (WebKit hỏng ở chế độ này); `canDictate` thì `speaking` đổi sang ô nhập, đọc bằng nút 🎤 của bàn phím và chấm bằng cùng `checkSpeech`.
- `src/lib/korean/speech-check.js`: chấm câu đọc to từ chữ mà SpeechRecognition trả về (`checkSpeech`: đổi chữ số thành cách đọc, coi ㅐ/ㅔ như nhau, căn âm tiết theo khoảng cách sửa, lấy cách nghe khớp nhất; `tipFor` so phụ âm đầu, nguyên âm, patchim để cho mẹo). Giao diện chung `src/ui/speaking.js` (`speaking`), dùng ở game 🎤 Đọc to (`runSpeaking`, câu từ `speakItems`) và phần Phản xạ (`readAloud` trong panels.js); máy không có SpeechRecognition (`canListen` trong `src/ui/listen.js`) thì game khoá, phần Phản xạ bỏ mục này. Không đọc được âm thanh thô nên không phải điểm phát âm thật.

## Thi thử TOPIK

- `content/thi-thu/<mã đề>.md` (định dạng trong CONTRIBUTING.md) + `src/lib/course/exam.js`: `EXAMS` (thông tin đề: phút, số câu, mốc cấp), `parseExam`, `checkExam` (test nội dung), `pagesOf` (mỗi câu một trang, nhóm có đoạn chung là một trang), `scoreExam`/`gradeOf`/`byKind`. Màn hình `src/views/practice/exam.js`: `#thi-thu` chọn đề và lịch sử, `#thi-thu-lam` làm bài, `#thi-thu-xem-N` kết quả lần nộp thứ N (0 là mới nhất). Đề tải lười từng file (`examMarkdown`).
- Khoá `kh_thi`: `cur` = { id, parts, part, left giây còn lại, page, ans { số câu: 0–3 }, plays { trang: số lần nghe } }, `log` = các lần đã nộp { id, date, parts, ans } (tối đa `LOG_MAX`); điểm tính lại từ `ans` khi xem, nên sửa đáp án trong đề thì kết quả cũ tự đúng theo, nhưng đừng đổi thứ tự câu hay lựa chọn của đề đã phát hành. `cleanExams` làm sạch khi nạp và khi khôi phục.
- Đồng hồ chỉ chạy khi đang mở màn làm bài và tab đang hiện, mỗi nhịp cộng tối đa 5 giây; mỗi nhịp cũng cộng vào `kh_log`. Đoạn nghe đọc bằng `sayLines` (một giọng, đổi cao độ theo 남자/여자).

## Hướng dẫn, góp ý

- `content/huong-dan/huong-dan.md` (cả app) và `seoul.md` (cách chơi Một năm ở Seoul, `#huong-dan-seoul`; hai file dẫn nhau bằng link `(seoul.md)`, `guide.js` đổi thành route): hướng dẫn sử dụng cho người học, gói vào chunk Hướng dẫn (`src/views/me/guide.js`, `#huong-dan`, mở được cả khi chưa có hồ sơ; mục lục lấy từ các dòng `## `). Test trong `tests/content.test.js` bắt buộc hướng dẫn nhắc đủ 5 tab, mọi game và 5 phần của buổi học.
- `src/lib/support.js` + `src/views/me/support.js`: báo lỗi/góp ý gửi thẳng vào Google Form bằng `fetch` `no-cors` (cấu hình `FEEDBACK`, lấy từ link điền sẵn của form bằng `fromPrefill`; chưa cấu hình thì mở issue GitHub điền sẵn), kèm phiên bản `__APP_VERSION__` từ `vite.config.js` và thông tin máy nếu người học đồng ý, không kèm tiến độ; và "Mời chủ sốp ly cà phê" ở tab Tôi (`#me-gop-y`, `#me-moi-cafe`). Thông tin nhận ủng hộ điền trong `DONATE`; để trống thì phần mời cà phê tự ẩn.
