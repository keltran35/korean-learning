// Đi lại trên bản đồ: va chạm, tìm đường, chỗ đứng gần, khung nhìn.
import { VIEW_W, VIEW_H } from './map.js';

/** Đứng cách chỗ làm việc bao xa thì làm được (đơn vị bản đồ). */
export const REACH = 30;
/** Bán kính thân người khi tính va chạm. */
export const BODY = 8;

export const inRect = (x, y, [rx, ry, rw, rd], pad = 0) => x > rx - pad && x < rx + rw + pad && y > ry - pad && y < ry + rd + pad;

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
