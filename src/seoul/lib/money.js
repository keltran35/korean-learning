// Ví tiền mặt: mệnh giá, trả tiền, thối lại.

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
