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
 * Điểm chạm: door (sang nơi `to`, tới chỗ `enter` của nơi đó), npc (người, cảnh `scene`; `staff` = đứng sau quầy ở `pos`),
 * shelf (kệ hàng `shelf`), look (đọc bảng), pickup (quầy lấy đồ).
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
      { id: 'ba-kim', kind: 'npc', pos: [186, 236], at: [186, 262], scene: 'thang-may' },
      { id: 'tien-loi', kind: 'door', at: [360, 216], hit: [330, 120, 60, 80], to: 'tien-loi', scene: 'tien-loi', vi: 'Cửa hàng tiện lợi' },
      { id: 'ca-phe', kind: 'door', at: [595, 216], hit: [565, 120, 60, 80], to: 'ca-phe', scene: 'ca-phe', vi: 'Quán cà phê' },
      { id: 'nguoi-ga', kind: 'npc', pos: [470, 470], at: [470, 496], scene: 'ga-tau' },
      { id: 'ga', kind: 'door', at: [600, 462], hit: [520, 400, 160, 120], to: 'ga', vi: 'Lối xuống ga' },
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
      { id: 'nv-tien-loi', kind: 'npc', staff: true, pos: [290, 250], at: [290, 318], hit: [250, 170, 90, 126], scene: 'tien-loi', vi: 'Quầy thu ngân' },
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
      { id: 'nv-cafe', kind: 'npc', staff: true, pos: [220, 98], at: [220, 158], hit: [180, 20, 80, 114], scene: 'ca-phe', vi: 'Quầy gọi món' },
      { id: 'pickup', kind: 'pickup', at: [318, 158], hit: [286, 50, 64, 84], vi: 'Quầy lấy đồ' },
    ],
  },
};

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
export const TRAIN = 8 * 60 + 30;   // phải xuống ga trước 8:30 để kịp vào làm 9:00
/** Phút trong game cho mỗi việc. */
export const COST = { reply: 1, retry: 1, talk: 1, pay: 1, wait: 3, pick: 0.5 };
/** Đi bộ: số đơn vị bản đồ mỗi phút trong game. */
export const WALK = 120;

export const clockText = t => {
  const m = Math.floor(t);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Khung giờ (để tô màu trời) theo giờ trong game. */
export const slotAt = t => (t < 11 * 60 ? 'sang' : t < 14 * 60 ? 'trua' : t < 18 * 60 ? 'chieu' : 'toi');

// ---- Tiền mặt: ví là số tờ/xu mỗi mệnh giá.

export const DENOMS = [50000, 10000, 5000, 1000, 500, 100];
export const BILL = n => n >= 1000;
/** Ví lúc mới sang Seoul: 50.000원. */
export const START_CASH = { 10000: 3, 5000: 2, 1000: 8, 500: 2, 100: 10 };
/** Tiền tiêu mỗi ngày (cho tới khi có lương ở đợt sau): 15.000원. */
export const DAILY_CASH = { 10000: 1, 1000: 5 };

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
 * Đọc hàng: `## Hàng: tien-loi` rồi mỗi dòng `- 우유 = Sữa · 1500 · tu-lanh` (chữ Hàn = nghĩa · giá won · kệ).
 * Trả về { nơi: [{ ko, vi, price, shelf }] }.
 */
export function parseGoods(md) {
  const out = {};
  let cur = null;
  for (const raw of String(md).replace(/\r/g, '').split('\n')) {
    let m;
    if ((m = raw.match(/^## Hàng:\s*([a-z0-9-]+)\s*$/))) { cur = out[m[1]] = []; continue; }
    if (/^## /.test(raw)) { cur = null; continue; }
    if (!cur || !(m = raw.match(/^-\s+(.+?)\s=\s(.+?)\s·\s([\d.]+)\s·\s([a-z0-9-]+)\s*$/))) continue;
    cur.push({ ko: m[1].trim(), vi: m[2].trim(), price: Number(m[3].replace(/\./g, '')), shelf: m[4] });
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

const hash = s => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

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
