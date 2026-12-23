// Ôn tập ngắt quãng (SRS) kiểu SM-2 rút gọn, giống Anki.
// Mỗi thẻ: mặt trước tiếng Việt, mặt sau tiếng Hàn. Ngày dạng 'YYYY-MM-DD' (giờ máy).
// Hàm thuần: ngày hôm nay luôn được truyền vào để test được.

/** Ngày 'YYYY-MM-DD' theo giờ địa phương. */
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Cộng `n` ngày vào ngày 'YYYY-MM-DD'. */
export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

/** Số ngày từ `a` tới `b` (b - a). */
export function daysBetween(a, b) {
  const t = k => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((t(b) - t(a)) / 86400000);
}

/** 4 mức tự chấm sau khi lật thẻ. */
export const GRADES = [
  ['again', 'Quên'],
  ['hard', 'Khó'],
  ['good', 'Nhớ'],
  ['easy', 'Dễ'],
];

const MIN_EASE = 1.3;

/** Thẻ mới, chưa ôn lần nào. */
export const newCard = (vi, src = '') => ({ vi, src, due: null, ivl: 0, ease: 2.5, reps: 0, lapses: 0 });

export const isNew = c => c.reps === 0 && c.due === null;

/**
 * Chấm một thẻ, trả về thẻ mới (không sửa thẻ cũ).
 * - again: quên → học lại, gặp lại ngay trong lượt ôn này, ngày mai ôn tiếp.
 * - hard / good / easy: khoảng cách tăng theo `ease` (hệ số dễ) của thẻ.
 */
export function grade(card, g, today) {
  let { ivl, ease, reps, lapses } = card;
  if (g === 'again') {
    return { ...card, ivl: 0, ease: Math.max(MIN_EASE, ease - 0.2), reps: 0, lapses: lapses + 1, due: today };
  }
  if (g === 'hard') {
    ivl = reps === 0 ? 1 : Math.max(ivl + 1, Math.round(ivl * 1.2));
    ease = Math.max(MIN_EASE, ease - 0.15);
  } else {
    const good = reps === 0 ? 1 : reps === 1 ? 3 : Math.max(ivl + 1, Math.round(ivl * ease));
    if (g === 'good') ivl = good;
    else {
      // "Dễ" luôn hẹn xa hơn "Nhớ" ít nhất 1 ngày.
      ivl = reps === 0 ? 4 : Math.max(good + 1, Math.round(ivl * ease * 1.3));
      ease += 0.15;
    }
  }
  return { ...card, ivl, ease: Math.round(ease * 100) / 100, reps: reps + 1, lapses, due: addDays(today, ivl) };
}

/** Chữ ngắn cho biết chấm mức `g` thì bao lâu nữa gặp lại: "hôm nay", "1 ngày", "2 tháng". */
export function nextLabel(card, g, today) {
  const n = daysBetween(today, grade(card, g, today).due);
  if (n <= 0) return 'hôm nay';
  if (n < 30) return `${n} ngày`;
  if (n < 365) return `${Math.round(n / 30)} tháng`;
  return `${Math.round(n / 365)} năm`;
}

/** Thêm các cặp { ko, vi } chưa có vào bộ thẻ. Trả về { store, added }. */
export function addCards(store, pairs, src = '') {
  const next = { ...store };
  let added = 0;
  for (const { ko, vi } of pairs) {
    if (!ko || !vi || next[ko]) continue;
    next[ko] = newCard(vi, src);
    added++;
  }
  return { store: next, added };
}

/**
 * Lượt ôn hôm nay: thẻ đến hạn (quá hạn lâu nhất trước), rồi thẻ mới
 * trong giới hạn `newLeft` (số thẻ mới còn được học hôm nay).
 * Trả về danh sách mã thẻ (chữ Hàn).
 */
export function queue(store, today, newLeft) {
  const entries = Object.entries(store);
  const due = entries.filter(([, c]) => !isNew(c) && c.due <= today)
    .sort((a, b) => (a[1].due < b[1].due ? -1 : a[1].due > b[1].due ? 1 : 0))
    .map(([k]) => k);
  const fresh = entries.filter(([, c]) => isNew(c)).slice(0, Math.max(0, newLeft)).map(([k]) => k);
  return [...due, ...fresh];
}

/** Đếm thẻ: tổng, mới (chưa học), đang học, đến hạn hôm nay. */
export function deckStats(store, today) {
  const cards = Object.values(store);
  const fresh = cards.filter(isNew).length;
  return {
    total: cards.length,
    fresh,
    learning: cards.length - fresh,
    due: cards.filter(c => !isNew(c) && c.due <= today).length,
  };
}

/** Số thẻ mới mỗi ngày theo thời lượng học: 15 phút → 5, 30 → 10, 45 → 15. */
export const newPerDay = minutes => Math.max(3, Math.round(minutes / 3));

/** Đưa thẻ đã học về hạn ôn hôm nay (vd. vừa trả lời sai trong game). Thẻ mới hoặc đã đến hạn thì giữ nguyên. */
export const dueToday = (card, today) => (isNew(card) || (card.due && card.due <= today) ? card : { ...card, due: today });
