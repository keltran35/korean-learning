// Lịch của Một năm ở Seoul: ngày thật là ngày trong game; thứ, mùa, thời tiết, khoảng cách ngày.

// ---- Lịch: ngày thật → ngày trong game

/** Thứ trong tuần của 'YYYY-MM-DD' (0 = Chủ nhật … 6 = Thứ 7), tính theo lịch, không phụ thuộc múi giờ. */
export function weekday(date) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}
export const isWeekend = date => [0, 6].includes(weekday(date));
const DAY_NAMES = ['Chủ nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
export const dayName = date => DAY_NAMES[weekday(date)];

/** Mùa ở Seoul theo ngày game: xuân (3–5), hạ (6–8), thu (9–11), đông (12–2). */
export function seasonOf(date) {
  const month = Number(String(date || '').slice(5, 7));
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
}

/** Thời tiết trong game: { icon, ko, vi } (mã dùng luôn làm cờ thời tiết trong `## Lời chào:`). */
export const WEATHER = {
  quang: { icon: '☀️', ko: '맑아요', vi: 'Trời quang' },
  mua: { icon: '🌧️', ko: '비가 와요', vi: 'Trời mưa' },
  tuyet: { icon: '🌨️', ko: '눈이 와요', vi: 'Tuyết rơi' },
};
// Tỉ lệ ngày mưa (mùa đông: tuyết) theo mùa ở Seoul.
const WET = { spring: 0.2, summer: 0.36, autumn: 0.18, winter: 0.32 };
/** Thời tiết hôm `date`, suy từ ngày nên giữ nguyên cả ngày và khi chơi lại. */
export function weatherOf(date) {
  let h = 2166136261;
  for (const c of `troi-${date}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13;
  const season = seasonOf(date);
  if ((h >>> 0) / 2 ** 32 >= WET[season]) return 'quang';
  return season === 'winter' ? 'tuyet' : 'mua';
}

export const SEASON_NAMES = { spring: 'Mùa xuân', summer: 'Mùa hạ', autumn: 'Mùa thu', winter: 'Mùa đông' };

/** Sự kiện hôm `day` có mới xảy ra 1–3 ngày trước `date` không. */
export const isRecent = (day, date) => { const n = day && date ? daysBetween(day, date) : 0; return n >= 1 && n <= 3; };

/** Số ngày từ `a` tới `b` ('YYYY-MM-DD'). */
export const daysBetween = (a, b) => {
  const t = d => { const [y, m, n] = d.split('-').map(Number); return Date.UTC(y, m - 1, n); };
  return Math.round((t(b) - t(a)) / 864e5);
};
