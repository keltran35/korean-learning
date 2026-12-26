// "Một năm ở Seoul", phần cuối tuần: đi chợ (giỏ có số lượng, trả giá), rạp phim (suất chiếu, phòng, ghế), hẹn Minji.
// Hàm thuần, không đụng DOM; ngày truyền vào dạng 'YYYY-MM-DD'.
import { native, sino, clockKo } from './games.js';
import { hash } from './town.js';

// ---- Chợ: giỏ là { chữ Hàn: số lượng }

/** Mỗi món lấy nhiều nhất bao nhiêu. */
export const QTY_MAX = 9;

/** Danh sách mua ở chợ hôm nay: 2 món khác nhau, mỗi món 2–5 cái, cố định theo ngày: { chữ Hàn: số lượng }. */
export function marketList(items, date) {
  const pool = [...items], out = {};
  let h = hash(`${date}-cho`);
  for (let i = 0; i < 2 && pool.length; i++) {
    const it = pool.splice(h % pool.length, 1)[0];
    h = hash(`${date}${h}`);
    out[it.ko] = 2 + (h % 4);
    h = hash(`${h}`);
  }
  return out;
}

/** Tổng tiền của giỏ (món không có trong `items` thì bỏ qua). */
export const cartTotal = (items, cart) => Object.entries(cart).reduce((n, [k, c]) => n + c * (items.find(g => g.ko === k)?.price || 0), 0);

/** Đọc giỏ: 사과 세 개하고 귤 다섯 개. `wrong`: đếm bằng số Hán-Hàn (삼 개), lỗi hay gặp để làm câu sai. */
export function cartKo(cart, wrong = false) {
  const parts = Object.entries(cart).map(([k, n]) => `${k} ${wrong ? sino(n) : native(n, true)} 개`);
  return parts.length < 2 ? parts[0] || '' : `${parts.slice(0, -1).join(', ')}하고 ${parts.at(-1)}`;
}
/** Giỏ bằng tiếng Việt: 3 táo, 5 quýt. */
export const cartVi = (cart, vi = {}) => Object.entries(cart).map(([k, n]) => `${n} ${(vi[k] || k).toLowerCase()}`).join(', ');

/** Giá sau khi xin bớt: giảm khoảng 10%, ít nhất 100, luôn chẵn trăm. */
export const haggle = total => (total <= 100 ? total : total - Math.max(100, Math.floor(total / 1000) * 100));

/** Cộng hai giỏ. */
export function addCart(a, b) {
  const r = { ...a };
  for (const [k, n] of Object.entries(b)) r[k] = (r[k] || 0) + n;
  return r;
}
/** Còn thiếu gì so với danh sách: { món: số còn thiếu }. */
export const cartMissing = (list, bought) => Object.fromEntries(Object.entries(list).map(([k, n]) => [k, n - (bought[k] || 0)]).filter(([, n]) => n > 0));

// ---- Rạp phim

/** Phim dài bao nhiêu phút, suất đầu, suất cuối, các suất của một phim cách nhau. */
export const FILM_LEN = 100;
const FIRST = 10 * 60, LAST = 21 * 60, EVERY = 150;
export const SEAT_ROWS = ['가', '나', '다', '라'];
export const SEAT_COLS = 6;

/** Suất chiếu hôm nay: [{ ko, vi, price, hall (1–3), times: [phút] }]. */
export function showTimes(films, date) {
  const turn = hash(date) % 3;
  return films.map((f, i) => ({
    ...f, hall: ((i + turn) % 3) + 1,
    times: Array.from({ length: 10 }, (_, k) => FIRST + i * 50 + k * EVERY).filter(t => t <= LAST),
  }));
}
/** Suất kế tiếp của một phim từ lúc `t`, null nếu đã hết suất. */
export const nextShow = (film, t) => film.times.find(x => x >= t) ?? null;

/** Ghế trên vé: [hàng, số], cố định theo ngày và phim. */
export function seatOf(date, ko) {
  const h = hash(date + ko);
  return [SEAT_ROWS[h % SEAT_ROWS.length], 1 + (Math.floor(h / 7) % SEAT_COLS)];
}
/** Giờ đọc bằng tiếng Hàn, kèm 오전/오후: 오후 두 시 십 분. */
export const timeKo = t => `${t < 720 ? '오전' : '오후'} ${clockKo(((Math.floor(t / 60) + 11) % 12) + 1, Math.floor(t % 60))}`;

/** Phim Minji muốn xem hôm nay. */
export const wishFilm = (films, date) => films[hash(`${date}-minji`) % films.length];

// ---- Hẹn Minji

/** Các giờ hẹn được chọn; tới muộn quá `LATE` phút là trễ hẹn; Minji tới trước giờ hẹn `EARLY` phút. */
export const MEET = [13 * 60, 15 * 60, 17 * 60];
export const LATE = 10;
export const EARLY = 20;
/** Giờ hẹn còn kịp chọn lúc `t` (cách ít nhất 30 phút; muộn quá thì chỉ còn giờ cuối). */
export const meetTimes = t => { const l = MEET.filter(m => m >= t + 30); return l.length ? l : MEET.slice(-1); };
