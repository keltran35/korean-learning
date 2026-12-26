// Lộ trình cá nhân: thời lượng buổi học và thứ tự các buổi theo hồ sơ người học.
import { PLAN } from './course.js';
import { DEFAULT_LEVEL, SKILLS } from './levels.js';

/** Các mức thời lượng mỗi ngày người học chọn được (phút). */
export const MINUTES = [15, 30, 45];

/**
 * Co giãn 5 phần của buổi học (PLAN, chuẩn 30 phút) theo số phút mỗi ngày.
 * Làm tròn theo phần dư lớn nhất để tổng đúng bằng `minutes`; phần nào cũng ít nhất 1 phút.
 */
export function planFor(minutes = 30) {
  const base = PLAN.reduce((a, p) => a + p[1], 0);
  const raw = PLAN.map(([, m]) => (m * minutes) / base);
  const out = raw.map(x => Math.max(1, Math.floor(x)));
  let left = minutes - out.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let k = 0; left > 0; k = (k + 1) % order.length, left--) out[order[k][1]]++;
  return PLAN.map(([name], i) => [name, out[i]]);
}

/**
 * Độ rộng cột thanh tiến độ tỉ lệ với số phút từng phần (giá trị cho thuộc tính style).
 * Cột nào cũng ít nhất rộng bằng từ dài nhất của nhãn, để chữ không bị bẻ giữa từ ở màn hẹp.
 */
export const planCols = plan => `grid-template-columns:${plan.map(([, m]) => `minmax(min-content,${m}fr)`).join(' ')}`;

/** Hồ sơ mặc định; giá trị lạ trong localStorage được đưa về hợp lệ. */
export function normalizeProfile(p = {}) {
  return {
    level: typeof p.level === 'string' ? p.level : DEFAULT_LEVEL,
    skills: Array.isArray(p.skills) ? SKILLS.filter(s => p.skills.includes(s)) : [],
    minutes: MINUTES.includes(p.minutes) ? p.minutes : 30,
  };
}

/**
 * Thứ tự học của một cấp: các buổi chính, xen bài đào sâu của kỹ năng đã chọn.
 * - `tracks`: [{ skill, lessons: [...] }], mỗi bài đào sâu cũng là một buổi có `id`.
 * - Bài có `after` (dòng "Sau ngày: N") xếp ngay sau buổi chính chứa ngày N
 *   (N vượt buổi cuối thì xếp sau buổi cuối).
 * - Bài không có `after`: sau buổi cuối của mỗi tuần (ngày 7, 14, …) chèn 1 bài cho mỗi kỹ năng.
 * Nhiều bài cùng chỗ thì theo thứ tự kỹ năng trong SKILLS. Bài còn dư xếp cuối lộ trình.
 */
export function buildPath(days, tracks = [], skills = []) {
  const chosen = SKILLS.filter(s => skills.includes(s)).map(s => tracks.find(t => t.skill === s)?.lessons || []);
  // Buổi chính cuối cùng bắt đầu không muộn hơn ngày `after` (buổi 78–82 chứa ngày 80).
  const anchorOf = after => days.reduce((k, d, i) => (d.n <= after ? i : k), -1);
  const anchored = new Map();
  for (const lessons of chosen) {
    for (const l of lessons.filter(x => x.after != null)) {
      const k = anchorOf(l.after);
      anchored.set(k, [...(anchored.get(k) || []), l]);
    }
  }
  const queues = chosen.map(ls => ls.filter(x => x.after == null)).filter(q => q.length);
  const out = [...(anchored.get(-1) || [])];
  const drain = () => { for (const q of queues) if (q.length) out.push(q.shift()); };
  days.forEach((d, i) => {
    out.push(d, ...(anchored.get(i) || []));
    const next = days[i + 1];
    if (!next || Math.ceil(next.n / 7) !== Math.ceil(d.n / 7)) drain();
  });
  while (queues.some(q => q.length)) drain();
  return out;
}
