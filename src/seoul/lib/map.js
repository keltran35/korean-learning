// Bản đồ các nơi đi lại được trong Một năm ở Seoul (dữ liệu, không đụng DOM). Hình vẽ ở src/seoul/art/map-art.js
// và src/seoul/3d/.

// "Một năm ở Seoul", phần đi lại: bản đồ khu phố (nhìn từ trên xuống 3/4), tìm đường, đồng hồ trong game,
// ví tiền, hàng trong cửa hàng.
// Hàm thuần, không đụng DOM; ngày truyền vào dạng 'YYYY-MM-DD'.

/** Khung nhìn (đơn vị bản đồ). Góc nhìn từ trên xuống 3/4: y lớn là gần người xem. */
export const VIEW_W = 360;
export const VIEW_H = 300;

// Đồ vật đặt trên sàn: `box` = [x, y, rộng, sâu] là chỗ nó chiếm trên sàn (chặn đường đi), `h` = chiều cao vẽ lên trên.
// Tường, mặt đường… chỉ chặn đường đi: `walls`.

/**
 * Các nơi đi lại được: { vi, w, h, start: [x, y], walls: [[x, y, w, d]], props: [{ id, kind, box, h }],
 *   spots: [{ id, kind, at: [x, y] (chỗ đứng để làm việc), hit: [x, y, w, d] (vùng chạm trên màn hình), … }] }.
 * Điểm chạm: door (sang nơi `to`; `scene` = cảnh phải mở thì cửa mới mở), npc (người ở `pos`, các cảnh `scenes` theo thứ tự;
 * `staff` = đứng sau quầy; `weekend` = giờ có mặt riêng cho cuối tuần; `hen` = chỉ tới khi có hẹn; `moi` = chỉ tới sau khi hôm nay đã chơi cảnh đó (vd. tin nhắn rủ đi); `khi` = chỉ có mặt khi một trong các cảnh đó đang mở hoặc vừa chơi hôm nay; `sang` = không đứng đây khi đang sang phòng bạn; `hours` = [[từ, tới]] phút trong ngày người đó có mặt), shelf (kệ hàng `shelf`), look (đọc bảng),
 * pickup (quầy lấy đồ), sign (biển hiệu: `ko` là từ để đọc/tìm, `text` là chữ trên biển), train (lên tàu ở sân ga, `ok` = đúng
 * chiều tới công ty; `lines` = tàu cuối tuần, chọn một trong các nơi đó), hall (cửa phòng chiếu số `n`), rest (chỗ ngồi nghỉ cho qua giờ), cook (máy nấu mì), desk (bàn làm việc, các việc ở bàn `scenes`), printer (máy in), number (máy lấy số thứ tự), bed (giường ở phòng của bạn: đi ngủ). Cửa có `hours` thì chỉ mở trong giờ đó.
 */
export const MAP = {
  pho: {
    vi: 'Khu phố', w: 1180, h: 600, start: [125, 216],
    walls: [[0, 0, 1180, 196], [0, 300, 320, 120], [400, 300, 780, 120], [0, 0, 6, 600], [1174, 0, 6, 600], [0, 594, 1180, 6]],
    props: [
      { id: 'nha', kind: 'apt', box: [20, 120, 210, 70], h: 120 },
      { id: 'tien-loi', kind: 'store', box: [256, 120, 208, 70], h: 120 },
      { id: 'ca-phe', kind: 'cafe', box: [490, 120, 210, 70], h: 120 },
      { id: 'phong-gan', kind: 'villa-new', box: [726, 120, 140, 70], h: 140 },
      { id: 'nha-dat', kind: 'agency', box: [896, 120, 120, 70], h: 104 },
      { id: 'phong-re', kind: 'villa-old', box: [1046, 120, 120, 70], h: 126 },
      { id: 'cay-1', kind: 'tree', box: [236, 270, 14, 10], h: 0 },
      { id: 'cay-2', kind: 'tree', box: [470, 270, 14, 10], h: 0 },
      { id: 'cay-3', kind: 'tree', box: [40, 520, 14, 10], h: 0 },
      { id: 'cay-4', kind: 'tree', box: [1034, 270, 14, 10], h: 0 },
      { id: 'cay-5', kind: 'tree', box: [1100, 520, 14, 10], h: 0 },
      { id: 'ghe-2', kind: 'park-bench', box: [860, 500, 92, 20], h: 18 },
      { id: 'ghe', kind: 'bench', box: [110, 500, 110, 22], h: 18 },
      { id: 'ga', kind: 'subway', box: [520, 480, 160, 80], h: 34 },
    ],
    spots: [
      { id: 'nha', kind: 'door', at: [125, 216], hit: [95, 120, 60, 80], to: 'nha', vi: 'Nhà bạn' },
      { id: 'ba-kim', kind: 'npc', pos: [186, 236], at: [186, 262], scenes: ['truyen2-chuyen-nha', 'truyen2-ket-seoul', 'truyen2-ket-ha-noi', 'truyen2-tieng-ho', 'truyen2-chao-nong', 'truyen2-qua-cho-me', 'truyen2-tin-cua-me', 'truyen-hang-xom', 'truyen-qua-tao', 'truyen-quyen-so', 'truyen-nau-canh', 'truyen-tap-duot', 'truyen-bua-toi', 'thu-hai-ba-kim', 'thang-may', 'ba-kim-chuyen-pho', 'ba-kim-nho-cho', 'nho-ba-kim', 've-nha'], hours: [[0, 9 * 60], [18 * 60, 18 * 60 + 30]], weekend: [[0, 21 * 60]] }, // ngày thường, tối 18:30 bà vào nhà: ở lại làm thêm thì lỡ gặp
      { id: 'tien-loi', kind: 'door', at: [360, 216], hit: [330, 120, 60, 80], to: 'tien-loi', scene: 'tien-loi', vi: 'Cửa hàng tiện lợi' },
      { id: 'ca-phe', kind: 'door', at: [595, 216], hit: [565, 120, 60, 80], to: 'ca-phe', scene: 'ca-phe', vi: 'Quán cà phê' },
      { id: 'phong-gan', kind: 'door', at: [796, 216], hit: [766, 120, 60, 80], to: 'phong-gan', vi: 'Tòa 한빛원룸' },
      { id: 'nha-dat', kind: 'door', at: [956, 216], hit: [926, 120, 60, 80], to: 'nha-dat', vi: 'Văn phòng nhà đất', hours: [[10 * 60, 22 * 60]] },
      { id: 'phong-re', kind: 'door', at: [1106, 216], hit: [1076, 120, 60, 80], to: 'phong-re', vi: 'Tòa 언덕빌라' },
      { id: 'hang-xom', kind: 'npc', pos: [880, 238], at: [880, 264], sang: true, scenes: ['truyen2-lam-quen'], hours: [[18 * 60, 22 * 60]] },
      { id: 'ga', kind: 'door', at: [600, 462], hit: [520, 400, 160, 120], to: 'ga', vi: 'Ga 강남' },
      { id: 'bien-apt', kind: 'sign', at: [60, 216], hit: [30, 78, 190, 22], ko: '아파트', text: '행복아파트' },
      { id: 'bien-tien-loi', kind: 'sign', at: [300, 216], hit: [266, 78, 188, 22], ko: '편의점', text: '편의점 24' },
      { id: 'bien-ca-phe', kind: 'sign', at: [530, 216], hit: [500, 78, 190, 22], ko: '카페', text: '카페 봄' },
      { id: 'bien-phong-gan', kind: 'sign', at: [745, 216], hit: [736, 58, 120, 22], ko: '원룸', text: '한빛원룸' },
      { id: 'bien-nha-dat', kind: 'sign', at: [915, 216], hit: [906, 94, 100, 22], ko: '부동산', text: '부동산' },
      { id: 'bien-phong-re', kind: 'sign', at: [1062, 216], hit: [1056, 72, 100, 22], ko: '빌라', text: '언덕빌라' },
      { id: 'bien-bus', kind: 'sign', at: [80, 450], hit: [84, 414, 40, 22], ko: '버스', text: '버스' },
      { id: 'bien-ga', kind: 'sign', at: [700, 440], hit: [616, 344, 86, 30], ko: '강남역', text: '강남역 3번 출구' },
    ],
  },
  'tien-loi': {
    vi: 'Cửa hàng tiện lợi', w: 360, h: 420, start: [90, 380],
    walls: [[0, 0, 360, 92], [0, 0, 10, 420], [350, 0, 10, 420], [0, 404, 60, 16], [120, 404, 240, 16], [196, 196, 164, 64]],
    props: [
      { id: 'tu-lanh', kind: 'fridge', box: [18, 92, 130, 26], h: 78 },
      { id: 'ke-com', kind: 'shelf-com', box: [176, 92, 120, 26], h: 60 },
      { id: 'ke-mi', kind: 'shelf-mi', box: [36, 210, 130, 28], h: 54 },
      { id: 'quay', kind: 'counter', box: [196, 260, 164, 36], h: 40 },
      { id: 'tuong-duoi', kind: 'wall-bottom', box: [0, 404, 360, 16], h: 16 },
    ],
    spots: [
      { id: 'ra', kind: 'door', at: [90, 386], hit: [60, 380, 60, 40], to: 'pho', vi: 'Ra phố' },
      { id: 'tu-lanh', kind: 'shelf', at: [84, 140], hit: [18, 14, 130, 104], shelf: 'tu-lanh', vi: 'Tủ lạnh' },
      { id: 'ke-com', kind: 'shelf', at: [236, 140], hit: [176, 32, 120, 86], shelf: 'ke-com', vi: 'Kệ đồ ăn' },
      { id: 'ke-mi', kind: 'shelf', at: [100, 262], hit: [36, 156, 130, 82], shelf: 'ke-mi', vi: 'Kệ mì, bánh' },
      { id: 'nv-tien-loi', kind: 'npc', staff: true, pos: [290, 250], at: [290, 318], hit: [250, 170, 90, 126], scenes: ['tien-loi'], vi: 'Quầy thu ngân' },
    ],
  },
  'ca-phe': {
    vi: 'Quán cà phê', w: 360, h: 420, start: [90, 380],
    walls: [[0, 0, 360, 72], [0, 0, 10, 420], [350, 0, 10, 420], [0, 404, 60, 16], [120, 404, 240, 16], [160, 72, 200, 28]],
    props: [
      { id: 'quay', kind: 'cafe-counter', box: [160, 100, 120, 34], h: 40 },
      { id: 'pickup', kind: 'pickup', box: [286, 100, 64, 34], h: 40 },
      { id: 'ban-1', kind: 'table', box: [40, 250, 60, 36], h: 26 },
      { id: 'ban-2', kind: 'table', box: [170, 290, 60, 36], h: 26 },
      { id: 'ban-3', kind: 'table', box: [270, 230, 60, 36], h: 26 },
      { id: 'cay', kind: 'plant', box: [20, 96, 26, 20], h: 40 },
      { id: 'tuong-duoi', kind: 'wall-bottom', box: [0, 404, 360, 16], h: 16 },
    ],
    spots: [
      { id: 'ra', kind: 'door', at: [90, 386], hit: [60, 380, 60, 40], to: 'pho', vi: 'Ra phố' },
      { id: 'menu', kind: 'look', at: [100, 120], hit: [40, 8, 116, 64], vi: 'Bảng menu' },
      { id: 'nv-cafe', kind: 'npc', staff: true, pos: [220, 98], at: [220, 158], hit: [180, 20, 80, 114], scenes: ['ca-phe'], vi: 'Quầy gọi món' },
      { id: 'pickup', kind: 'pickup', at: [318, 158], hit: [286, 50, 64, 84], vi: 'Quầy lấy đồ' },
    ],
  },
  // Ga 강남 (gần nhà): cầu thang lên phố, cổng soát vé, sân ga giữa hai đường tàu.
  ga: {
    vi: 'Ga 강남', w: 360, h: 520, start: [180, 92],
    walls: [[0, 0, 360, 60], [0, 0, 10, 520], [350, 0, 10, 520], [0, 200, 130, 24], [230, 200, 130, 24], [0, 240, 60, 280], [300, 240, 60, 280], [0, 510, 360, 10]],
    props: [
      { id: 'may-the', kind: 'ticket', box: [20, 96, 60, 30], h: 56 },
      { id: 'cong-1', kind: 'gate', box: [130, 200, 24, 24], h: 26 },
      { id: 'cong-2', kind: 'gate', box: [206, 200, 24, 24], h: 26 },
    ],
    spots: [
      { id: 'ra', kind: 'door', at: [180, 84], hit: [140, 10, 80, 66], to: 'pho', vi: 'Lên phố' },
      { id: 'nguoi-ga', kind: 'npc', pos: [180, 360], at: [180, 388], scenes: ['ga-tau'], hours: [[0, 9 * 60]] },
      { id: 'tau-trai', kind: 'train', at: [76, 440], hit: [0, 260, 60, 250], ok: false, text: '교대·서초 방면', vi: 'Tàu bên trái' },
      { id: 'tau-phai', kind: 'train', at: [284, 440], hit: [300, 260, 60, 250], ok: true, text: '역삼·선릉 방면', vi: 'Tàu bên phải' },
      { id: 'tau-cuoi-tuan', kind: 'train', at: [180, 440], hit: [132, 390, 96, 100], lines: ['cong-vien', 'cho', 'rap-phim', 'song-han'], text: '주말 노선', vi: 'Tàu cuối tuần' },
      { id: 'bien-tau-trai', kind: 'sign', at: [100, 262], hit: [62, 244, 96, 18], ko: '교대', text: '교대·서초 방면' },
      { id: 'bien-tau-phai', kind: 'sign', at: [260, 262], hit: [202, 244, 96, 18], ko: '역삼', text: '역삼·선릉 방면' },
    ],
  },
  // Công viên cuối tuần: điểm đến nhẹ nhàng để gặp Minji ngoài môi trường công sở.
  'cong-vien': {
    vi: 'Công viên', w: 560, h: 420, start: [280, 350],
    lanes: [[0, 300, 560, 32], [250, 330, 60, 90], [176, 90, 26, 210], [386, 212, 28, 88]],
    walls: [[0, 0, 560, 8], [0, 0, 8, 420], [552, 0, 8, 420], [0, 412, 560, 8]],
    props: [
      { id: 'ho', kind: 'pond', box: [330, 116, 150, 94], h: 8 },
      { id: 'cay-1', kind: 'tree', box: [42, 82, 26, 20], h: 0 },
      { id: 'cay-2', kind: 'tree', box: [500, 232, 26, 20], h: 0 },
      { id: 'cay-3', kind: 'tree', box: [16, 156, 26, 20], h: 0 },
      { id: 'ghe-cong-vien', kind: 'park-bench', box: [240, 262, 92, 20], h: 18 },
      { id: 'dinh', kind: 'pavilion', box: [118, 26, 116, 58], h: 84 },
      { id: 'den-1', kind: 'lamp', box: [134, 262, 8, 6], h: 88 },
      { id: 'den-2', kind: 'lamp', box: [440, 262, 8, 6], h: 88 },
      { id: 'hoa-1', kind: 'flowerbed', box: [286, 40, 96, 22], h: 8 },
      { id: 'hoa-2', kind: 'flowerbed', box: [44, 206, 72, 20], h: 8 },
    ],
    spots: [
      { id: 'ra-ga', kind: 'door', at: [280, 376], hit: [236, 350, 88, 58], to: 'ga', vi: 'Ga 강남' },
      { id: 'ghe', kind: 'rest', at: [286, 304], hit: [240, 244, 92, 38], vi: 'Ghế công viên' },
      { id: 'minji-cong-vien', kind: 'npc', who: 'minji', pos: [220, 222], at: [220, 266], hit: [190, 154, 60, 94], scenes: ['di-dao-minji'], hours: [[7 * 60, 12 * 60]] },
    ],
  },
  // Chợ truyền thống (cuối tuần): sạp trái cây và rau cùng một chủ, sạp đồ ăn vặt.
  cho: {
    vi: 'Chợ', w: 640, h: 440, start: [320, 380],
    lanes: [[24, 236, 592, 118], [282, 354, 76, 78]],
    walls: [[0, 0, 640, 150], [0, 0, 8, 440], [632, 0, 8, 440], [0, 432, 640, 8]],
    props: [
      { id: 'sap-trai-cay', kind: 'stall-fruit', box: [30, 150, 190, 36], h: 26 },
      { id: 'sap-rau', kind: 'stall-veg', box: [226, 150, 160, 36], h: 26 },
      { id: 'sap-an-vat', kind: 'stall-food', box: [424, 150, 186, 36], h: 28 },
      { id: 'thung-1', kind: 'crate', box: [28, 372, 46, 28], h: 24 },
      { id: 'thung-2', kind: 'crate', box: [566, 372, 46, 28], h: 24 },
      { id: 'xe-day', kind: 'handcart', box: [98, 372, 84, 30], h: 20 },
      { id: 'ghe', kind: 'park-bench', box: [430, 372, 92, 20], h: 18 },
      { id: 'den-1', kind: 'lamp', box: [14, 320, 8, 6], h: 88 },
      { id: 'den-2', kind: 'lamp', box: [618, 250, 8, 6], h: 88 },
      { id: 'bien-cho', kind: 'market-sign', box: [206, 364, 70, 8], h: 58 },
    ],
    spots: [
      { id: 'ra-ga', kind: 'door', at: [320, 398], hit: [282, 372, 76, 58], to: 'ga', vi: 'Ga 강남' },
      { id: 'trai-cay', kind: 'shelf', at: [90, 214], hit: [30, 118, 126, 70], shelf: 'trai-cay', vi: 'Trái cây' },
      { id: 'rau', kind: 'shelf', at: [320, 214], hit: [250, 118, 136, 70], shelf: 'rau', vi: 'Rau củ' },
      { id: 'ban-trai-cay', kind: 'npc', staff: true, pos: [204, 146], at: [204, 214], hit: [168, 66, 74, 122], scenes: ['cho-mua'], vi: 'Cô bán hàng' },
      { id: 'ban-an-vat', kind: 'npc', staff: true, pos: [520, 146], at: [520, 216], hit: [424, 66, 186, 122], shelf: 'an-vat', scenes: ['an-vat'], vi: 'Sạp đồ ăn vặt' },
      { id: 'ghe', kind: 'rest', at: [476, 410], hit: [430, 354, 92, 40], vi: 'Ghế nghỉ' },
      { id: 'bien-trai-cay', kind: 'sign', at: [100, 214], hit: [60, 8, 130, 24], ko: '과일', text: '과일 가게' },
      { id: 'bien-rau', kind: 'sign', at: [310, 214], hit: [246, 8, 120, 24], ko: '채소', text: '채소 가게' },
      { id: 'bien-an-vat', kind: 'sign', at: [470, 216], hit: [452, 8, 130, 24], ko: '분식', text: '이모네 분식' },
      { id: 'bien-cho', kind: 'sign', at: [241, 392], hit: [206, 312, 70, 30], ko: '시장', text: '행복시장' },
    ],
  },
  // Rạp phim (cuối tuần): quầy vé 매표소, quầy bắp nước 매점, ba phòng chiếu ở tường sau.
  'rap-phim': {
    vi: 'Rạp phim', w: 420, h: 460, start: [210, 410],
    walls: [[0, 0, 420, 90], [0, 0, 10, 460], [410, 0, 10, 460], [0, 444, 180, 16], [240, 444, 180, 16], [10, 90, 144, 30], [286, 196, 124, 44]],
    props: [
      { id: 'quay-ve', kind: 'ticket-counter', box: [10, 120, 144, 32], h: 40 },
      { id: 'quay-bap', kind: 'snack-counter', box: [286, 240, 124, 32], h: 40 },
      { id: 'ghe', kind: 'sofa', box: [36, 300, 104, 28], h: 24 },
      { id: 'cay', kind: 'plant', box: [18, 238, 26, 20], h: 40 },
      { id: 'ap-phich', kind: 'poster', box: [330, 400, 56, 14], h: 70 },
      { id: 'tuong-duoi', kind: 'wall-bottom', box: [0, 444, 420, 16], h: 16, gap: [180, 240] },
    ],
    spots: [
      { id: 'ra-ga', kind: 'door', at: [210, 426], hit: [180, 418, 60, 42], to: 'ga', vi: 'Ga 강남' },
      { id: 'gio-chieu', kind: 'look', at: [120, 178], hit: [18, 4, 128, 48], shelf: 've', vi: 'Bảng giờ chiếu' },
      { id: 'nv-rap', kind: 'npc', staff: true, pos: [82, 116], at: [82, 178], hit: [10, 52, 144, 102], scenes: ['mua-ve'], vi: 'Quầy bán vé' },
      { id: 'nv-rap-bap', kind: 'npc', staff: true, pos: [348, 236], at: [348, 300], hit: [286, 156, 124, 118], shelf: 'bap', scenes: ['mua-bap'], vi: 'Quầy bắp nước' },
      ...[1, 2, 3].map(n => ({ id: `phong-${n}`, kind: 'hall', n, at: [136 + n * 72, 112], hit: [110 + n * 72, 6, 52, 84], vi: `Phòng chiếu ${n}` })),
      { id: 'minji-rap', kind: 'npc', who: 'minji', hen: true, pos: [232, 290], at: [232, 336], hit: [210, 210, 44, 84], scenes: ['sau-phim'] },
      { id: 'ghe', kind: 'rest', at: [88, 352], hit: [36, 270, 104, 58], vi: 'Ghế chờ' },
    ],
  },
  // Sông Hàn (cuối tuần, đẹp nhất buổi tối): bờ sông có cầu, quầy mì, máy nấu mì, bàn ngồi.
  'song-han': {
    vi: 'Sông Hàn', w: 640, h: 440, start: [320, 380],
    lanes: [[0, 236, 640, 24], [296, 258, 48, 182]],
    walls: [[0, 0, 640, 124], [0, 0, 8, 440], [632, 0, 8, 440], [0, 432, 640, 8], [40, 146, 150, 32]],
    props: [
      { id: 'lan-can', kind: 'railing', box: [0, 116, 640, 8], h: 16 },
      { id: 'quay-mi', kind: 'stall-ramen', box: [40, 178, 150, 36], h: 28 },
      { id: 'may-mi', kind: 'ramen-machine', box: [210, 184, 66, 28], h: 42 },
      { id: 'ban-1', kind: 'picnic-table', box: [366, 290, 88, 36], h: 20 },
      { id: 'ban-2', kind: 'picnic-table', box: [98, 290, 88, 36], h: 20 },
      { id: 'ghe', kind: 'park-bench', box: [490, 176, 92, 20], h: 18 },
      { id: 'xe-dap', kind: 'bike', box: [470, 340, 122, 18], h: 28 },
      { id: 'cay-1', kind: 'tree', box: [598, 284, 26, 20], h: 0 },
      { id: 'cay-2', kind: 'tree', box: [26, 330, 26, 20], h: 0 },
      { id: 'den-1', kind: 'lamp', box: [276, 134, 8, 6], h: 88 },
      { id: 'den-2', kind: 'lamp', box: [610, 134, 8, 6], h: 88 },
      { id: 'bien', kind: 'market-sign', box: [206, 364, 70, 8], h: 58, text: '한강공원', color: '#2c6e9b' },
    ],
    spots: [
      { id: 'ra-ga', kind: 'door', at: [320, 398], hit: [282, 372, 76, 58], to: 'ga', vi: 'Ga 강남' },
      { id: 'nv-song-han', kind: 'npc', staff: true, pos: [92, 174], at: [92, 240], hit: [40, 94, 150, 122], shelf: 'mi', scenes: ['mi-song-han'], vi: 'Quầy mì' },
      { id: 'may-mi', kind: 'cook', at: [243, 238], hit: [210, 142, 66, 70], vi: 'Máy nấu mì' },
      { id: 'ghe', kind: 'rest', at: [536, 216], hit: [490, 158, 92, 40], vi: 'Ghế ngắm sông' },
      { id: 'minji-song-han', kind: 'npc', who: 'minji', moi: 'minji-ru-song-han', pos: [420, 186], at: [420, 234], hit: [398, 104, 44, 86], scenes: ['minji-song-han'], hours: [[18 * 60, 24 * 60]] },
      { id: 'bien-song-han', kind: 'sign', at: [241, 392], hit: [206, 312, 70, 30], ko: '한강', text: '한강공원' },
    ],
  },
  // Khu văn phòng quanh ga 역삼: công ty, quán ăn trưa, ngân hàng kèm bưu điện, bệnh viện kèm nhà thuốc, lối xuống ga.
  'pho-cty': {
    vi: 'Khu văn phòng 역삼', w: 960, h: 420, start: [600, 236],
    walls: [[0, 0, 960, 196], [0, 330, 960, 90], [0, 0, 6, 420], [954, 0, 6, 420]],
    props: [
      { id: 'cong-ty', kind: 'office', box: [20, 120, 250, 70], h: 150 },
      { id: 'quan-an', kind: 'restaurant', box: [300, 120, 200, 70], h: 110 },
      { id: 'ngan-hang', kind: 'bank', box: [530, 120, 170, 70], h: 120 },
      { id: 'benh-vien', kind: 'hospital', box: [730, 120, 210, 70], h: 140 },
      { id: 'cay-1', kind: 'tree', box: [280, 300, 14, 10], h: 0 },
      { id: 'cay-2', kind: 'tree', box: [40, 300, 14, 10], h: 0 },
      { id: 'cay-3', kind: 'tree', box: [900, 300, 14, 10], h: 0 },
      { id: 'ga', kind: 'subway', box: [520, 256, 160, 60], h: 30, sign: '역삼역', exit: '2번 출구' },
    ],
    spots: [
      { id: 'cong-ty', kind: 'door', at: [145, 216], hit: [115, 120, 60, 80], to: 'cong-ty', vi: 'Công ty' },
      { id: 'quan-an', kind: 'door', at: [400, 216], hit: [370, 130, 60, 70], to: 'quan-an', vi: 'Quán ăn' },
      { id: 'ngan-hang', kind: 'door', at: [570, 216], hit: [540, 130, 60, 70], to: 'ngan-hang', vi: 'Ngân hàng, bưu điện', hours: [[9 * 60, 16 * 60]] },
      { id: 'benh-vien', kind: 'door', at: [835, 216], hit: [805, 130, 60, 70], to: 'benh-vien', vi: 'Bệnh viện, nhà thuốc', hours: [[9 * 60, 18 * 60]] },
      { id: 'ga', kind: 'door', at: [600, 236], hit: [520, 250, 160, 70], to: 'tau-ve', vi: 'Ga 역삼' },
      { id: 'bien-cong-ty', kind: 'sign', at: [80, 216], hit: [30, 48, 230, 22], ko: '무역', text: '서울무역' },
      { id: 'bien-quan-an', kind: 'sign', at: [340, 216], hit: [310, 88, 180, 22], ko: '식당', text: '엄마손 식당' },
      { id: 'bien-ngan-hang', kind: 'sign', at: [560, 216], hit: [540, 78, 75, 22], ko: '은행', text: '은행' },
      { id: 'bien-buu-dien', kind: 'sign', at: [670, 216], hit: [615, 78, 75, 22], ko: '우체국', text: '우체국' },
      { id: 'bien-benh-vien', kind: 'sign', at: [770, 216], hit: [740, 58, 95, 22], ko: '병원', text: '병원' },
      { id: 'bien-nha-thuoc', kind: 'sign', at: [900, 216], hit: [835, 58, 95, 22], ko: '약국', text: '약국' },
    ],
  },
  // Văn phòng: bàn của bạn, bàn Minji, bàn trưởng nhóm, máy in; thang máy ở dưới.
  'cong-ty': {
    vi: 'Công ty', w: 360, h: 480, start: [180, 440],
    walls: [[0, 0, 360, 80], [0, 0, 10, 480], [350, 0, 10, 480], [0, 464, 150, 16], [210, 464, 150, 16]],
    props: [
      { id: 'ban-sep', kind: 'desk', box: [130, 100, 100, 34], h: 30, boss: true },
      { id: 'ban', kind: 'desk', box: [40, 200, 90, 34], h: 30 },
      { id: 'ban-minji', kind: 'desk', box: [230, 200, 90, 34], h: 30 },
      { id: 'tu', kind: 'cabinet', box: [20, 330, 60, 26], h: 60 },
      { id: 'may-in', kind: 'printer', box: [296, 330, 44, 30], h: 34 },
      { id: 'may-nuoc', kind: 'water', box: [262, 336, 22, 20], h: 46 },
      { id: 'cay', kind: 'plant', box: [300, 96, 26, 20], h: 40 },
      { id: 'tuong-duoi', kind: 'wall-lift', box: [0, 464, 360, 16], h: 16 },
    ],
    spots: [
      { id: 'ra', kind: 'door', at: [180, 446], hit: [150, 440, 60, 40], to: 'pho-cty', vi: 'Thang máy xuống' },
      { id: 'truong-phong', kind: 'npc', pos: [196, 98], at: [196, 160], hit: [156, 16, 80, 118], scenes: ['truyen2-thong-bao', 'truyen2-ket-qua', 'truyen2-xin-nghi', 'truyen2-gui-nham', 'truyen2-giay-san', 'truyen2-giay-cho', 'truyen-loi-hua', 'truyen-xin-loi', 'truyen-doi-tot', 'truyen-nhiem-vu', 'truyen-thuyet-trinh', 'truyen-hop-dong', 'thu-hai-park', 'park-khen', 'park-cam-on', 'lich-hop'] },
      { id: 'minji', kind: 'npc', pos: [275, 198], at: [275, 262], hit: [235, 116, 80, 118], scenes: ['truyen2-chon-phong', 'truyen2-ru-tan-gia', 'truyen2-ho-so', 'truyen2-minji-lo', 'truyen2-tien-mat', 'truyen-luyen-noi', 'truyen-lo-loi', 'truyen-hop-canh', 'truyen-minji-o-lai', 'truyen-minji-theo-mo', 'truyen-ly-ca-phe', 'truyen-bien-hieu', 'thu-hai-phim', 'thu-hai-song-han', 'gioi-thieu', 'minji-viet-nam', 'tim-do'], hours: [[0, 12 * 60], [13 * 60, 24 * 60]] },
      { id: 'giam-doc', kind: 'npc', pos: [262, 112], at: [262, 160], hit: [240, 32, 44, 84], scenes: ['truyen2-phong-van'], khi: ['truyen2-phong-van'], hours: [[13 * 60, 18 * 60]] },
      { id: 'ban', kind: 'desk', at: [85, 262], hit: [40, 150, 90, 84], scenes: ['tn-chao', 'email-in', 'tn-an-trua', 'email-hop-mai', 'tn-ve'], vi: 'Bàn của bạn' },
      { id: 'may-in', kind: 'printer', at: [318, 384], hit: [292, 290, 52, 70], vi: 'Máy in' },
    ],
  },
  // Quán ăn gần công ty: Minji ngồi ăn trưa ở đây từ 12:00 tới 13:00.
  'quan-an': {
    vi: 'Quán ăn 엄마손', w: 360, h: 420, start: [90, 380],
    walls: [[0, 0, 360, 72], [0, 0, 10, 420], [350, 0, 10, 420], [0, 404, 60, 16], [120, 404, 240, 16], [220, 72, 140, 24]],
    props: [
      { id: 'quay', kind: 'food-counter', box: [220, 96, 130, 30], h: 40 },
      { id: 'ban-1', kind: 'table', box: [60, 220, 60, 36], h: 26 },
      { id: 'ban-2', kind: 'table', box: [220, 260, 60, 36], h: 26 },
      { id: 'ban-3', kind: 'table', box: [80, 320, 60, 36], h: 26 },
      { id: 'tuong-duoi', kind: 'wall-bottom', box: [0, 404, 360, 16], h: 16 },
    ],
    spots: [
      { id: 'ra', kind: 'door', at: [90, 386], hit: [60, 380, 60, 40], to: 'pho-cty', vi: 'Ra phố' },
      { id: 'menu', kind: 'look', at: [100, 110], hit: [30, 8, 150, 60], vi: 'Bảng menu' },
      { id: 'nv-quan-an', kind: 'npc', staff: true, pos: [285, 94], at: [285, 150], hit: [245, 16, 80, 110], scenes: ['an-trua'], vi: 'Quầy' },
      { id: 'minji-trua', kind: 'npc', who: 'minji', pos: [150, 222], at: [150, 280], hit: [128, 142, 44, 84], scenes: ['truyen-tam-su', 'minji-ap-luc', 'chuyen-cuoi-tuan'], hours: [[12 * 60, 13 * 60]] },
    ],
  },
  // Ngân hàng (quầy bên trái) và bưu điện (quầy bên phải) chung một sảnh; lấy số ở máy 번호표 rồi mới tới quầy ngân hàng.
  'ngan-hang': {
    vi: 'Ngân hàng, bưu điện', w: 440, h: 440, start: [220, 390],
    walls: [[0, 0, 440, 84], [0, 0, 10, 440], [430, 0, 10, 440], [0, 424, 190, 16], [250, 424, 190, 16], [10, 84, 170, 30], [260, 84, 170, 30]],
    props: [
      { id: 'quay-ngan-hang', kind: 'bank-counter', box: [10, 114, 170, 32], h: 40 },
      { id: 'quay-buu-dien', kind: 'post-counter', box: [260, 114, 170, 32], h: 40 },
      { id: 'atm', kind: 'atm', box: [198, 86, 44, 26], h: 62 },
      { id: 'may-so', kind: 'number-machine', box: [206, 222, 28, 20], h: 44 },
      { id: 'ban-viet', kind: 'form-table', box: [24, 236, 92, 34], h: 30 },
      { id: 'ghe-cho', kind: 'wait-chairs', box: [40, 330, 120, 24], h: 24 },
      { id: 'thung-thu', kind: 'mailbox', box: [390, 226, 30, 22], h: 50 },
      { id: 'buu-kien', kind: 'parcel', box: [296, 330, 62, 30], h: 40 },
      { id: 'cay', kind: 'plant', box: [396, 338, 26, 20], h: 40 },
      { id: 'tuong-duoi', kind: 'wall-bottom', box: [0, 424, 440, 16], h: 16, gap: [190, 250] },
    ],
    spots: [
      { id: 'ra', kind: 'door', at: [220, 406], hit: [190, 398, 60, 42], to: 'pho-cty', vi: 'Ra phố' },
      { id: 'may-so', kind: 'number', at: [220, 268], hit: [202, 176, 36, 68], vi: 'Máy lấy số' },
      { id: 'nv-ngan-hang', kind: 'npc', pos: [92, 112], at: [92, 176], hit: [50, 32, 90, 114], scenes: ['truyen2-mo-tai-khoan'] },
      { id: 'nv-buu-dien', kind: 'npc', pos: [330, 112], at: [330, 176], hit: [288, 32, 84, 114], shelf: 'buu-dien', scenes: ['truyen2-buu-dien'] },
    ],
  },
  // Bệnh viện nhỏ: quầy đăng ký 접수, phòng khám ở giữa, quầy nhà thuốc 약국 bên phải.
  // Văn phòng nhà đất 부동산 trong khu phố.
  'nha-dat': {
    vi: 'Văn phòng nhà đất', w: 360, h: 400, start: [90, 350],
    walls: [[0, 0, 360, 84], [0, 0, 10, 400], [350, 0, 10, 400], [0, 384, 60, 16], [120, 384, 240, 16], [130, 84, 160, 34]],
    props: [
      { id: 'ban-moi-gioi', kind: 'agency-desk', box: [130, 118, 160, 34], h: 32 },
      { id: 'cay', kind: 'plant', box: [310, 96, 26, 20], h: 40 },
      { id: 'ghe', kind: 'sofa', box: [210, 246, 104, 28], h: 24 },
      { id: 'ban-tra', kind: 'low-table', box: [222, 296, 80, 34], h: 16 },
      { id: 'may-nuoc', kind: 'water', box: [22, 206, 22, 20], h: 46 },
      { id: 'tuong-duoi', kind: 'wall-bottom', box: [0, 384, 360, 16], h: 16 },
    ],
    spots: [
      { id: 'ra', kind: 'door', at: [90, 366], hit: [60, 358, 60, 42], to: 'pho', vi: 'Ra phố' },
      { id: 'moi-gioi', kind: 'npc', pos: [214, 116], at: [214, 184], hit: [172, 36, 84, 116], scenes: ['truyen2-tim-phong', 'truyen2-hop-dong-nha'] },
    ],
  },
  // Phòng gần ga: nhà mới, tường mỏng.
  'phong-gan': {
    vi: 'Phòng ở 한빛원룸', w: 360, h: 400, start: [90, 350],
    walls: [[0, 0, 360, 84], [0, 0, 10, 400], [350, 0, 10, 400], [0, 384, 60, 16], [120, 384, 240, 16]],
    props: [
      { id: 'tu-ao', kind: 'wardrobe', box: [16, 84, 56, 24], h: 74 },
      { id: 'bep', kind: 'kitchenette', box: [80, 84, 96, 26], h: 40 },
      { id: 'may-giat', kind: 'washer', box: [182, 84, 36, 26], h: 40 },
      { id: 'giuong', kind: 'bed', box: [240, 100, 104, 66], h: 22 },
      { id: 'ban', kind: 'low-table', box: [204, 266, 84, 40], h: 16 },
      { id: 'cay', kind: 'plant', box: [314, 336, 26, 20], h: 40 },
      { id: 'tuong-duoi', kind: 'wall-bottom', box: [0, 384, 360, 16], h: 16 },
    ],
    spots: [
      { id: 'ra', kind: 'door', at: [90, 366], hit: [60, 358, 60, 42], to: 'pho', vi: 'Ra phố' },
      { id: 'giuong', kind: 'bed', at: [292, 188], hit: [240, 78, 104, 88], vi: 'Giường' },
      { id: 'moi-gioi', kind: 'npc', pos: [150, 170], at: [150, 218], scenes: ['truyen2-phong-gan'], khi: ['truyen2-phong-gan'], hours: [[18 * 60, 24 * 60]] },
      { id: 'hang-xom', kind: 'npc', pos: [92, 196], at: [92, 244], scenes: ['truyen2-tieng-dan', 'truyen2-ve-moi', 'truyen2-tap-phong-van'], khi: ['truyen2-tieng-dan', 'truyen2-ve-moi', 'truyen2-tap-phong-van', 'truyen2-tan-gia'], hours: [[18 * 60, 24 * 60]] },
      { id: 'ba-kim', kind: 'npc', pos: [222, 254], at: [180, 290], scenes: ['truyen2-tan-gia'], khi: ['truyen2-tan-gia'], hours: [[18 * 60, 24 * 60]] },
      { id: 'minji', kind: 'npc', pos: [274, 254], at: [312, 290], scenes: [], khi: ['truyen2-tan-gia'], hours: [[18 * 60, 24 * 60]] },
    ],
  },
  // Phòng trên dốc: rẻ, rộng, đồ cũ, có nồi hơi 보일러 trên tường.
  'phong-re': {
    vi: 'Phòng ở 언덕빌라', w: 400, h: 400, start: [90, 350],
    walls: [[0, 0, 400, 84], [0, 0, 10, 400], [390, 0, 10, 400], [0, 384, 60, 16], [120, 384, 280, 16]],
    props: [
      { id: 'giuong', kind: 'bed', box: [16, 100, 104, 66], h: 22 },
      { id: 'lo-hoi', kind: 'boiler', box: [150, 84, 34, 14], h: 78 },
      { id: 'bep', kind: 'kitchenette', box: [200, 84, 96, 26], h: 40 },
      { id: 'tu-ao', kind: 'wardrobe', box: [316, 84, 60, 24], h: 74 },
      { id: 'ban', kind: 'low-table', box: [234, 266, 84, 40], h: 16 },
      { id: 'cay', kind: 'plant', box: [356, 336, 26, 20], h: 40 },
      { id: 'tuong-duoi', kind: 'wall-bottom', box: [0, 384, 400, 16], h: 16 },
    ],
    spots: [
      { id: 'ra', kind: 'door', at: [90, 366], hit: [60, 358, 60, 42], to: 'pho', vi: 'Ra phố' },
      { id: 'giuong', kind: 'bed', at: [68, 188], hit: [16, 78, 104, 88], vi: 'Giường' },
      { id: 'moi-gioi', kind: 'npc', pos: [210, 176], at: [210, 224], scenes: ['truyen2-phong-re'], khi: ['truyen2-phong-re'], hours: [[18 * 60, 24 * 60]] },
      { id: 'chu-nha', kind: 'npc', pos: [168, 146], at: [168, 194], scenes: ['truyen2-nuoc-lanh'], khi: ['truyen2-nuoc-lanh'], hours: [[18 * 60, 24 * 60]] },
      { id: 'hang-xom', kind: 'npc', pos: [130, 226], at: [130, 274], scenes: ['truyen2-chan-dien', 'truyen2-tap-phong-van'], khi: ['truyen2-chan-dien', 'truyen2-tap-phong-van', 'truyen2-tan-gia'], hours: [[18 * 60, 24 * 60]] },
      { id: 'ba-kim', kind: 'npc', pos: [252, 254], at: [210, 290], scenes: ['truyen2-tan-gia'], khi: ['truyen2-tan-gia'], hours: [[18 * 60, 24 * 60]] },
      { id: 'minji', kind: 'npc', pos: [304, 254], at: [342, 290], scenes: [], khi: ['truyen2-tan-gia'], hours: [[18 * 60, 24 * 60]] },
    ],
  },
  'benh-vien': {
    vi: 'Bệnh viện, nhà thuốc', w: 520, h: 440, start: [260, 390],
    walls: [[0, 0, 520, 84], [0, 0, 10, 440], [510, 0, 10, 440], [0, 424, 230, 16], [290, 424, 230, 16], [10, 84, 140, 30], [384, 84, 126, 30]],
    props: [
      { id: 'quay-dang-ky', kind: 'clinic-desk', box: [10, 114, 140, 32], h: 40 },
      { id: 'vach-1', kind: 'wall-clinic', box: [158, 84, 8, 66], h: 58 },
      { id: 'ban-bac-si', kind: 'doctor-desk', box: [178, 118, 88, 32], h: 30 },
      { id: 'giuong', kind: 'exam-bed', box: [284, 100, 76, 36], h: 24 },
      { id: 'vach-2', kind: 'wall-clinic', box: [370, 84, 8, 66], h: 58 },
      { id: 'quay-thuoc', kind: 'pharmacy-counter', box: [384, 114, 126, 32], h: 40 },
      { id: 'ghe-cho-1', kind: 'wait-chairs', box: [56, 256, 120, 24], h: 24 },
      { id: 'ghe-cho-2', kind: 'wait-chairs', box: [56, 336, 120, 24], h: 24 },
      { id: 'may-nuoc', kind: 'water', box: [474, 230, 22, 20], h: 46 },
      { id: 'cay', kind: 'plant', box: [470, 340, 26, 20], h: 40 },
      { id: 'tuong-duoi', kind: 'wall-bottom', box: [0, 424, 520, 16], h: 16, gap: [230, 290] },
    ],
    spots: [
      { id: 'ra', kind: 'door', at: [260, 406], hit: [230, 398, 60, 42], to: 'pho-cty', vi: 'Ra phố' },
      { id: 'y-ta', kind: 'npc', pos: [80, 112], at: [80, 176], hit: [38, 32, 84, 114], scenes: ['truyen2-kham-benh'] },
      { id: 'bac-si', kind: 'npc', pos: [236, 116], at: [236, 182], hit: [200, 34, 66, 116], scenes: [] },
      { id: 'duoc-si', kind: 'npc', pos: [446, 112], at: [446, 176], hit: [404, 32, 84, 114], shelf: 'thuoc', scenes: ['truyen2-nha-thuoc'] },
    ],
  },
};

/** Hai phòng thuê ở Mùa 2 (cùng đồ đạc, khác cách bày) và cờ chọn phòng. */
export const ROOMS = { 'phong-gan': 'chon-gan', 'phong-re': 'chon-re' };
/** Nhà hiện tại của người chơi: mã phòng thuê sau khi dọn nhà ở Mùa 2, còn trước đó là 'nha' (chung cư 행복아파트). */
export const homeOf = (seen = {}) => (seen['truyen2-chuyen-nha'] && Object.keys(ROOMS).find(id => seen[ROOMS[id]])) || 'nha';

/** Những nơi chỉ tới được cuối tuần (tàu cuối tuần ở ga 강남). */
export const WEEKEND_PLACES = ['cong-vien', 'cho', 'rap-phim', 'song-han'];
/** Cảnh nhắn tin trên điện thoại (cuối tuần, không cần ngồi bàn làm việc). */
export const PHONE = { id: 'dien-thoai', kind: 'phone', scenes: ['minji-ru-phim', 'minji-ru-phim-mua', 'minji-ru-song-han'] };
