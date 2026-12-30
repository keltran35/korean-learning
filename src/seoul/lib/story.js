// Cốt truyện 6 chương và Sổ hành trình: chuyện tiếp theo, nhật ký, người quen, nơi đã đến, từ quanh mình. Hàm thuần.
import { clockText } from './clock.js';
import { MAP } from './map.js';
import { DECOR, THINGS } from './objects.js';
import { SLOTS } from './scenes.js';

/** Đọc các mục `## Chương: N – Tên`: { n, name, intro (lời mở chương), outro (dòng `Kết:`) }. */
export function parseChapters(md) {
  const out = [];
  let ch = null;
  for (const raw of String(md).replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    let m;
    if ((m = raw.match(/^## Chương:\s*(\d+)\s*[–-]\s*(.+)$/))) out.push((ch = { n: +m[1], name: m[2].trim(), intro: '', outro: '' }));
    else if (/^## /.test(raw)) ch = null;
    else if (!ch || !line) continue;
    else if ((m = line.match(/^Kết:\s*(.+)$/))) ch.outro = m[1];
    else ch.intro = [ch.intro, line].filter(Boolean).join(' ');
  }
  return out;
}

/** Các cảnh truyện theo thứ tự, bỏ cảnh thuộc nhánh người chơi đã không chọn (một mã cùng lượt rẽ nhánh đã có trong `seen`). */
export function storyScenes(scenes, seen = {}) {
  const story = scenes.filter(s => s.chapter > 0);
  const forks = story.flatMap(s => s.steps.filter(st => st.picks?.length).map(st => st.picks.map(p => p.code)));
  return story.filter(s => !(s.req && !seen[s.req] && forks.some(f => f.includes(s.req) && f.some(c => seen[c]))));
}

/** Chuyện tiếp theo chưa chơi (null nếu đã hết truyện). */
export const storyAhead = (scenes, seen = {}) => storyScenes(scenes, seen).find(s => !seen[s.id]) || null;

/** Hôm `date` đã chơi một cảnh truyện chưa (mỗi ngày nhiều nhất một cảnh). */
export const storyToday = (scenes, seen = {}, date = '') => scenes.some(s => s.chapter > 0 && seen[s.id] === date);

/** Mã cảnh truyện được mở hôm `date`; '' nếu hôm nay đã chơi một cảnh hoặc hết truyện. Dùng làm `ctx.story` của sceneOpen. */
export const storyNext = (scenes, seen = {}, date = '') => (storyToday(scenes, seen, date) ? '' : storyAhead(scenes, seen)?.id || '');

/**
 * Trang Truyện: mỗi chương { n, name, intro, outro, state: 'xong' | 'dang' | 'khoa', done, total, lines: [{ id, text, date }] }.
 * Hai nhánh chưa chọn đếm như một cảnh.
 */
export function storyBook(chapters, scenes, seen = {}) {
  const live = storyScenes(scenes, seen), ahead = storyAhead(scenes, seen);
  const codes = scenes.flatMap(s => s.steps.flatMap(st => (st.picks || []).slice(1).map(p => p.code)));
  return chapters.map(c => {
    const list = live.filter(s => s.chapter === c.n), lines = list.filter(s => seen[s.id]).map(s => ({ id: s.id, text: s.diary, date: seen[s.id] }));
    const total = list.filter(s => seen[s.id] || seen[s.req] || !codes.includes(s.req)).length;
    return { ...c, lines, done: lines.length, total, state: total > 0 && lines.length === total ? 'xong' : ahead?.chapter === c.n ? 'dang' : 'khoa' };
  });
}

/** Giờ, nơi, ngày gặp được một cảnh: "Buổi tối ở Khu phố, ngày thường tới 18:30, cuối tuần tới 21:00". */
export function whenText(scene) {
  const part = SLOTS.find(s => s.id === scene.slot), place = MAP[scene.place]?.vi || '';
  const spot = MAP[scene.place]?.spots.find(s => s.scenes?.includes(scene.id));
  const until = hours => clockText(hours.at(-1)[1]);
  const day = scene.days === 'cuoi' ? 'cuối tuần'
    : scene.days === 'thuong' ? 'ngày đi làm'
      : scene.slot === 'toi' && spot?.hours && spot.weekend ? `ngày thường tới ${until(spot.hours)}, cuối tuần tới ${until(spot.weekend)}`
        : 'ngày nào cũng được';
  return `Buổi ${part?.name.toLowerCase()} ở ${place}, ${day}`;
}

/**
 * Lời chỉ đường tới chuyện tiếp theo. `ctx` như sceneOpen, `nameOf(mã người)` trả tên hiện cho người chơi.
 * Trả về '' khi đã hết truyện.
 */
export function storyHint(scenes, { level = 'cap-1', isDone = () => false, rel = {}, seen = {}, date = '' }, nameOf = who => who) {
  const s = storyAhead(scenes, seen), n = Number(String(level).replace('cap-', '')) || 0;
  if (!s) return '';
  if (n < 1) return `Truyện mở khi bạn học Sơ cấp 1 tới buổi ${s.after}.`;
  if (n === 1 && !isDone(`cap-1:${s.after}`)) return `Chuyện tiếp theo mở sau buổi ${s.after} (Sơ cấp 1).`;
  const lack = [];
  if (s.req && !seen[s.req]) { const r = scenes.find(x => x.id === s.req); if (r) lack.push(`Trước hết: ${r.task.charAt(0).toLowerCase()}${r.task.slice(1)}.`); }
  if (s.need && (rel[s.need.who] || 0) < s.need.n) lack.push(`Cần thân hơn với ${nameOf(s.need.who)}: ❤️ ${rel[s.need.who] || 0}/${s.need.n}.`);
  if (lack.length) return lack.join(' ');
  if (storyToday(scenes, seen, date)) return 'Hôm nay đã có một chuyện rồi. Mai câu chuyện tiếp tục nhé!';
  return `${s.task}. ${whenText(s)}.`;
}

/** Trang Người quen: những người đã nói chuyện, thân nhất đứng trước: [{ who, rel, talks (số chuyện khác nhau đã nói) }]. */
export function friendsOf(scenes, { rel = {}, seen = {} }) {
  const talks = {};
  for (const s of scenes) if (seen[s.id]) talks[s.npc] = (talks[s.npc] || 0) + 1;
  return [...new Set([...Object.keys(talks), ...Object.keys(rel).filter(w => rel[w] > 0)])]
    .map(who => ({ who, rel: rel[who] || 0, talks: talks[who] || 0 })).sort((a, b) => b.rel - a.rel || b.talks - a.talks);
}

/** Trang Nơi đã đến, theo thứ tự bản đồ: [{ id, vi, date }], date null nếu chưa tới. Người chơi cũ chưa có `noi` thì suy từ cảnh đã chơi. */
export function placesOf(scenes, { noi = {}, seen = {} }) {
  const from = {};
  for (const s of scenes) if (seen[s.id] && !s.kind && (!from[s.place] || seen[s.id] < from[s.place])) from[s.place] = seen[s.id];
  return Object.keys(MAP).map(id => ({ id, vi: MAP[id].vi, date: noi[id] || from[id] || null }));
}

const NAMES = new Map([...Object.values(MAP).flatMap(m => m.props.map(p => p.kind)), ...Object.values(DECOR).flatMap(l => l.map(t => t.kind))]
  .filter(k => THINGS[k]).map(k => THINGS[k]));
/** Số tên đồ vật khác nhau chạm được trong cả thế giới. */
export const WORDS_TOTAL = NAMES.size;
/** Trang Từ quanh mình: các từ đã chạm, mới nhất đứng trước: [{ ko, vi, date }]. */
export const wordsOf = ({ tu = {} }) => Object.entries(tu).filter(([ko]) => NAMES.has(ko)).map(([ko, date]) => ({ ko, vi: NAMES.get(ko), date })).reverse()
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
