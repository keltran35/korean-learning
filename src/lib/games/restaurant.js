// Chủ đề "Gọi món" của Ôn nhanh (src/lib/games/quick.js): mỗi đêm vài khách, nghe khách gọi món rồi báo tiền. Hàm thuần, không đụng DOM.
import { shuffle, confusable } from './games.js';
import { sino, fmtWon, native } from '../korean/numbers.js';

/** Thực đơn, xếp theo thứ tự mở khoá (hạng càng cao càng nhiều món). `c`: đơn vị khi gọi (개, 병, 잔). */
export const MENU = [
  { ko: '김밥', vi: 'Cơm cuộn', icon: '🍙', price: 3500, c: '개' },
  { ko: '라면', vi: 'Mì gói', icon: '🍜', price: 4500, c: '개' },
  { ko: '떡볶이', vi: 'Bánh gạo cay', icon: '🌶️', price: 5000, c: '개' },
  { ko: '콜라', vi: 'Coca', icon: '🥤', price: 2000, c: '병' },
  { ko: '김치찌개', vi: 'Canh kimchi', icon: '🍲', price: 8000, c: '개' },
  { ko: '비빔밥', vi: 'Cơm trộn', icon: '🥗', price: 9000, c: '개' },
  { ko: '만두', vi: 'Bánh xếp', icon: '🥟', price: 6000, c: '개' },
  { ko: '커피', vi: 'Cà phê', icon: '☕', price: 4000, c: '잔' },
  { ko: '냉면', vi: 'Mì lạnh', icon: '🍝', price: 9500, c: '개' },
  { ko: '소주', vi: 'Rượu soju', icon: '🍶', price: 5000, c: '병' },
  { ko: '불고기', vi: 'Thịt bò xào', icon: '🥩', price: 13000, c: '개' },
  { ko: '맥주', vi: 'Bia', icon: '🍺', price: 5000, c: '병' },
  { ko: '삼겹살', vi: 'Thịt ba chỉ nướng', icon: '🥓', price: 15000, c: '개' },
  { ko: '치킨', vi: 'Gà rán', icon: '🍗', price: 19000, c: '개' },
];

/** Quán theo hạng `rank` (0–5, xem RANKS): số món trên thực đơn, số món tối đa và số lượng tối đa mỗi món khách gọi. */
export const shopOf = rank => {
  const r = Math.max(0, Math.min(5, rank | 0));
  return { dishes: Math.min(MENU.length, 6 + 2 * r), items: r >= 2 ? 2 : 1, qty: Math.min(3, 1 + r) };
};

/** Câu gọi món: "김밥 두 개하고 콜라 한 병 주세요." */
export const orderKo = items => `${items.map(it => `${it.dish.ko} ${native(it.qty, true)} ${it.dish.c}`).join('하고 ')} 주세요.`;
/** Món đã gọi viết bằng tiếng Việt: "🍙 Cơm cuộn ×2 + 🥤 Coca ×1". */
export const orderVi = items => items.map(it => `${it.dish.icon} ${it.dish.vi} ×${it.qty}`).join(' + ');
export const totalOf = items => items.reduce((s, it) => s + it.dish.price * it.qty, 0);

/**
 * Một đêm mở quán: `n` khách. Mỗi khách { items, say (câu gọi món), order: { options, answer },
 * total, pay: { options (cách đọc số tiền), answer } }.
 * Lựa chọn sai khi gọi món: đúng món sai số lượng, hoặc đổi một món khác. Lựa chọn sai khi báo tiền: số dễ nhầm.
 */
export function night(rank, n = 6, rng = Math.random) {
  const shop = shopOf(rank), menu = MENU.slice(0, shop.dishes);
  const pick = arr => arr[Math.floor(rng() * arr.length)];
  const qtyOf = () => 1 + Math.floor(rng() * shop.qty);
  const out = [];
  for (let k = 0; out.length < n && k < n * 20; k++) {
    const count = shop.items > 1 && rng() < 0.5 ? 2 : 1;
    const dishes = shuffle(menu, rng).slice(0, count);
    const items = dishes.map(dish => ({ dish, qty: qtyOf() }));
    const right = orderVi(items);
    if (out.some(c => orderVi(c.items) === right)) continue;
    // Lựa chọn sai: đổi số lượng một món, hoặc đổi một món bằng món khác.
    const wrong = new Set();
    for (let t = 0; wrong.size < 3 && t < 30; t++) {
      const j = Math.floor(rng() * items.length), alt = items.map(it => ({ ...it }));
      if (rng() < 0.5) alt[j].qty = alt[j].qty === 1 ? 2 : alt[j].qty - 1 + (rng() < 0.5 ? 0 : 2);
      else alt[j].dish = pick(menu.filter(d => !items.some(it => it.dish === d)));
      if (alt[j].qty > 0 && alt[j].dish) { const s = orderVi(alt); if (s !== right) wrong.add(s); }
    }
    const order = shuffle([right, ...wrong], rng);
    const total = totalOf(items);
    const near = shuffle(confusable(total), rng).slice(0, 3);
    for (let t = 1; near.length < 3; t++) if (!near.includes(total + 500 * t)) near.push(total + 500 * t);
    const nums = shuffle([total, ...near], rng);
    out.push({
      items, say: orderKo(items),
      order: { options: order, answer: order.indexOf(right) },
      total, pay: { options: nums.map(x => `${sino(x)} 원`), answer: nums.indexOf(total), nums },
    });
  }
  return out;
}

export { fmtWon };
