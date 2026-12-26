// Lời chào thường ngày của người quen, nhớ chuyện vừa xảy ra.
import { pair, CODE_FLAGS, FILLS } from './scenes.js';
import { isRecent, WEATHER } from './calendar.js';

// ---- Lời chào thường ngày (mục `## Lời chào: người`), nhớ chuyện cũ theo sự kiện

/**
 * Đọc lời chào: dòng `- 한국어 = nghĩa` (chào thường) hoặc `- cờ: 한국어 = nghĩa` (chỉ nói 1–3 ngày sau sự kiện `cờ`,
 * là mã cảnh hoặc CODE_FLAGS). Trả về { người: [{ flag, ko, vi }] }.
 */
export function parseGreets(md) {
  const out = {};
  let who = null;
  for (const raw of String(md).replace(/\r/g, '').split('\n')) {
    let m;
    if ((m = raw.match(/^## Lời chào:\s*([a-z0-9-]+)\s*$/))) { who = m[1]; out[who] ??= []; }
    else if (/^## /.test(raw)) who = null;
    else if (who && (m = raw.trim().match(/^-\s+(?:([a-z0-9-]+):\s+)?(.+)$/))) out[who].push({ flag: m[1] || '', ...pair(m[2]) });
  }
  return out;
}

/**
 * Chọn lời chào hôm `date`: có sự kiện xảy ra trong 1–3 ngày trước (`seen`) thì nói câu nhớ chuyện đó (sự kiện mới nhất),
 * không thì một câu chào thường hoặc câu có cờ là thời tiết hôm nay (`weather`), đổi theo ngày. Không có câu nào thì null.
 */
export function greetFor(lines = [], seen = {}, date = '', salt = '', weather = '') {
  const recent = lines.filter(l => l.flag && isRecent(seen[l.flag], date))
    .sort((a, b) => (seen[b.flag] > seen[a.flag] ? 1 : seen[b.flag] < seen[a.flag] ? -1 : 0));
  if (recent.length) return recent[0];
  const plain = lines.filter(l => !l.flag || l.flag === weather);
  if (!plain.length) return null;
  const h = [...`${date}${salt}`].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7);
  return plain[h % plain.length];
}

/** Kiểm tra lời chào: người có thật, cờ là mã cảnh, CODE_FLAGS hoặc thời tiết (WEATHER), câu có nghĩa. */
export function checkGreets(greets, scenes, people) {
  const errs = [];
  for (const [who, lines] of Object.entries(greets)) {
    if (!people.has(who)) errs.push(`Lời chào: người lạ "${who}"`);
    if (!lines.some(l => !l.flag)) errs.push(`Lời chào ${who}: cần ít nhất một câu chào thường (không có cờ)`);
    for (const l of lines) {
      if (!l.vi) errs.push(`Lời chào ${who}: "${l.ko}" thiếu nghĩa`);
      // dung-gio-3 tính theo hôm nay nên không bao giờ rơi vào "1–3 ngày trước".
      if (l.flag === 'dung-gio-3') errs.push(`Lời chào ${who}: cờ dung-gio-3 chỉ dùng cho Cần cờ`);
      if (l.flag && !Object.hasOwn(WEATHER, l.flag) && !CODE_FLAGS.includes(l.flag) && !scenes.some(s => s.id === l.flag)) errs.push(`Lời chào ${who}: cờ lạ "${l.flag}"`);
      for (const f of l.ko.match(/\{[^{}]+\}/g) || []) if (!FILLS.includes(f.slice(1, -1))) errs.push(`Lời chào ${who}: chỗ điền lạ ${f}`);
    }
  }
  return errs;
}
