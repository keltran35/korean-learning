// Đồ vật chạm được để học tên: tên tiếng Hàn theo loại và đồ trang trí ngoài `props` của bản đồ.
import { MAP } from './map.js';
import { inRect } from './move.js';

// ---- Tên đồ vật: chạm vào vật thì hiện tên tiếng Hàn và nghĩa

/** Tên theo loại đồ vật (`kind` của props và DECOR): [tiếng Hàn, nghĩa]. */
export const THINGS = {
  apt: ['아파트', 'chung cư'], store: ['편의점', 'cửa hàng tiện lợi'], cafe: ['카페', 'quán cà phê'],
  tree: ['나무', 'cái cây'], bench: ['벤치', 'ghế dài'], 'park-bench': ['벤치', 'ghế dài'], subway: ['지하철역', 'ga tàu điện ngầm'],
  office: ['회사', 'công ty'], restaurant: ['식당', 'quán ăn'], bank: ['은행', 'ngân hàng'], hospital: ['병원', 'bệnh viện'], pond: ['연못', 'hồ nước nhỏ'],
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
  'bank-counter': ['은행 창구', 'quầy giao dịch ngân hàng'], 'post-counter': ['우체국 창구', 'quầy bưu điện'], atm: ['현금 인출기', 'máy rút tiền (ATM)'],
  'number-machine': ['번호표 기계', 'máy lấy số thứ tự'], 'form-table': ['테이블', 'cái bàn'], 'wait-chairs': ['의자', 'cái ghế'], mailbox: ['우체통', 'thùng thư'], parcel: ['소포', 'bưu kiện'],
  'clinic-desk': ['접수처', 'quầy đăng ký khám'], 'doctor-desk': ['책상', 'bàn làm việc'], 'exam-bed': ['침대', 'cái giường'], 'pharmacy-counter': ['약국', 'nhà thuốc'],
  medicine: ['약', 'thuốc'], 'eye-chart': ['시력 검사표', 'bảng đo thị lực'], clock: ['시계', 'đồng hồ'],
  'villa-new': ['원룸', 'nhà có phòng một gian cho thuê'], 'villa-old': ['빌라', 'nhà chung cư thấp tầng'], agency: ['부동산', 'văn phòng nhà đất'], 'agency-desk': ['책상', 'bàn làm việc'],
  listings: ['게시판', 'bảng tin'], map: ['지도', 'bản đồ'], bed: ['침대', 'cái giường'], wardrobe: ['옷장', 'tủ quần áo'], kitchenette: ['싱크대', 'bồn rửa, bếp nhỏ'],
  washer: ['세탁기', 'máy giặt'], boiler: ['보일러', 'nồi hơi sưởi và nước nóng'], 'low-table': ['상', 'bàn thấp ngồi bệt'], stove: ['가스레인지', 'bếp ga'],
  vending: ['자판기', 'máy bán hàng tự động'],
};

/**
 * Đồ vật ngoài `props`: { kind, hit } ([x, y, rộng, cao] trên màn hình). `d3`: chỉ có trong cảnh 3D. `solo`: được chạm
 * trước cả cửa, kệ nằm chồng lên nó. `walk`: mặt đường đi được, chạm thì vẫn đi tới. Đèn, xe, thùng rác của khu phố
 * có vị trí `x`, `y` để src/seoul/3d/stage.js dựng đúng chỗ.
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
    lampAt(924, 303, -1), lampAt(1160, 303, -1), lampAt(850, 417), lampAt(1060, 417, -1),
    carAt(910, 305, 74, '#7a8fb0', { right: false }), carAt(720, 382, 76, '#f4f5f6', { right: true }), carAt(960, 382, 74, '#58a36b', { right: true }),
    ...[232, 466, 1021].map(x => ({ kind: 'bin', d3: true, x, y: 172, hit: [x, 152, 20, 34] })),
    { kind: 'light', d3: true, x: 414, y: 304, hit: [403, 218, 22, 90] },
    { kind: 'stop', hit: [82, 412, 44, 112] },
    { kind: 'crosswalk', walk: true, hit: [320, 300, 80, 120] },
    ...flat('road', [[0, 300, 320, 120], [400, 300, 780, 120]], {}),
    ...flat('window', [[34, 126, 20, 32], [64, 126, 20, 32], [164, 126, 20, 32], [194, 126, 20, 32], [268, 130, 56, 46], [396, 130, 56, 46], [504, 136, 48, 34], [638, 136, 48, 34],
      ...[738, 770, 802, 834].map(x => [x, 92, 20, 26]), [738, 142, 22, 34], [832, 142, 22, 34], [904, 138, 22, 40], [986, 138, 22, 40], ...[1056, 1090, 1124].map(x => [x, 104, 22, 20]), [1054, 144, 20, 30], [1138, 144, 20, 30]]),
    ...flat('flower', [[30, 156, 28, 15], [60, 156, 28, 15], [160, 156, 28, 15], [190, 156, 28, 15], [504, 170, 48, 14], [638, 170, 48, 14], [632, 2, 56, 30]]),
    ...flat('aircon', [[84, 0, 28, 30], [280, 0, 28, 30], [316, 0, 28, 30], [742, -20, 28, 28]]),
    ...flat('tank', [[36, 0, 32, 40], [1064, -8, 32, 40]]), ...flat('laundry', [[138, 2, 72, 32]]), ...flat('parasol', [[529, 0, 62, 42]]),
    ...flat('bush', [[-60, 588, 1300, 40]]),
  ],
  'pho-cty': [
    lampAt(20, 334), lampAt(236, 334), lampAt(500, 334, -1), lampAt(706, 334, -1),
    carAt(80, 338, 74, '#f4f5f6', { right: false }), carAt(330, 338, 74, '#f0a43c', { taxi: true, right: false }),
    carAt(190, 384, 78, '#5b6b8c', { right: true }), carAt(560, 384, 72, '#58a36b', { right: true }),
    lampAt(946, 334, -1), carAt(790, 338, 76, '#d85c52', { right: false }),
    ...flat('road', [[0, 330, 960, 90]], {}),
    ...flat('window', [...Array.from({ length: 6 }, (_, i) => [34 + i * 38.6, 78, 29, 28]), [314, 142, 46, 32], [440, 142, 46, 32], [608, 128, 34, 48], [654, 128, 34, 48], ...[746, 786, 858, 898].map(x => [x, 94, 28, 26]), [748, 142, 40, 34], [882, 142, 40, 34]]),
    ...flat('aircon', [[42, -28, 100, 30], [558, 0, 28, 24], [638, 0, 28, 24]]),
  ],
  'ngan-hang': [...flat('door', [[190, 398, 60, 42]], {}), ...flat('clock', [[206, 8, 28, 28]], {}), ...flat('computer', [[18, 72, 34, 32]]), ...flat('scale', [[390, 74, 34, 30]])],
  'nha-dat': [...flat('door', [[60, 358, 60, 42]], {}), ...flat('listings', [[18, 10, 104, 58]], {}), ...flat('map', [[250, 12, 84, 50]], {}), ...flat('computer', [[140, 76, 34, 32]])],
  'phong-gan': [...flat('door', [[60, 358, 60, 42]], {}), ...flat('window', [[238, 12, 96, 48]], {}), ...flat('stove', [[138, 58, 30, 18]])],
  'phong-re': [...flat('door', [[60, 358, 60, 42]], {}), ...flat('window', [[36, 14, 60, 42]], {}), ...flat('stove', [[258, 58, 30, 18]])],
  'benh-vien': [...flat('door', [[230, 398, 60, 42]], {}), ...flat('eye-chart', [[296, 14, 34, 46]], {}), ...flat('medicine', [[392, 14, 110, 44]], {}), ...flat('computer', [[18, 72, 34, 32], [184, 80, 32, 32]])],
  'tien-loi': [...flat('door', [[60, 380, 60, 40]], {}), ...flat('microwave', [[216, 166, 34, 32]]), ...flat('coffee', [[316, 159, 26, 40]])],
  'ca-phe': [...flat('door', [[60, 380, 60, 40]], {}), ...flat('menu', [[40, 8, 116, 64]], {}), ...flat('cup', [[172, 14, 112, 20]]), ...flat('coffee', [[238, 46, 38, 30]]), ...flat('cake', [[236, 70, 42, 36]]), ...CHAIRS['ca-phe']],
  'quan-an': [...flat('door', [[60, 380, 60, 40]], {}), ...flat('menu', [[30, 8, 150, 60]], {}), ...flat('pot', [[234, 38, 24, 24], [80, 210, 20, 18], [240, 250, 20, 18], [100, 310, 20, 18]]), ...CHAIRS['quan-an']],
  'cong-ty': [
    ...flat('lift', [[150, 440, 60, 40]], {}), ...flat('window', [[18, 12, 64, 50], [98, 12, 64, 50]], {}),
    ...flat('board', [[176, 14, 74, 44]]), ...flat('room', [[262, 10, 80, 66]], {}),
    ...flat('computer', [[137, 70, 32, 32], [47, 170, 32, 32], [237, 170, 32, 32]]), ...flat('chair', [[106, 158, 22, 34]]),
  ],
  // Vịt ra hồ vào mùa ấm (`warm`); vị trí dùng chung với src/seoul/3d/places.js.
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
