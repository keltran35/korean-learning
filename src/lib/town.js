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
 * `staff` = đứng sau quầy; `weekend` = giờ có mặt riêng cho cuối tuần; `hen` = chỉ tới khi có hẹn; `moi` = chỉ tới sau khi hôm nay đã chơi cảnh đó (vd. tin nhắn rủ đi); `hours` = [[từ, tới]] phút trong ngày người đó có mặt), shelf (kệ hàng `shelf`), look (đọc bảng),
 * pickup (quầy lấy đồ), sign (biển hiệu: `ko` là từ để đọc/tìm, `text` là chữ trên biển), train (lên tàu ở sân ga, `ok` = đúng
 * chiều tới công ty; `lines` = tàu cuối tuần, chọn một trong các nơi đó), hall (cửa phòng chiếu số `n`), rest (chỗ ngồi nghỉ cho qua giờ), cook (máy nấu mì), desk (bàn làm việc, các việc ở bàn `scenes`), printer (máy in).
 */
export const MAP = {
  pho: {
    vi: 'Khu phố', w: 720, h: 600, start: [125, 216],
    walls: [[0, 0, 720, 196], [0, 300, 320, 120], [400, 300, 320, 120], [0, 0, 6, 600], [714, 0, 6, 600], [0, 594, 720, 6]],
    props: [
      { id: 'nha', kind: 'apt', box: [20, 120, 210, 70], h: 120 },
      { id: 'tien-loi', kind: 'store', box: [256, 120, 208, 70], h: 120 },
      { id: 'ca-phe', kind: 'cafe', box: [490, 120, 210, 70], h: 120 },
      { id: 'cay-1', kind: 'tree', box: [236, 270, 14, 10], h: 0 },
      { id: 'cay-2', kind: 'tree', box: [470, 270, 14, 10], h: 0 },
      { id: 'cay-3', kind: 'tree', box: [40, 520, 14, 10], h: 0 },
      { id: 'ghe', kind: 'bench', box: [110, 500, 110, 22], h: 18 },
      { id: 'ga', kind: 'subway', box: [520, 480, 160, 80], h: 34 },
    ],
    spots: [
      { id: 'nha', kind: 'door', at: [125, 216], hit: [95, 120, 60, 80], to: 'nha', vi: 'Nhà bạn' },
      { id: 'ba-kim', kind: 'npc', pos: [186, 236], at: [186, 262], scenes: ['thu-hai-ba-kim', 'thang-may', 'ba-kim-chuyen-pho', 'ba-kim-nho-cho', 'nho-ba-kim', 've-nha'], hours: [[0, 9 * 60], [18 * 60, 18 * 60 + 30]], weekend: [[0, 21 * 60]] }, // ngày thường, tối 18:30 bà vào nhà: ở lại làm thêm thì lỡ gặp
      { id: 'tien-loi', kind: 'door', at: [360, 216], hit: [330, 120, 60, 80], to: 'tien-loi', scene: 'tien-loi', vi: 'Cửa hàng tiện lợi' },
      { id: 'ca-phe', kind: 'door', at: [595, 216], hit: [565, 120, 60, 80], to: 'ca-phe', scene: 'ca-phe', vi: 'Quán cà phê' },
      { id: 'ga', kind: 'door', at: [600, 462], hit: [520, 400, 160, 120], to: 'ga', vi: 'Ga 강남' },
      { id: 'bien-apt', kind: 'sign', at: [60, 216], hit: [30, 78, 190, 22], ko: '아파트', text: '행복아파트' },
      { id: 'bien-tien-loi', kind: 'sign', at: [300, 216], hit: [266, 78, 188, 22], ko: '편의점', text: '편의점 24' },
      { id: 'bien-ca-phe', kind: 'sign', at: [530, 216], hit: [500, 78, 190, 22], ko: '카페', text: '카페 봄' },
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
  // Khu văn phòng quanh ga 역삼: công ty, quán ăn trưa, ngân hàng (chưa mở), lối xuống ga.
  'pho-cty': {
    vi: 'Khu văn phòng 역삼', w: 720, h: 420, start: [600, 236],
    walls: [[0, 0, 720, 196], [0, 330, 720, 90], [0, 0, 6, 420], [714, 0, 6, 420]],
    props: [
      { id: 'cong-ty', kind: 'office', box: [20, 120, 250, 70], h: 150 },
      { id: 'quan-an', kind: 'restaurant', box: [300, 120, 200, 70], h: 110 },
      { id: 'ngan-hang', kind: 'bank', box: [530, 120, 170, 70], h: 120 },
      { id: 'cay-1', kind: 'tree', box: [280, 300, 14, 10], h: 0 },
      { id: 'cay-2', kind: 'tree', box: [40, 300, 14, 10], h: 0 },
      { id: 'ga', kind: 'subway', box: [520, 256, 160, 60], h: 30, sign: '역삼역', exit: '2번 출구' },
    ],
    spots: [
      { id: 'cong-ty', kind: 'door', at: [145, 216], hit: [115, 120, 60, 80], to: 'cong-ty', vi: 'Công ty' },
      { id: 'quan-an', kind: 'door', at: [400, 216], hit: [370, 130, 60, 70], to: 'quan-an', vi: 'Quán ăn' },
      { id: 'ga', kind: 'door', at: [600, 236], hit: [520, 250, 160, 70], to: 'tau-ve', vi: 'Ga 역삼' },
      { id: 'bien-cong-ty', kind: 'sign', at: [80, 216], hit: [30, 48, 230, 22], ko: '무역', text: '서울무역' },
      { id: 'bien-quan-an', kind: 'sign', at: [340, 216], hit: [310, 88, 180, 22], ko: '식당', text: '엄마손 식당' },
      { id: 'bien-ngan-hang', kind: 'sign', at: [660, 216], hit: [540, 78, 150, 22], ko: '은행', text: '은행' },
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
      { id: 'truong-phong', kind: 'npc', pos: [196, 98], at: [196, 160], hit: [156, 16, 80, 118], scenes: ['thu-hai-park', 'park-khen', 'park-cam-on', 'lich-hop'] },
      { id: 'minji', kind: 'npc', pos: [275, 198], at: [275, 262], hit: [235, 116, 80, 118], scenes: ['thu-hai-phim', 'thu-hai-song-han', 'gioi-thieu', 'minji-viet-nam', 'tim-do'], hours: [[0, 12 * 60], [13 * 60, 24 * 60]] },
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
      { id: 'minji-trua', kind: 'npc', who: 'minji', pos: [150, 222], at: [150, 280], hit: [128, 142, 44, 84], scenes: ['minji-ap-luc', 'chuyen-cuoi-tuan'], hours: [[12 * 60, 13 * 60]] },
    ],
  },
};

/** Những nơi chỉ tới được cuối tuần (tàu cuối tuần ở ga 강남). */
export const WEEKEND_PLACES = ['cong-vien', 'cho', 'rap-phim', 'song-han'];
/** Cảnh nhắn tin trên điện thoại (cuối tuần, không cần ngồi bàn làm việc). */
export const PHONE = { id: 'dien-thoai', kind: 'phone', scenes: ['minji-ru-phim', 'minji-ru-phim-mua', 'minji-ru-song-han'] };

/** Đứng cách chỗ làm việc bao xa thì làm được (đơn vị bản đồ). */
export const REACH = 30;
/** Bán kính thân người khi tính va chạm. */
export const BODY = 8;

const inRect = (x, y, [rx, ry, rw, rd], pad = 0) => x > rx - pad && x < rx + rw + pad && y > ry - pad && y < ry + rd + pad;

/** Một điểm có bị chặn không (tường, đồ vật, ngoài bản đồ; tính cả bán kính thân người). */
export function blocked(map, x, y) {
  if (x < BODY || y < BODY || x > map.w - BODY || y > map.h - BODY) return true;
  return map.walls.some(r => inRect(x, y, r, BODY)) || map.props.some(p => inRect(x, y, p.box, BODY));
}

/** Đi một bước (dx, dy) có trượt theo tường: chặn cả hai hướng thì đi theo một trục, không được thì đứng yên. */
export function slide(map, x, y, dx, dy) {
  if (!blocked(map, x + dx, y + dy)) return [x + dx, y + dy];
  if (dx && !blocked(map, x + dx, y)) return [x + dx, y];
  if (dy && !blocked(map, x, y + dy)) return [x, y + dy];
  return [x, y];
}

/** Đường thẳng giữa hai điểm có đi được không (lấy mẫu mỗi 4 đơn vị). */
function clear(map, [ax, ay], [bx, by]) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 4);
  for (let i = 1; i <= n; i++) if (blocked(map, ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)) return false;
  return true;
}

export const CELL = 10;
/** Lưới ô trống của từng bản đồ (bản đồ không đổi nên tính một lần). */
const grids = new WeakMap();

/**
 * Tìm đường từ `from` tới `to` (A* trên lưới ô CELL, đi được 8 hướng, không cắt góc vật cản).
 * Điểm đích bị chặn thì tới ô trống gần nhất. Trả về các điểm cần đi qua (đã nắn thẳng), không gồm điểm đầu;
 * [] nếu đã ở đích hoặc không có đường.
 */
export function findPath(map, from, to) {
  const W = Math.ceil(map.w / CELL), H = Math.ceil(map.h / CELL);
  const cx = i => i * CELL + CELL / 2;
  let free = grids.get(map);
  if (!free) {
    free = new Uint8Array(W * H);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) free[j * W + i] = blocked(map, cx(i), cx(j)) ? 0 : 1;
    grids.set(map, free);
  }
  const cell = ([x, y]) => [Math.max(0, Math.min(W - 1, Math.floor(x / CELL))), Math.max(0, Math.min(H - 1, Math.floor(y / CELL)))];
  const near = ([i, j]) => {
    // Ô trống gần nhất (theo vòng vuông lan dần).
    if (free[j * W + i]) return [i, j];
    for (let r = 1; r < Math.max(W, H); r++) {
      let best = null, bd = Infinity;
      for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) {
        if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
        const a = i + di, b = j + dj;
        if (a < 0 || b < 0 || a >= W || b >= H || !free[b * W + a]) continue;
        const d = di * di + dj * dj;
        if (d < bd) { bd = d; best = [a, b]; }
      }
      if (best) return best;
    }
    return null;
  };
  const s = near(cell(from)), g0 = cell(to), g = near(g0);
  if (!s || !g) return [];
  const goalPt = g[0] === g0[0] && g[1] === g0[1] && !blocked(map, to[0], to[1]) ? to : [cx(g[0]), cx(g[1])];
  const key = ([i, j]) => j * W + i;
  const gs = new Map([[key(s), 0]]), prev = new Map(), open = [[0, s]], done = new Set();
  const hh = ([i, j]) => Math.hypot(i - g[0], j - g[1]);
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (open[k][0] < open[bi][0]) bi = k;
    const [, c] = open.splice(bi, 1)[0];
    const kc = key(c);
    if (done.has(kc)) continue;
    done.add(kc);
    if (c[0] === g[0] && c[1] === g[1]) break;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const n = [c[0] + di, c[1] + dj];
      if (n[0] < 0 || n[1] < 0 || n[0] >= W || n[1] >= H || !free[key(n)]) continue;
      if (di && dj && (!free[c[1] * W + n[0]] || !free[n[1] * W + c[0]])) continue;
      const ng = gs.get(kc) + (di && dj ? Math.SQRT2 : 1);
      if (ng < (gs.get(key(n)) ?? Infinity)) { gs.set(key(n), ng); prev.set(key(n), c); open.push([ng + hh(n), n]); }
    }
  }
  if (!done.has(key(g))) return [];
  const cells = [];
  for (let c = g; c && key(c) !== key(s); c = prev.get(key(c))) cells.unshift(c);
  const pts = [...cells.slice(0, -1).map(([i, j]) => [cx(i), cx(j)]), goalPt];
  // Nắn thẳng: bỏ các điểm giữa nếu đi thẳng được.
  const out = [];
  let cur = from;
  for (let k = 0; k < pts.length; k++) {
    let far = k;
    while (far + 1 < pts.length && clear(map, cur, pts[far + 1])) far++;
    out.push(pts[far]);
    cur = pts[far];
    k = far;
  }
  return out;
}

/** Tiến về điểm `p` tối đa `step`; trả về [x, y, tới nơi chưa]. */
export function stepTo([x, y], [px, py], step) {
  const d = Math.hypot(px - x, py - y);
  return d <= step ? [px, py, true] : [x + ((px - x) / d) * step, y + ((py - y) / d) * step, false];
}

/** Chỗ làm việc gần nhất trong tầm với, hoặc null. */
export function spotNear(spots, x, y) {
  let best = null, bd = REACH;
  for (const s of spots) { const d = Math.hypot(s.at[0] - x, s.at[1] - y); if (d <= bd) { bd = d; best = s; } }
  return best;
}

/** Điểm chạm chứa điểm (x, y) trên màn hình, ưu tiên vùng nhỏ nhất (vd. người đứng trước cửa). */
export function spotAt(spots, x, y) {
  return spots.filter(s => s.hit && inRect(x, y, s.hit)).sort((a, b) => a.hit[2] * a.hit[3] - b.hit[2] * b.hit[3])[0] || null;
}

// ---- Tên đồ vật: chạm vào vật thì hiện tên tiếng Hàn và nghĩa

/** Tên theo loại đồ vật (`kind` của props và DECOR): [tiếng Hàn, nghĩa]. */
export const THINGS = {
  apt: ['아파트', 'chung cư'], store: ['편의점', 'cửa hàng tiện lợi'], cafe: ['카페', 'quán cà phê'],
  tree: ['나무', 'cái cây'], bench: ['벤치', 'ghế dài'], 'park-bench': ['벤치', 'ghế dài'], subway: ['지하철역', 'ga tàu điện ngầm'],
  office: ['회사', 'công ty'], restaurant: ['식당', 'quán ăn'], bank: ['은행', 'ngân hàng'], pond: ['연못', 'hồ nước nhỏ'],
  lamp: ['가로등', 'đèn đường'], light: ['신호등', 'đèn giao thông'], car: ['자동차', 'ô tô'], taxi: ['택시', 'xe taxi'],
  bin: ['쓰레기통', 'thùng rác'], stop: ['버스 정류장', 'trạm xe buýt'], road: ['도로', 'đường xe chạy'], crosswalk: ['횡단보도', 'vạch qua đường'],
  bush: ['덤불', 'bụi cây'], pavilion: ['정자', 'đình nghỉ mát'], flowerbed: ['꽃밭', 'bồn hoa'], duck: ['오리', 'con vịt'], window: ['창문', 'cửa sổ'], flower: ['화분', 'chậu hoa, chậu cây'], plant: ['화분', 'chậu hoa, chậu cây'],
  aircon: ['에어컨', 'máy điều hoà'], tank: ['물탱크', 'bồn nước'], laundry: ['빨래', 'quần áo phơi'], parasol: ['파라솔', 'dù che nắng'],
  door: ['문', 'cửa'], stairs: ['계단', 'cầu thang'], lift: ['엘리베이터', 'thang máy'], train: ['지하철', 'tàu điện ngầm'],
  ticket: ['교통카드 충전기', 'máy nạp thẻ giao thông'], gate: ['개찰구', 'cổng soát vé'],
  fridge: ['냉장고', 'tủ lạnh'], 'shelf-com': ['진열대', 'kệ hàng'], 'shelf-mi': ['진열대', 'kệ hàng'], counter: ['계산대', 'quầy tính tiền'],
  'cafe-counter': ['카운터', 'quầy gọi món'], 'food-counter': ['계산대', 'quầy tính tiền'], pickup: ['픽업대', 'quầy lấy đồ'],
  menu: ['메뉴판', 'bảng thực đơn'], table: ['테이블', 'cái bàn'], desk: ['책상', 'bàn làm việc'], cabinet: ['캐비닛', 'tủ tài liệu'], printer: ['프린터', 'máy in'],
  computer: ['컴퓨터', 'máy tính'], board: ['화이트보드', 'bảng trắng'], water: ['정수기', 'máy lọc nước'], room: ['회의실', 'phòng họp'],
  chair: ['의자', 'cái ghế'], microwave: ['전자레인지', 'lò vi sóng'], coffee: ['커피 머신', 'máy pha cà phê'], cup: ['컵', 'cái cốc'],
  cake: ['케이크', 'bánh ngọt'], pot: ['냄비', 'cái nồi'],
  'stall-fruit': ['과일 가게', 'sạp trái cây'], 'stall-veg': ['채소 가게', 'sạp rau củ'], 'stall-food': ['분식집', 'sạp đồ ăn vặt'], crate: ['상자', 'cái thùng'], handcart: ['손수레', 'xe đẩy hàng'],
  'market-sign': ['간판', 'biển hiệu'], scale: ['저울', 'cái cân'], griddle: ['철판', 'chảo gang phẳng'], 'ticket-counter': ['매표소', 'quầy bán vé'], 'snack-counter': ['매점', 'quầy bắp nước'],
  river: ['강', 'dòng sông'], bridge: ['다리', 'cây cầu'], railing: ['난간', 'lan can'], 'stall-ramen': ['편의점', 'cửa hàng tiện lợi'], 'ramen-machine': ['라면 기계', 'máy nấu mì'],
  'picnic-table': ['테이블', 'cái bàn'], bike: ['자전거', 'xe đạp'],
  sofa: ['소파', 'ghế sô-pha'], poster: ['포스터', 'áp phích phim'], popcorn: ['팝콘 기계', 'máy làm bỏng ngô'], hall: ['상영관', 'phòng chiếu phim'], showtimes: ['상영 시간표', 'bảng giờ chiếu phim'], banner: ['현수막', 'băng rôn'],
  vending: ['자판기', 'máy bán hàng tự động'],
};

/**
 * Đồ vật ngoài `props`: { kind, hit } ([x, y, rộng, cao] trên màn hình). `d3`: chỉ có trong cảnh 3D. `solo`: được chạm
 * trước cả cửa, kệ nằm chồng lên nó. `walk`: mặt đường đi được, chạm thì vẫn đi tới. Đèn, xe, thùng rác của khu phố
 * có vị trí `x`, `y` để src/ui/seoul-3d.js dựng đúng chỗ.
 */
const lampAt = (x, y, side = 1) => ({ kind: 'lamp', d3: true, x, y, side, hit: [side > 0 ? x - 5 : x - 23, y - 88, 28, 92] });
/** Ô tô 3D to hơn số đo gốc bao nhiêu lần. */
export const CAR_SCALE = 1.25;
const carAt = (x, y, long, body, o = {}) => ({ kind: o.taxi ? 'taxi' : 'car', d3: true, solo: true, x, y, long, body, ...o, hit: [x, y - 29, long * CAR_SCALE, 66] });
const flat = (kind, list, o = { d3: true }) => list.map(hit => ({ kind, hit, ...o }));
// Ghế hai bên mỗi bàn (quán cà phê, quán ăn).
const CHAIRS = Object.fromEntries(['ca-phe', 'quan-an'].map(loc => [loc, flat('chair', MAP[loc].props.filter(p => p.kind === 'table')
  .flatMap(({ box: [x, y, w, d] }) => [x - 19, x + w - 1].map(cx => [cx, y + d / 2 - 30, 20, 38])))]));
export const DECOR = {
  pho: [
    lampAt(14, 303), lampAt(288, 303, -1), lampAt(702, 303, -1), lampAt(470, 417, -1), lampAt(30, 417),
    carAt(66, 305, 74, '#f0a43c', { taxi: true, right: false }), carAt(184, 305, 70, '#f4f5f6', { right: false }),
    carAt(484, 382, 78, '#4a8ecb', { right: true }), carAt(604, 382, 72, '#d85c52', { right: true }),
    ...[232, 466].map(x => ({ kind: 'bin', d3: true, x, y: 172, hit: [x, 152, 20, 34] })),
    { kind: 'light', d3: true, x: 414, y: 304, hit: [403, 218, 22, 90] },
    { kind: 'stop', hit: [82, 412, 44, 112] },
    { kind: 'crosswalk', walk: true, hit: [320, 300, 80, 120] },
    ...flat('road', [[0, 300, 320, 120], [400, 300, 320, 120]], {}),
    ...flat('window', [[34, 126, 20, 32], [64, 126, 20, 32], [164, 126, 20, 32], [194, 126, 20, 32], [268, 130, 56, 46], [396, 130, 56, 46], [504, 136, 48, 34], [638, 136, 48, 34]]),
    ...flat('flower', [[30, 156, 28, 15], [60, 156, 28, 15], [160, 156, 28, 15], [190, 156, 28, 15], [504, 170, 48, 14], [638, 170, 48, 14], [632, 2, 56, 30]]),
    ...flat('aircon', [[84, 0, 28, 30], [280, 0, 28, 30], [316, 0, 28, 30]]),
    ...flat('tank', [[36, 0, 32, 40]]), ...flat('laundry', [[138, 2, 72, 32]]), ...flat('parasol', [[529, 0, 62, 42]]),
    ...flat('bush', [[-60, 588, 840, 40]]),
  ],
  'pho-cty': [
    lampAt(20, 334), lampAt(236, 334), lampAt(500, 334, -1), lampAt(706, 334, -1),
    carAt(80, 338, 74, '#f4f5f6', { right: false }), carAt(330, 338, 74, '#f0a43c', { taxi: true, right: false }),
    carAt(190, 384, 78, '#5b6b8c', { right: true }), carAt(560, 384, 72, '#58a36b', { right: true }),
    ...flat('road', [[0, 330, 720, 90]], {}),
    ...flat('window', [...Array.from({ length: 6 }, (_, i) => [34 + i * 38.6, 78, 29, 28]), [314, 142, 46, 32], [440, 142, 46, 32], [546, 128, 34, 48], [650, 128, 34, 48]]),
    ...flat('aircon', [[42, -28, 100, 30], [558, 0, 28, 24], [638, 0, 28, 24]]),
  ],
  'tien-loi': [...flat('door', [[60, 380, 60, 40]], {}), ...flat('microwave', [[216, 166, 34, 32]]), ...flat('coffee', [[316, 159, 26, 40]])],
  'ca-phe': [...flat('door', [[60, 380, 60, 40]], {}), ...flat('menu', [[40, 8, 116, 64]], {}), ...flat('cup', [[172, 14, 112, 20]]), ...flat('coffee', [[238, 46, 38, 30]]), ...flat('cake', [[236, 70, 42, 36]]), ...CHAIRS['ca-phe']],
  'quan-an': [...flat('door', [[60, 380, 60, 40]], {}), ...flat('menu', [[30, 8, 150, 60]], {}), ...flat('pot', [[234, 38, 24, 24], [80, 210, 20, 18], [240, 250, 20, 18], [100, 310, 20, 18]]), ...CHAIRS['quan-an']],
  'cong-ty': [
    ...flat('lift', [[150, 440, 60, 40]], {}), ...flat('window', [[18, 12, 64, 50], [98, 12, 64, 50]], {}),
    ...flat('board', [[176, 14, 74, 44]]), ...flat('room', [[262, 10, 80, 66]], {}),
    ...flat('computer', [[137, 70, 32, 32], [47, 170, 32, 32], [237, 170, 32, 32]]), ...flat('chair', [[106, 158, 22, 34]]),
  ],
  // Vịt ra hồ vào mùa ấm (`warm`); vị trí dùng chung với src/ui/seoul-3d-places.js.
  'cong-vien': [
    ...[[372, 150, 1], [424, 172, -1], [396, 184, 1]].map(([x, y, side]) => ({ kind: 'duck', d3: true, warm: true, solo: true, x, y, side, hit: [x - 11, y - 14, 22, 20] })),
    ...flat('bush', [[-60, 424, 270, 40], [350, 424, 270, 40]]),
  ],
  cho: [
    ...flat('scale', [[212, 108, 24, 30]]), ...flat('griddle', [[436, 116, 56, 24]]), ...flat('bush', [[-60, 446, 330, 40], [370, 446, 330, 40]]),
  ],
  'song-han': [...flat('bridge', [[0, 38, 640, 36]], {}), ...flat('river', [[0, 74, 640, 40]], {}), ...flat('bush', [[-60, 446, 330, 40], [370, 446, 330, 40]])],
  'rap-phim': [...flat('door', [[180, 418, 60, 42]], {}), ...flat('showtimes', [[18, 4, 128, 48]], {}), ...flat('hall', [1, 2, 3].map(n => [110 + n * 72, 6, 52, 84]), {}), ...flat('popcorn', [[292, 184, 34, 46]])],
  ga: [...flat('stairs', [[140, 10, 80, 66]], {}), ...flat('train', [[0, 260, 60, 250], [300, 260, 60, 250]], {}), ...flat('vending', [[296, 36, 46, 78]])],
};

/** Vùng chạm của một đồ vật trong `props`. */
const propHit = ({ kind, box: [x, y, w, d], h }) => (kind === 'tree' ? [x + w / 2 - 28, y + d / 2 - 70, 56, 74] : kind === 'lamp' ? [x - 9, y - h, w + 18, d + h] : [x, y - h, w, d + h]);

/**
 * Đồ vật ở điểm (x, y), ưu tiên vật nhỏ nhất (cửa sổ trước toà nhà): { kind, ko, vi, solo, walk } hoặc null.
 * `in3d`: đang vẽ cảnh 3D (có thêm xe, đèn đường…); `winter`: mùa đông hồ đóng băng, không có vịt.
 */
export function thingAt(loc, x, y, in3d = false, winter = false) {
  const all = [
    ...MAP[loc].props.filter(p => THINGS[p.kind]).map(p => ({ kind: p.kind, hit: propHit(p) })),
    ...(DECOR[loc] || []).filter(t => (in3d || !t.d3) && !(winter && t.warm)),
  ];
  const t = all.filter(v => inRect(x, y, v.hit)).sort((a, b) => a.hit[2] * a.hit[3] - b.hit[2] * b.hit[3])[0];
  return t ? { kind: t.kind, ko: THINGS[t.kind][0], vi: THINGS[t.kind][1], solo: !!t.solo, walk: !!t.walk } : null;
}

/**
 * Camera (góc trên trái của khung nhìn, đơn vị bản đồ). `view`: { w, h, top, bottom } là cỡ khung nhìn và phần bị
 * thanh trên/dưới che. Nhân vật ở giữa phần còn thấy, không lộ ra ngoài mép bản đồ; bản đồ nhỏ hơn phần còn thấy
 * thì đặt giữa.
 */
export function cameraAt(x, y, map, view = { w: VIEW_W, h: VIEW_H }) {
  const axis = (p, size, len, lo, hi) => {
    const avail = len - lo - hi;
    if (size <= avail) return 0 - (lo + (avail - size) / 2);
    return Math.max(0 - lo, Math.min(size - len + hi, p - lo - avail / 2)) + 0;
  };
  // Chân nhân vật ở y; đặt giữa thân (cao hơn chân ~30) để thấy cả người.
  return [axis(x, map.w, view.w, 0, 0), axis(y - 30, map.h, view.h, view.top || 0, view.bottom || 0)];
}

/** Hướng nhìn theo hướng đi. */
export const dirOf = (dx, dy) => (Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');

// ---- Đồng hồ trong game (phút tính từ 0:00). Chỉ chạy theo hành động, không theo giờ thật.

export const START = 7 * 60 + 50;   // ra khỏi nhà lúc 7:50
export const WORK = 9 * 60;         // vào làm (tới công ty muộn hơn là đi làm muộn)
export const LUNCH = 12 * 60;       // nghỉ trưa 12:00–13:00
export const BACK = 13 * 60;
export const OFF = 18 * 60;         // tan làm
export const MIDNIGHT = 24 * 60;    // quá nửa đêm thì tự về ngủ
/** Phút trong game cho mỗi việc; `ride` = đi tàu một ga, `lost` = thêm khi lên nhầm chiều tàu. */
export const COST = { reply: 1, retry: 1, talk: 1, pay: 1, wait: 3, pick: 0.5, ride: 4, lost: 10 };
/** Đi bộ: số đơn vị bản đồ mỗi phút trong game. */
export const WALK = 120;

export const clockText = t => {
  const m = Math.floor(t);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Khung giờ theo giờ trong game: sáng tới 12:00, trưa tới 13:00, chiều tới 18:00, sau đó là tối. */
export const slotAt = t => (t < LUNCH ? 'sang' : t < BACK ? 'trua' : t < OFF ? 'chieu' : 'toi');

/** Người có mặt lúc `t` không (theo `hours`, cuối tuần theo `weekend` nếu có; không ghi thì luôn có mặt). */
export const present = (spot, t, weekend = false) => {
  const hours = (weekend && spot.weekend) || spot.hours;
  return !hours || hours.some(([a, b]) => t >= a && t < b);
};

/** Mốc giờ tiếp theo khi ngồi làm việc ở bàn: tới giờ nghỉ trưa, tới giờ tan làm; null nếu đã hết giờ làm. */
export const workUntil = t => (t < LUNCH ? LUNCH : t < BACK ? BACK : t < OFF ? OFF : null);

// ---- Tiền mặt: ví là số tờ/xu mỗi mệnh giá.

export const DENOMS = [50000, 10000, 5000, 1000, 500, 100];
export const BILL = n => n >= 1000;
/** Ví lúc mới sang Seoul: 50.000원. */
export const START_CASH = { 10000: 3, 5000: 2, 1000: 8, 500: 2, 100: 10 };
/** Tiền tiêu mỗi ngày (cho tới khi có lương ở đợt sau): 25.000원 (đủ ăn trưa, cà phê, đồ ăn sáng). */
export const DAILY_CASH = { 10000: 2, 1000: 5 };
/** Lương tuần: vào ví ngày cuối tuần đầu tiên mở game nếu tuần đó có đi làm (weekPayDue trong world.js). */
export const WEEK_PAY = { 10000: 2 };

export const cashTotal = c => DENOMS.reduce((s, d) => s + d * (c?.[d] || 0), 0);

/** Cộng hai ví (bỏ mệnh giá bằng 0). */
export function addCash(a, b) {
  const r = {};
  for (const d of DENOMS) { const n = (a?.[d] || 0) + (b?.[d] || 0); if (n > 0) r[d] = n; }
  return r;
}

/** Tiền thối: ít tờ nhất (mệnh giá lớn trước). */
export function changeOf(n) {
  const r = {};
  for (const d of DENOMS) { const k = Math.floor(n / d); if (k) { r[d] = k; n -= k * d; } }
  return r;
}

/**
 * Trả `total` bằng các tờ/xu `given` lấy từ ví `cash`.
 * Trả về { ok: false, short } nếu đưa thiếu (hoặc ví không đủ những tờ đó), hoặc
 * { ok: true, change, cash: ví sau khi trả và nhận tiền thối, exact: đưa vừa đủ,
 *   waste: có tờ/xu đưa thừa (bỏ ra vẫn đủ tiền) }.
 */
export function pay(cash, given, total) {
  for (const d of DENOMS) if ((given[d] || 0) > (cash[d] || 0)) return { ok: false, short: total };
  const paid = cashTotal(given);
  if (paid < total) return { ok: false, short: total - paid };
  const left = {};
  for (const d of DENOMS) { const n = (cash[d] || 0) - (given[d] || 0); if (n > 0) left[d] = n; }
  const change = paid - total;
  return {
    ok: true, change, exact: change === 0,
    waste: DENOMS.some(d => given[d] && paid - d >= total),
    cash: addCash(left, changeOf(change)),
  };
}

// ---- Hàng trong cửa hàng (content/the-gioi/*.md, mục "## Hàng: <nơi>")

/**
 * Đọc hàng: `## Hàng: tien-loi` rồi mỗi dòng `- 우유 = Sữa · 1500 · tu-lanh` (chữ Hàn = nghĩa · giá won · kệ),
 * thêm `· mượn` nếu tên là từ mượn, `· tuyết` nếu chỉ bán ngày tuyết rơi (`snow`). Trả về { nơi: [{ ko, vi, price, shelf, loan }] }.
 */
export function parseGoods(md) {
  const out = {};
  let cur = null;
  for (const raw of String(md).replace(/\r/g, '').split('\n')) {
    let m;
    if ((m = raw.match(/^## Hàng:\s*([a-z0-9-]+)\s*$/))) { cur = out[m[1]] = []; continue; }
    if (/^## /.test(raw)) { cur = null; continue; }
    if (!cur || !(m = raw.match(/^-\s+(.+?)\s=\s(.+?)\s·\s([\d.]+)\s·\s([a-z0-9-]+)(?:\s·\s(mượn))?(?:\s·\s(tuyết))?\s*$/))) continue;
    // `· mượn`: tên là từ mượn (커피, 바나나…), người học Nhập môn đọc ra là đoán được nghĩa.
    cur.push({ ko: m[1].trim(), vi: m[2].trim(), price: Number(m[3].replace(/\./g, '')), shelf: m[4], loan: !!m[5], ...(m[6] && { snow: true }) });
  }
  return out;
}

/** Kiểm tra hàng: nơi và kệ có trên bản đồ, giá là bội của 100, không trùng tên. Trả về danh sách lỗi. */
export function checkGoods(goods) {
  const errs = [];
  for (const [place, items] of Object.entries(goods)) {
    const map = MAP[place];
    if (!map) { errs.push(`Hàng: chưa có nơi "${place}" trên bản đồ`); continue; }
    const shelves = new Set(map.spots.map(s => s.shelf || s.kind));
    const seen = new Set();
    for (const it of items) {
      if (!shelves.has(it.shelf)) errs.push(`Hàng ${place}: "${it.ko}" để ở kệ lạ "${it.shelf}"`);
      if (!(it.price > 0) || it.price % 100) errs.push(`Hàng ${place}: giá "${it.ko}" phải là bội của 100`);
      if (seen.has(it.ko)) errs.push(`Hàng ${place}: trùng "${it.ko}"`);
      seen.add(it.ko);
    }
  }
  return errs;
}

export const hash = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

/** Danh sách mua hôm nay: `n` món khác nhau, cố định theo ngày. */
export function shoppingList(items, date, n = 2) {
  const pool = [...items];
  const out = [];
  let h = hash(date);
  while (pool.length && out.length < n) { out.push(pool.splice(h % pool.length, 1)[0].ko); h = hash(date + h); }
  return out;
}

/** Gọi tên các món bằng tiếng Hàn: 우유 / 우유하고 김밥 / 우유, 빵하고 김밥. */
export function listKo(names) {
  if (names.length <= 1) return names[0] || '';
  return `${names.slice(0, -1).join(', ')}하고 ${names.at(-1)}`;
}

/** So giỏ hàng với danh sách: { missing: món cần mà chưa lấy, extra: món lấy mà không cần }. */
export function checkBag(list, bag) {
  return { missing: list.filter(k => !bag.includes(k)), extra: bag.filter(k => !list.includes(k)) };
}
