# Kiến trúc: Một năm ở Seoul

"Một năm ở Seoul" (`#seoul`, `#seoul-ten` đặt tên/chọn nhân vật, thẻ nổi bật ở tab Luyện tập), thế giới đi lại nhìn từ trên xuống 3/4.

| File trong `src/seoul/` | Việc |
| --- | --- |
| `lib/map.js` | Bản đồ `MAP`, nơi cuối tuần, tin nhắn điện thoại `PHONE` |
| `lib/move.js` | Va chạm, tìm đường, điểm chạm gần, khung nhìn |
| `lib/objects.js` | Tên đồ vật `THINGS`, đồ trang trí `DECOR`, `thingAt`; bong bóng tên đồ vật (`nameThing` trong `town.js`) có nút ＋ Flashcard gọi `addToDeck` |
| `lib/clock.js`, `lib/calendar.js` | Đồng hồ trong game; thứ, mùa, thời tiết theo ngày |
| `lib/money.js`, `lib/goods.js` | Ví tiền mặt; hàng và danh sách mua |
| `lib/scenes.js`, `lib/greets.js`, `lib/names.js` | Cảnh hội thoại và điều kiện mở; lời chào; chỗ điền `{tên}`, `{giá}` |
| `lib/reply.js`, `lib/progress.js` | Cách đáp và chấm câu; tiến độ `kh_world`, việc trong ngày, độ thân, `cleanWorld` |
| `lib/story.js` | Cốt truyện hai mùa, dữ liệu 4 trang Sổ hành trình |
| `lib/weekend.js` | Chợ, rạp phim, hẹn Minji, sông Hàn, chuyện đầu tuần |
| `art/` | SVG: `people.js` nhân vật, `backdrops.js` nền, `map-art.js` bản đồ phẳng; `weather.js` mưa tuyết |
| `3d/` | `stage.js` sân khấu, `figure.js` nhân vật, `light.js` ánh sáng, `kit.js` bộ dựng khối, `parts.js` mảnh ghép, `props.js` từng loại đồ vật (`BUILD`), `places.js` từng nơi (`PLACES_3D`) |
| `view/` | `index.js` vào game, `data.js` nạp dữ liệu, `name-form.js` đặt tên, `town.js` màn game, `talk.js` hội thoại, `book.js` HTML Sổ hành trình |

## Bản đồ và đồ vật

- Bản đồ `MAP` (pho khu nhà, tien-loi, ca-phe, ga 강남, pho-cty khu 역삼, cong-ty, quan-an, ngan-hang (kèm bưu điện), benh-vien (kèm nhà thuốc), nha-dat văn phòng nhà đất, phong-gan và phong-re hai phòng thuê ở Mùa 2 (`ROOMS`), cong-vien, cho, rap-phim, song-han (`WEEKEND_PLACES`) chỉ tới được cuối tuần bằng spot train có `lines`; `walls`, `lanes` lối đi vẽ trên mặt đất (test bắt buộc không `props` nào chắn; đổi thì đổi cả hình vẽ ở hai bản), `props` có `box` trên sàn + chiều cao, `spots`: door/npc/shelf/look/pickup/sign/train/desk/printer/hall/rest/cook/number/bed với chỗ đứng `at`, vùng chạm `hit`, NPC và bàn có danh sách `scenes`, NPC và cửa có thể có `hours` [[từ, tới]] phút (cửa ngoài giờ thì báo đóng, không vào được), `weekend` giờ riêng cuối tuần, `hen` chỉ có mặt khi có hẹn, `moi` chỉ có mặt sau khi hôm nay đã chơi cảnh đó, `khi` chỉ có mặt khi một trong các cảnh đó đang mở hoặc vừa chơi hôm nay (khách tới phòng, giám đốc phỏng vấn), `sang` không đứng đó khi đang ở trong phòng người chơi (Junho), và `who`), `blocked`/`slide` (va chạm), `findPath` (A* trên lưới 10, có cache), `spotNear`/`spotAt`, `thingAt` (tên đồ vật ở điểm chạm: `THINGS` theo `kind`, `DECOR` đồ trang trí ngoài `props`, đèn/xe/thùng rác của `pho` lấy vị trí từ đây để dựng 3D; thêm `kind` mới thì thêm tên vào `THINGS`), `cameraAt` (khung nhìn `{ w, h, top, bottom }`: phần bị thanh trên/hộp dưới che).

## Đồng hồ, tiền, hàng

- Đồng hồ trong game (`START` 7:50, `WORK` 9:00, `LUNCH`/`BACK` 12:00/13:00, `OFF` 18:00, `MIDNIGHT` tự đi ngủ, `slotAt` buổi sang/trua/chieu/toi, `present` NPC có mặt theo giờ, `workUntil` mốc tua giờ ở bàn, `COST`, `WALK`), ví tiền mặt theo mệnh giá (`pay`, `changeOf`, `START_CASH`, `DAILY_CASH`), hàng (`parseGoods` mục `## Hàng:`, `checkGoods`, `shoppingList`, `listKo`, `checkBag`).

## Cảnh hội thoại

- Cảnh viết bằng Markdown (`parseScenes`, định dạng trong CONTRIBUTING.md: `## Cảnh:`, dòng `Khung · Nơi · Người · Mở sau · Việc · Cần thân · Ngày · Kiểu (tin nhắn/email) · Cấp · Thay cho · Tùy chọn · Một lần · Cần cờ · Thời tiết · Mới đây`, `> người: 한국어 = nghĩa`, câu đáp `+`/`~`/`-` + `Chấp nhận:`, hành động `! tra-tien`, `! in`, `! hen` (`ACTS`), chỗ điền `{tên}`, `{tên+이에요}`, `{giá}`… (`FILLS`, thay bằng `fillScene`/`nameFills`)), tải lười thành chunk riêng (`worldMarkdown` trong content.js).
- Cấp của cảnh: `Cấp` là tên một cấp trong `LEVELS` (mặc định Sơ cấp 1), lưu thành số thứ tự `lv`; `Mở sau` là buổi của cấp đó. `learned(lv, after, n, isDone)` cho biết người học ở cấp thứ `n` đã học tới chưa (cấp cao hơn thì coi như đã học).
- `checkScenes`/`checkGoods` kiểm tra trong test nội dung.

## Một ngày

- Ngày thật = ngày game: `startDay` (đếm ngày, nạp tiền, ngày mới `newToday`), `dayTasks` (việc cả ngày nhóm theo `SLOTS`: cảnh, mua, cà phê, in tài liệu, tới công ty trước 9:00, đi ngủ), `talkScene` (cảnh đang mở của một nhân vật/bàn đúng ngày và buổi, `onDay`), `finishScene`, `replayDay`, `bumpRel`, `endMorning` (đi muộn chỉ trừ độ thân lần xong đầu mỗi ngày, ghi `ended`) cập nhật `kh_world` (`today.did`: mã cảnh, `mua`, `cafe`, `vao`/`den` tới công ty/đúng giờ, `in-cho`/`in-cam`/`in` tài liệu, `lam-sang`/`lam-chieu` đã làm buổi, `ve-som`, `bien-i`, `lay-so` đã lấy số ở ngân hàng).
- Ngày kéo dài tới khi đi ngủ ở nhà (`finishDay` trong view, quá nửa đêm tự ngủ), ngày sau chờ ngày thật.

## Cuối tuần

- Cuối tuần (`src/seoul/lib/weekend.js`, cảnh trong 07-cuoi-tuan.md và 08-song-han.md, việc nào cũng `opt`): chợ (`today.cho` giỏ, `today.da` đã mua, `marketList`, `cartKo` đếm thuần Hàn, `haggle` bớt giá, `did['cho-du']`/`['cho-dua']` mua đủ/đưa bà Kim), rạp phim (`showTimes`, `nextShow`, `seatOf`, `today.ve`, spot `hall`), hẹn Minji (tin nhắn `PHONE`, hành động `! hen`, `today.hen`, trễ quá `LATE` phút hoặc không tới thì −1 thân, ghi `seen['tre-hen']` để mỗi ngày trừ một lần), sông Hàn (`ramenStall`, `cookPanel` nấu mì theo thứ tự `RAMEN`, tin nhắn tối `minji-ru-song-han` qua `phoneScene`), đầu tuần kể chuyện cuối tuần (`weekendStory` → chỗ điền `{chuyện}`…), món chợ `snow` chỉ bán ngày tuyết, nghỉ cho qua giờ (`restPanel`, spot `rest`, cửa nhà), lương tuần (`weekPayDue` theo `seen['di-lam']`, `WEEK_PAY`).

## Trí nhớ, thời tiết, sự kiện

- Trí nhớ: `seen` { mã cảnh hoặc sự kiện: ngày gần nhất } (ghi bởi `finishScene` với `res.date`, `markSeen`), `ontime` chuỗi ngày đi làm đúng giờ (`endMorning`), `flagsOf` gộp cả hai cho `Cần cờ` (`req`, `CODE_FLAGS`: giup-nhom, dung-gio-3, cho-dua, xem-phim, an-mi, cuoi-tuan) và `Một lần` (`once`).
- `Thời tiết` (`sky`) và `Mới đây` (`fresh`: 1–3 ngày sau sự kiện, mỗi lần nhắc một lần, `isRecent`) xét trong `sceneOpen` theo `ctx.date`, `ctx.weather`.
- `isEvent` là cảnh không báo trước.
- Lời chào `## Lời chào:` (`parseGreets`, `greetFor` nhắc chuyện 1–3 ngày trước, cờ `quang`/`mua`/`tuyet` theo thời tiết, `checkGreets`).
- Thời tiết `weatherOf(ngày)` + `WEATHER` suy từ ngày, không lưu.
- Việc tùy chọn `opt` không tính vào số đỏ và không bị đánh dấu lỡ.
- Làm thêm thứ 3, 5 (`askOvertime` trong view, `did['tang-ca-hoi']`/`['tang-ca']`).

## Cốt truyện và Sổ hành trình

- Nội dung ở `content/the-gioi/09-cot-truyen.md` (Mùa 1) và `10-mua-2.md`, `11-mua-2-tiep.md` (Mùa 2): `## Chương: N – Tên` (`parseChapters`) và các cảnh có dòng `Chương: N` (`scene.chapter`, tự thành một lần + tùy chọn, có `diary`). Thứ tự truyện là thứ tự trong file.
- `storyNext(scenes, seen, ngày)` trả mã cảnh truyện duy nhất được mở hôm đó ('' nếu hôm nay đã chơi một cảnh). View đưa vào `ctx.story`, `sceneOpen` chỉ mở cảnh có `chapter` khi `ctx.story === scene.id`; các điều kiện khác (`Mở sau`, `Cần thân`, `Cần cờ`) vẫn xét như cảnh thường. Trong `MAP`, mã cảnh truyện đứng đầu danh sách `scenes` để được nói trước.
- Mùa: chương đánh số liên tục, từ `SEASON_2` (7) trở đi là Mùa 2, `chapterLabel` hiện thành "Mùa 2 · Chương N". Cờ `seen['mua-2']` (nút trong Sổ hành trình, hiện khi `seasonSwitch` khác rỗng) khiến `storyScenes` xếp Mùa 2 lên trước; bỏ cờ thì về Mùa 1. Chương dở của mùa đang tạm dừng có trạng thái `cho`.
- Rẽ nhánh: dòng `? mã: 한국어 = nghĩa` thành `step.picks`; `talk()` trả `res.picks`, `finishScene` ghi mã vào `seen` như một cờ. `storyScenes` bỏ các cảnh `Cần cờ` thuộc nhánh không chọn.
- Nhà mới: `homeOf(seen)` trả `'nha'` cho tới khi chơi cảnh `truyen2-chuyen-nha`, sau đó là phòng ứng với cờ đã chọn (`chon-gan` → `phong-gan`, `chon-re` → `phong-re`); không lưu khoá riêng. `homeDoor` là chỗ đứng đầu ngày, spot `bed` mở bảng đi ngủ, cửa phòng thuê chỉ mở khi là nhà mình hoặc có người `khi` ở trong. Cảnh ghi `Nơi: nha-moi` là phòng đã chọn: mã cảnh nằm trong `scenes` của một hoặc cả hai phòng.
- `kh_world.noi` { mã nơi: ngày đến lần đầu }, `kh_world.tu` { từ đã chạm: ngày } ghi bằng `keepFirst`; người chơi cũ chưa có `noi` thì `placesOf` suy từ cảnh đã chơi. Bốn trang: `storyBook`, `friendsOf`, `placesOf`, `wordsOf`; lời chỉ đường `storyHint`.
- Xong cảnh cuối chương cộng `CHAPTER_POINTS` (town.js).

## Người học Nhập môn, cảnh sắp mở

- `upcomingScenes` liệt kê cảnh chưa mở theo buổi học cho mục 🔒 Sắp mở.
- Người học Nhập môn: cảnh `Cấp: Nhập môn · Thay cho: <cảnh>` (`lv` 0, `alt`, chọn bằng `pickScene`, mở theo buổi `cap-0:N`; content/the-gioi/03-nhap-mon.md), danh sách mua chỉ món `· mượn` (`loan`), việc tìm biển hiệu (spot `sign` trong `MAP.pho`, `SIGN_AFTER`/`SIGN_N` trong view, tiến độ `today.did['bien-i']`), cách đáp tối đa ghép câu (state: `saveWorld`, `worldCtx`).

## Hình vẽ phẳng và màn game

- Vẽ: `mapArt` (sàn + đồ vật xếp theo y), `walker` (nhân vật có chân, quay lưng khi đi lên).
- View là lớp game toàn màn hình (`.sw-game`, khoá cuộn bằng `body.sw-lock`, khung nhìn co theo `visualViewport`), chia đồ vật thành lớp sau/trước nhân vật.
- Thanh trên (đồng hồ, ví, 📋 mở menu việc bên phải `.sw-drawer`), hộp nổi dưới `.sw-sheet` cho hội thoại/kệ/menu/trả tiền/tổng kết, bong bóng lời nói `.sw-bub` đặt theo toạ độ bản đồ.

## Bản 3D

- Bản 3D: `src/seoul/3d/stage.js` (three.js, chunk riêng, `load3d` trong view chỉ tải khi mở Seoul) là sân khấu, nhân vật, ánh sáng.
- `src/seoul/3d/places.js` dựng những nơi có trong `PLACES_3D` (mọi nơi của `MAP`; thêm nơi = thêm vào `PLACES_3D` và cách dựng từng `kind` trong `BUILD`, test `tests/unit/seoul-3d.test.js`), nơi khác vẽ SVG.
- Nơi trong `INDOOR` cắt mái, đèn cố định (`ROOM`), chỉ ô kính `outside` đổi theo giờ, quầy/bàn thấp hơn `h` của MAP để không che người đứng sau.
- `openStage` trả null khi không có WebGL2 và gọi `onLost` khi mất WebGL giữa chừng, view tự về SVG nên phải giữ cả hai bản.
- Điểm bản đồ (x, y) cao h đặt ở (x, h·√2, y·√2) với camera trực giao nghiêng 45° để hiện đúng ở (x, y − h) như SVG: vùng chạm, bong bóng, dấu 💬 dùng chung.
- Khối tĩnh gộp thành một lưới (`kit`), ánh sáng theo giờ `lightAt`, chỉ vẽ khi có thay đổi (đang đi thì `view` vẽ mỗi khung hình, đứng yên không vẽ), nơi đã dựng được giữ lại (`built`), nơi kế bên dựng sẵn lúc đứng yên (`warm`), vật nhỏ không đổ bóng, người đứng yên gộp một lưới, mức vẽ `level` 4→0 (điện thoại bắt đầu ở 3: bản đồ bóng chỉ tính lại khi `redoShadow`, người đang đi không đổ bóng), `watch` hạ dần khi máy chậm, giữ tối đa `KEEP` nơi đã dựng, `close` giải phóng WebGL.
- Mưa, tuyết rơi là lớp canvas 2D riêng `src/seoul/art/weather.js` (`fall`) dùng cho cả 3D lẫn SVG, để cảnh 3D không phải vẽ lại khi đứng yên.
- Trong 3D trời mưa thì ánh sáng (`CLOUD` trong `lightAt`), vũng nước (`puddles`) và ô của người ở ngoài trời đổi theo `opts.weather`.

## Nét mặt

- Tâm trạng nhân vật `bt`/`vui`/`ngac` (không hiểu)/`buc` (phật ý): nét mặt + tay trong `figure`, cử động ngắn `react`, biểu tượng `EMO` trong view, bản SVG ở `person`.

## Cách đáp và chấm câu

- Hội thoại `talk()` (src/seoul/view/talk.js, hộp thoại chỉ hiện câu hiện tại, câu người chơi đáp qua `onReply` thành bong bóng, ✕ gọi `onClose` để đóng mà không tính là đã chơi, ẩn sau khi trả tiền/hẹn/in): cách đáp theo độ thạo `m` của cảnh (`modeFor`: chọn → ghép `tileSet` → gõ → nói, nói cần SpeechRecognition qua `src/ui/listen.js`, không có thì gõ).
- `judge` chấm câu gõ/nói bằng `compare` của `src/lib/games/dictation.js`, `matchReply` nhận ra câu `~`/`-`.
- Độ thân `relChange`, điểm `scenePoints` cộng qua `gainPoints` (`addPoints` trong `src/lib/games/score.js`).
- Câu đáp chưa tốt và món mua nhầm/thiếu vào Flashcard (`reviewWrong`).
- `cleanWorld` làm sạch khi khôi phục (bản cũ có `slot` được bổ sung mặc định).
