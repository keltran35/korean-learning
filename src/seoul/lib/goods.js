// Hàng trong cửa hàng và danh sách mua.
import { MAP } from './map.js';
import { hash } from '../../lib/util.js';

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
