// Nhật ký học theo ngày: số phút, số thẻ đã ôn, số thẻ mới, số buổi hoàn thành.
// log = { 'YYYY-MM-DD': { m, c, n, d, f } }, f = 1 là ngày nghỉ được "đóng băng chuỗi".
// Hàm thuần, ngày hôm nay truyền vào.
import { addDays } from './srs.js';

const EMPTY = { m: 0, c: 0, n: 0, d: 0, f: 0 };

export const dayLog = (log, key) => ({ ...EMPTY, ...(log[key] || {}) });

/** Cộng thêm vào nhật ký ngày `key`, vd. add(log, '2026-12-23', { m: 1 }). Trả về log mới. */
export function add(log, key, delta) {
  const cur = dayLog(log, key);
  for (const [k, v] of Object.entries(delta)) cur[k] = (cur[k] || 0) + v;
  return { ...log, [key]: cur };
}

/** Ngày có học: có phút học, có ôn thẻ hoặc hoàn thành buổi. */
export const active = (log, key) => { const x = dayLog(log, key); return x.m > 0 || x.c > 0 || x.d > 0; };

/** Ngày nghỉ đã dùng đóng băng chuỗi: không đếm vào chuỗi nhưng không làm đứt chuỗi. */
export const frozen = (log, key) => dayLog(log, key).f > 0;

/**
 * Chuỗi ngày học liên tiếp tính tới hôm nay (ngày đóng băng nối chuỗi nhưng không được đếm).
 * Hôm nay chưa học thì chuỗi vẫn còn nếu hôm qua có học (`today: false` để nhắc học).
 */
export function streak(log, today) {
  const learnedToday = active(log, today);
  let key = learnedToday ? today : addDays(today, -1), count = 0;
  for (; active(log, key) || frozen(log, key); key = addDays(key, -1)) if (active(log, key)) count++;
  return { count, today: learnedToday };
}

/**
 * Các ngày nghỉ (từ cũ đến mới) giữa ngày học gần nhất và hôm nay, chưa đóng băng.
 * Không có chuỗi để giữ (chưa học ngày nào trong `lookback` ngày) thì trả [].
 */
export function missedDays(log, today, lookback = 30) {
  const out = [];
  for (let i = 1; i <= lookback; i++) {
    const key = addDays(today, -i);
    if (active(log, key)) return out.reverse();
    if (!frozen(log, key)) out.push(key);
  }
  return [];
}

/**
 * Dùng đóng băng cho các ngày nghỉ nếu đủ số lượng (thiếu thì chuỗi đã đứt, giữ nguyên số đóng băng).
 * Trả về { log, left (còn lại), used (các ngày vừa đóng băng) }.
 */
export function applyFreezes(log, today, have) {
  const miss = missedDays(log, today);
  if (!miss.length || miss.length > have) return { log, left: have, used: [] };
  for (const key of miss) log = add(log, key, { f: 1 });
  return { log, left: have - miss.length, used: miss };
}

/** `n` ngày gần nhất (cũ → mới) kèm số liệu, để vẽ biểu đồ. */
export function lastDays(log, today, n = 7) {
  return Array.from({ length: n }, (_, i) => {
    const key = addDays(today, i - n + 1);
    return { key, ...dayLog(log, key) };
  });
}

/** Bỏ nhật ký cũ hơn `keep` ngày để localStorage không phình mãi. */
export function prune(log, today, keep = 400) {
  const cut = addDays(today, -keep);
  return Object.fromEntries(Object.entries(log).filter(([k]) => k >= cut));
}
