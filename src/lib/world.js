// "Một năm ở Seoul": thế giới ảo luyện giao tiếp. Mỗi ngày thật là một ngày trong game (thứ 2–6 đi làm,
// thứ 7–CN nghỉ). Người chơi tự đi lại trong khu phố (bản đồ, đồng hồ, ví: src/lib/town.js), chạm vào người để
// nói chuyện theo cảnh viết trong content/the-gioi/*.md. Hàm thuần, không đụng DOM; ngày truyền vào dạng
// 'YYYY-MM-DD' để test được.
import { compare } from './dictation.js';
import { START, START_CASH, DAILY_CASH, WEEK_PAY, DENOMS, addCash, MAP } from './town.js';

/** Khung giờ trong ngày, theo thứ tự. */
export const SLOTS = [
  { id: 'sang', name: 'Sáng', icon: '🌅' },
  { id: 'trua', name: 'Trưa', icon: '☀️' },
  { id: 'chieu', name: 'Chiều', icon: '🌤️' },
  { id: 'toi', name: 'Tối', icon: '🌙' },
];
const SKY_BY_NAME = { 'trời quang': 'quang', 'mưa': 'mua', 'tuyết': 'tuyet' };
const SLOT_BY_NAME = Object.fromEntries(SLOTS.map(s => [s.name.toLowerCase(), s.id]));

/** Cách trả lời, khó dần theo số lần đã chơi tốt cảnh đó (độ thạo 0–3). */
export const MODES = ['chon', 'ghep', 'go', 'noi'];
export const MODE_NAMES = { chon: 'Chọn câu', ghep: 'Ghép câu', go: 'Tự gõ', noi: 'Nói' };
export const MASTERY_MAX = 3;

// ---- Đọc cảnh từ Markdown (định dạng: mục "Thế giới ảo" trong CONTRIBUTING.md)

/** Hành động chèn giữa cảnh (dòng `! mã`): trả tiền mặt ở quầy, in tài liệu, chọn giờ hẹn. */
export const ACTS = ['tra-tien', 'in', 'hen'];

/**
 * Chỗ điền trong câu, thay lúc chơi: tên người chơi (Hàn, Việt; kèm 이에요/예요, 이야/야 theo patchim),
 * hàng trong giỏ và tổng tiền (đọc bằng số Hán-Hàn, và viết bằng số); đi chợ: giỏ có số lượng (`đếm`, `đếm-sai` đếm nhầm
 * bằng số Hán-Hàn) và giá đã bớt; món đang gọi; rạp phim: tên phim, giờ chiếu, phòng, ghế; `chuyện`: việc người chơi đã làm
 * cuối tuần rồi (weekendStory trong weekend.js; `chuyện-trống` nói trống không, `chuyện-sai` sai thì).
 */
export const FILLS = ['tên', 'tên-vi', 'tên+이에요', 'tên+이야', 'hàng', 'hàng-vi', 'giá', 'giá-số',
  'chuyện', 'chuyện-vi', 'chuyện-trống', 'chuyện-sai', 'đếm', 'đếm-sai', 'đếm-vi', 'giá-bớt', 'giá-bớt-số', 'món', 'món-vi', 'phim', 'phim-vi', 'giờ', 'giờ-số', 'phòng', 'phòng-số', 'ghế', 'ghế-số'];

const pair = s => {
  const [ko, vi = ''] = s.split(/\s=\s/);
  return { ko: ko.trim(), vi: vi.trim() };
};

/**
 * Đọc các cảnh trong Markdown. Mỗi cảnh:
 *   ## Cảnh: ca-phe – Mua cà phê
 *   Khung: Sáng · Nơi: ca-phe · Người: nv-cafe · Mở sau: 45 · Việc: Mua cà phê mang đi · Cần thân: minji 2 · Ngày: thường
 *   (tuỳ chọn: Cần cờ: mã cảnh đã từng chơi hoặc sự kiện trong CODE_FLAGS · Một lần: có (chơi xong một lần là thôi) · Tùy chọn: có (việc không bắt buộc))
 *   (Thời tiết: trời quang, mưa, tuyết (chỉ diễn ra những ngày như vậy) · Mới đây: mã / mã (một trong các sự kiện này xảy ra 1–3 ngày trước, mỗi lần xảy ra chỉ nhắc một lần))
 *   (bản rút gọn cho người học Nhập môn thêm: Cấp: Nhập môn · Thay cho: mã cảnh Sơ cấp 1 cùng chỗ; Mở sau tính theo buổi Nhập môn)
 *   > nv-cafe: 어서 오세요. = Xin mời vào.      (nhân vật nói)
 *   * Bạn đưa thẻ.                              (lời dẫn)
 *   ! tra-tien                                  (hành động: mở ví trả tiền, xem ACTS)
 *   + 아메리카노 주세요. = Cho tôi americano. | ghi chú   (câu đáp hay nhất, đúng 1 câu sau mỗi lượt hỏi)
 *     Chấp nhận: 아메리카노 한 잔 주세요 / …       (cách nói khác cũng đúng khi tự gõ, nói)
 *   ~ 아메리카노 줘. = … | ghi chú                (hiểu được nhưng chưa hợp, vd. sai mức lịch sự)
 *   - 아메리카노예요. = … | ghi chú                (sai, người kia không hiểu, phải nói lại)
 * Trả về [{ id, name, slot, place, npc, after (buổi Sơ cấp 1, hoặc Nhập môn nếu lv = 0), lv (0 | 1), alt (cảnh được thay), task, need: { who, n } | null, days: 'thuong'|'cuoi'|'ca',
 *   steps: [{ type: 'say', who, ko, vi, replies: [{ kind: '+'|'~'|'-', ko, vi, note }], accept: [] } | { type: 'note', text }
 *   | { type: 'act', act }] }]. Câu có thể chứa chỗ điền {tên}, {giá}… (FILLS), thay bằng fillScene trước khi chơi.
 */
export function parseScenes(md) {
  const scenes = [];
  let sc = null, last = null;
  for (const raw of String(md).replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    let m;
    if ((m = raw.match(/^## Cảnh:\s*([a-z0-9-]+)\s*[–-]\s*(.+)$/))) {
      sc = { id: m[1], name: m[2].trim(), slot: '', place: '', npc: '', after: 0, lv: 1, alt: '', kind: '', task: '', need: null, days: 'thuong', req: '', once: false, opt: false, sky: [], fresh: [], steps: [] };
      scenes.push(sc);
      last = null;
    } else if (/^## /.test(raw)) {
      // Mục khác (vd. "## Hàng:") kết thúc cảnh đang đọc.
      sc = null;
      last = null;
    } else if (!sc || !line) {
      continue;
    } else if (/^Khung:/.test(line)) {
      for (const part of line.split(' · ')) {
        const [k, ...v] = part.split(':'), val = v.join(':').trim();
        const key = k.trim();
        if (key === 'Khung') sc.slot = SLOT_BY_NAME[val.toLowerCase()] || '';
        else if (key === 'Nơi') sc.place = val;
        else if (key === 'Người') sc.npc = val;
        else if (key === 'Mở sau') sc.after = Number(val) || 0;
        else if (key === 'Việc') sc.task = val;
        else if (key === 'Cấp') sc.lv = val === 'Nhập môn' ? 0 : -1;
        else if (key === 'Thay cho') sc.alt = val;
        else if (key === 'Kiểu') sc.kind = val === 'email' ? 'email' : val === 'tin nhắn' ? 'tin' : '?';
        else if (key === 'Ngày') sc.days = val === 'cuối tuần' ? 'cuoi' : val === 'cả tuần' ? 'ca' : 'thuong';
        else if (key === 'Cần thân') { const [who, n] = val.split(/\s+/); sc.need = { who, n: Number(n) || 1 }; }
        else if (key === 'Cần cờ') sc.req = val;
        else if (key === 'Thời tiết') sc.sky = val.split(',').map(x => SKY_BY_NAME[x.trim().toLowerCase()] || '?');
        else if (key === 'Mới đây') sc.fresh = val.split('/').map(x => x.trim()).filter(Boolean);
        else if (key === 'Một lần') sc.once = val === 'có' || '?';
        else if (key === 'Tùy chọn') sc.opt = val === 'có' || '?';
      }
    } else if ((m = line.match(/^>\s*([a-z0-9-]+):\s*(.+)$/))) {
      last = { type: 'say', who: m[1], ...pair(m[2]), replies: [], accept: [] };
      sc.steps.push(last);
    } else if ((m = line.match(/^!\s*([a-z0-9-]+)$/))) {
      sc.steps.push({ type: 'act', act: m[1] });
      last = null;
    } else if ((m = line.match(/^\*\s+(.+)$/))) {
      sc.steps.push({ type: 'note', text: m[1] });
      last = null;
    } else if ((m = line.match(/^([+~-])\s+(.+)$/)) && last) {
      const [body, note = ''] = m[2].split(/\s\|\s/);
      last.replies.push({ kind: m[1], ...pair(body), note: note.trim() });
    } else if ((m = line.match(/^Chấp nhận:\s*(.+)$/)) && last) {
      last.accept.push(...m[1].split(' / ').map(x => x.trim()).filter(Boolean));
    }
  }
  return scenes;
}

/** Câu đáp hay nhất của một lượt (null nếu lượt đó không cần đáp). */
export const bestReply = step => step.replies?.find(r => r.kind === '+') || null;

/**
 * Kiểm tra cảnh: mỗi lượt có đáp thì đúng 1 câu '+', có ít nhất 1 lựa chọn khác; khung, nơi, người hợp lệ.
 * `known`: { places: Set, people: Set }. Trả về danh sách lỗi (chuỗi), rỗng là ổn.
 */
export function checkScenes(scenes, known) {
  const errs = [], ids = new Set();
  for (const s of scenes) {
    const at = `Cảnh ${s.id}`;
    if (ids.has(s.id)) errs.push(`${at}: trùng mã`);
    ids.add(s.id);
    if (!s.slot) errs.push(`${at}: thiếu hoặc sai Khung (Sáng, Trưa, Chiều, Tối)`);
    if (!known.places.has(s.place)) errs.push(`${at}: chưa có hình cho nơi "${s.place}"`);
    if (!known.people.has(s.npc)) errs.push(`${at}: chưa có nhân vật "${s.npc}"`);
    if (s.need && !known.people.has(s.need.who)) errs.push(`${at}: Cần thân với người lạ "${s.need.who}"`);
    if (!s.task) errs.push(`${at}: thiếu Việc`);
    if (s.lv < 0) errs.push(`${at}: Cấp chỉ ghi được "Nhập môn"`);
    if (s.kind === '?') errs.push(`${at}: Kiểu chỉ ghi được "email" hoặc "tin nhắn"`);
    if (s.alt && !scenes.some(x => x.id === s.alt && x.lv === 1)) errs.push(`${at}: Thay cho cảnh lạ "${s.alt}"`);
    if (s.req && !CODE_FLAGS.includes(s.req) && !scenes.some(x => x.id === s.req)) errs.push(`${at}: Cần cờ lạ "${s.req}" (phải là mã cảnh hoặc ${CODE_FLAGS.join(', ')})`);
    if (s.req === s.id) errs.push(`${at}: Cần cờ chính cảnh này thì không bao giờ mở`);
    if (s.sky.includes('?')) errs.push(`${at}: Thời tiết chỉ ghi được "trời quang", "mưa", "tuyết"`);
    for (const f of s.fresh) if (!CODE_FLAGS.includes(f) && !scenes.some(x => x.id === f)) errs.push(`${at}: Mới đây lạ "${f}"`);
    if (s.once === '?') errs.push(`${at}: Một lần chỉ ghi được "có"`);
    if (s.opt === '?') errs.push(`${at}: Tùy chọn chỉ ghi được "có"`);
    if (!s.steps.some(st => st.replies?.length)) errs.push(`${at}: không có lượt nào để người chơi đáp`);
    const fills = JSON.stringify(s.steps).match(/\{[^{}"]+\}/g) || [];
    for (const f of new Set(fills)) if (!FILLS.includes(f.slice(1, -1))) errs.push(`${at}: chỗ điền lạ ${f}`);
    for (const st of s.steps) {
      if (st.type === 'act' && !ACTS.includes(st.act)) errs.push(`${at}: hành động lạ "! ${st.act}"`);
      if (st.type !== 'say') continue;
      if (!known.people.has(st.who)) errs.push(`${at}: nhân vật "${st.who}" chưa có`);
      if (!st.vi) errs.push(`${at}: câu "${st.ko}" thiếu nghĩa`);
      if (!st.replies.length) continue;
      const best = st.replies.filter(r => r.kind === '+');
      if (best.length !== 1) errs.push(`${at}: lượt "${st.ko}" phải có đúng 1 câu '+' (đang có ${best.length})`);
      if (st.replies.length < 2) errs.push(`${at}: lượt "${st.ko}" cần thêm lựa chọn '~' hoặc '-'`);
      for (const r of st.replies) {
        if (!r.vi) errs.push(`${at}: câu đáp "${r.ko}" thiếu nghĩa`);
        if (r.kind !== '+' && !r.note) errs.push(`${at}: câu đáp "${r.ko}" thiếu ghi chú vì sao chưa hợp`);
      }
      if (new Set(st.replies.map(r => r.ko)).size !== st.replies.length) errs.push(`${at}: lượt "${st.ko}" có câu đáp trùng`);
    }
  }
  return errs;
}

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

/**
 * Cảnh chơi được: đã học tới buổi `after` (Sơ cấp 1; từ Sơ cấp 2 trở lên mở hết), đủ độ thân nếu cảnh cần.
 * Cảnh `Cần cờ` chỉ mở khi sự kiện đó đã xảy ra, cảnh `Một lần` đóng hẳn sau lần chơi đầu.
 * Cảnh `Thời tiết` chỉ mở đúng thời tiết đó, cảnh `Mới đây` chỉ mở 1–3 ngày sau sự kiện và chưa nhắc lại sự kiện đó.
 * `ctx`: { level ('cap-1'…), isDone(mã buổi), rel: { người: điểm }, seen: sự kiện đã xảy ra (flagsOf), date, weather: hôm nay }.
 */
export function sceneOpen(s, { level = 'cap-1', isDone = () => false, rel = {}, seen = {}, date = '', weather = '' } = {}) {
  const n = Number(String(level).replace('cap-', '')) || 0;
  // Cảnh Nhập môn: mở theo buổi Nhập môn; người đã lên cấp cao hơn thì coi như đã học.
  const learned = s.lv === 0 ? n >= 1 || !s.after || isDone(`cap-0:${s.after}`)
    : n >= 2 || (n === 1 && (!s.after || isDone(`cap-1:${s.after}`)));
  return learned && (!s.need || (rel[s.need.who] || 0) >= s.need.n) && (!s.req || !!seen[s.req]) && (!s.once || !seen[s.id])
    && (!s.sky?.length || s.sky.includes(weather)) && (!s.fresh?.length || s.fresh.some(f => isRecent(seen[f], date) && (!seen[s.id] || seen[s.id] === date || seen[f] > seen[s.id])));
}

/** Sự kiện hôm `day` có mới xảy ra 1–3 ngày trước `date` không. */
export const isRecent = (day, date) => { const n = day && date ? daysBetween(day, date) : 0; return n >= 1 && n <= 3; };

/**
 * Sự kiện do code ghi (không phải cảnh), dùng trong `Cần cờ`: giup-nhom (ở lại làm thêm giúp nhóm, dùng được cả trong
 * lời chào), cho-dua (mua đồ ở chợ về cho bà Kim), xem-phim (đã xem phim ở rạp), an-mi (nấu và ăn mì ở sông Hàn), cuoi-tuan (có chơi hôm cuối tuần đó), dung-gio-3 (đi làm đúng giờ 3 ngày liền, tính từ `ontime`).
 */
export const CODE_FLAGS = ['giup-nhom', 'dung-gio-3', 'cho-dua', 'xem-phim', 'an-mi', 'cuoi-tuan'];

/** Sự kiện đã xảy ra: { mã cảnh hoặc CODE_FLAGS: ngày gần nhất } (`seen` của kh_world, thêm dung-gio-3 theo `ontime`). */
export const flagsOf = w => ({ ...(w?.seen || {}), ...((w?.ontime || 0) >= 3 && { 'dung-gio-3': w.date || '' }) });

/** Cảnh có diễn ra hôm nay không: `Ngày` mặc định ngày thường, `cuối tuần` chỉ thứ 7, CN, `cả tuần` ngày nào cũng được. */
export const onDay = (s, weekend) => s.days === 'ca' || (s.days === 'cuoi') === !!weekend;

/** Lý do một cảnh còn khoá (để hiện cho người chơi), '' nếu mở. */
export function sceneLock(s, ctx = {}) {
  if (sceneOpen(s, ctx)) return '';
  const n = Number(String(ctx.level || 'cap-1').replace('cap-', '')) || 0;
  if (s.lv === 0 && n < 1 && s.after && !ctx.isDone?.(`cap-0:${s.after}`)) return `Mở sau buổi ${s.after} (Nhập môn).`;
  if (s.lv !== 0 && n < 1) return `Mở khi bạn ${s.after ? `học Sơ cấp 1 tới buổi ${s.after}` : 'lên Sơ cấp 1'} (bạn đang học Nhập môn).`;
  if (n === 1 && s.after && !ctx.isDone?.(`cap-1:${s.after}`)) return `Mở sau buổi ${s.after} (Sơ cấp 1).`;
  if (s.need && (ctx.rel?.[s.need.who] || 0) < s.need.n) return `Cần thân hơn với ${s.need.who}.`;
  return 'Chưa tới lúc.';
}

/** Cảnh dùng cho chỗ `id` theo cấp: người học Nhập môn gặp bản rút gọn (Thay cho: id) nếu có. */
export function pickScene(scenes, id, { level = 'cap-1' } = {}) {
  const n = Number(String(level).replace('cap-', '')) || 0;
  return (n < 1 && scenes.find(s => s.alt === id && s.lv === 0)) || scenes.find(s => s.id === id) || null;
}

/** Cảnh sự kiện: chỉ mở nhờ chuyện đã xảy ra, không báo trước cho người chơi. */
export const isEvent = s => !!(s.req || s.once || s.fresh?.length);

/**
 * Cảnh của các chỗ `ids` (theo cấp, xem pickScene) còn khoá vì chưa học tới (không tính khoá vì độ thân; bỏ cảnh sự kiện
 * `Cần cờ`/`Một lần`/`Mới đây` để giữ bất ngờ; thời tiết hôm nay không tính là khoá),
 * cảnh Nhập môn trước rồi theo buổi mở, hai bản theo thời tiết của cùng một việc chỉ ghi một dòng: [{ id, lv, after, task }].
 */
export function upcomingScenes(scenes, ids, ctx = {}) {
  return [...new Set(ids)].map(id => pickScene(scenes, id, ctx)).filter(s => s && !isEvent(s) && !sceneOpen({ ...s, need: null, sky: [] }, ctx))
    .filter((s, i, l) => l.findIndex(x => x.task === s.task && x.after === s.after) === i)
    .sort((a, b) => a.lv - b.lv || a.after - b.after).map(s => ({ id: s.id, lv: s.lv, after: s.after, task: s.task }));
}

// ---- Tên nhân vật

/** Âm tiết cuối có patchim không (để chọn 이에요/예요). */
export const hasFinal = word => {
  const c = String(word).trim().slice(-1).charCodeAt(0) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 !== 0;
};

/** Tên tiếng Hàn hợp lệ: 1–4 âm tiết Hangul. Trả về tên đã cắt khoảng trắng, hoặc '' nếu không hợp lệ. */
export const cleanName = s => (/^[가-힣]{1,4}$/.test(String(s ?? '').trim()) ? String(s).trim() : '');

/** Tên tiếng Việt để hiện: tối đa 20 ký tự, bỏ ký tự điều khiển; '' nếu rỗng. */
export const cleanViName = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);

/** Tên gợi ý cho người Việt (phiên âm thường dùng). */
export const NAMES = [['Lan', '란'], ['Mai', '마이'], ['Hoa', '호아'], ['Linh', '린'], ['Hà', '하'], ['An', '안'], ['Nam', '남'], ['Minh', '민']];

/** Giá trị cho các chỗ điền về tên. */
export function nameFills(ko, vi) {
  const f = hasFinal(ko);
  return { 'tên': ko, 'tên-vi': vi, 'tên+이에요': ko + (f ? '이에요' : '예요'), 'tên+이야': ko + (f ? '이야' : '야') };
}

/** Thay các chỗ điền {…} trong một câu; chỗ không có giá trị giữ nguyên. */
export const fillText = (t, vals) => (typeof t === 'string' ? t.replace(/\{([^{}]+)\}/g, (all, k) => (k in vals ? String(vals[k]) : all)) : t);

/** Bản sao của cảnh với các chỗ điền đã thay (fillText). Không sửa cảnh gốc. */
export function fillScene(scene, vals) {
  const f = t => fillText(t, vals);
  return {
    ...scene,
    steps: scene.steps.map(st => ({
      ...st,
      ...(st.ko !== undefined && { ko: f(st.ko), vi: f(st.vi) }),
      ...(st.text !== undefined && { text: f(st.text) }),
      ...(st.replies && { replies: st.replies.map(r => ({ ...r, ko: f(r.ko), vi: f(r.vi), note: f(r.note) })) }),
      ...(st.accept && { accept: st.accept.map(f) }),
    })),
  };
}

// ---- Tiến độ thế giới (khoá kh_world)

/**
 * Một buổi sáng: { date, t: giờ trong game (phút), loc: nơi đang đứng, x, y: vị trí, list: món cần mua (chữ Hàn),
 * bag: giỏ hàng, cho: giỏ ở chợ { món: số lượng } chưa trả tiền, da: đồ đã mua ở chợ, hen: giờ hẹn Minji (phút, 0 = không hẹn),
 * ve: vé xem phim { p: tên phim, t: giờ chiếu, h: phòng, r: hàng ghế, s: số ghế } hoặc null, did: { việc: true }, cup: 0 chưa gọi / 1 đang chờ chuông / 2 đã lấy, end: đã xong buổi, pts: điểm }.
 */
export const newToday = (date, list = []) => ({ date, t: START, loc: 'pho', x: MAP.pho.start[0], y: MAP.pho.start[1], list, bag: [], cho: {}, da: {}, hen: 0, ve: null, did: {}, cup: 0, end: false, pts: 0 });

/**
 * { day: số ngày đã sống ở Seoul, date: ngày thật của ngày game hiện tại, rel: { người: độ thân },
 *   m: { cảnh: độ thạo 0–3 }, plays: số cảnh đã chơi, name/vi: tên nhân vật (Hàn/Việt), look: 'nu' | 'nam',
 *   cash: ví { mệnh giá: số tờ }, today: buổi sáng đang chơi (newToday) hoặc null,
 *   ended: ngày đã tới công ty/hết ngày lần đầu (để chơi lại không bị trừ độ thân nữa),
 *   seen: { mã cảnh hoặc sự kiện CODE_FLAGS: ngày gần nhất xảy ra }, ontime: số ngày làm liền đi đúng giờ }
 */
export const emptyWorld = () => ({ day: 0, date: null, rel: {}, m: {}, plays: 0, name: '란', vi: 'Lan', look: 'nu', cash: { ...START_CASH }, today: null, ended: null, seen: {}, ontime: 0 });

/**
 * Hôm nay có được lương tuần không: là cuối tuần, chưa mở game ở cuối tuần này, và từ thứ 2 tới thứ 6 có ngày đi làm
 * (`seen['di-lam']`).
 */
export function weekPayDue(w, date) {
  if (!isWeekend(date)) return false;
  const sun = weekday(date) === 0 ? 1 : 0, ago = d => daysBetween(d, date) - sun; // số ngày trước thứ 7 tuần này
  if (w?.date && ago(w.date) <= 0) return false;
  const last = w?.seen?.['di-lam'];
  return !!last && ago(last) >= 1 && ago(last) <= 5;
}

/** Sang ngày thật mới thì mở ngày game mới: đếm ngày, nạp tiền tiêu trong ngày (và lương tuần), buổi sáng mới với danh sách mua `list`. */
export function startDay(w, date, list = []) {
  const s = { ...emptyWorld(), ...w };
  if (s.date === date) return s.today?.date === date ? s : { ...s, today: newToday(date, list) };
  return { ...s, date, day: s.day + 1, cash: addCash(addCash(s.cash, DAILY_CASH), weekPayDue(s, date) ? WEEK_PAY : {}), today: newToday(date, list) };
}

/** Chơi lại buổi sáng hôm nay (giữ ví, độ thân, độ thạo). */
export const replayDay = (w, list = []) => ({ ...w, today: newToday(w.date, list) });

/**
 * Ghi kết quả một cảnh. `res`: { first (số lượt đáp đúng ngay lần đầu), total (số lượt cần đáp), rel: { người: ±n },
 * easy (đã bấm "Dễ hơn"), date (ghi vào `seen`) }. Độ thạo +1 khi đúng ngay ≥ 80% số lượt và không bấm Dễ hơn (tối đa 3), −1 khi dưới 50%.
 */
export function finishScene(w, scene, res) {
  const s = { ...emptyWorld(), ...w, rel: { ...(w?.rel || {}) }, m: { ...(w?.m || {}) } };
  const ratio = res.total ? res.first / res.total : 1;
  const cur = s.m[scene.id] || 0;
  s.m[scene.id] = ratio >= 0.8 && !res.easy ? Math.min(MASTERY_MAX, cur + 1) : ratio < 0.5 ? Math.max(0, cur - 1) : cur;
  addRel(s.rel, res.rel);
  if (res.date) s.seen = { ...s.seen, [scene.id]: res.date };
  s.plays += 1;
  return s;
}

/** Cộng độ thân (0–10) vào bảng `rel` (sửa tại chỗ). */
function addRel(rel, d = {}) {
  for (const [who, n] of Object.entries(d)) rel[who] = Math.max(0, Math.min(10, (rel[who] || 0) + n));
}

/** Ghi một sự kiện do code xảy ra hôm `date` (xem CODE_FLAGS). */
export const markSeen = (w, flag, date) => ({ ...w, seen: { ...(w.seen || {}), [flag]: date } });

/** Đổi độ thân ngoài cảnh (vd. đi làm muộn). */
export const bumpRel = (w, d) => { const rel = { ...w.rel }; addRel(rel, d); return { ...w, rel }; };

/** Tới công ty (hoặc hết ngày mà không đi làm): đi muộn thì trưởng nhóm bớt thân (−1) và chuỗi đúng giờ `ontime` về 0; chỉ tính lần đầu trong ngày. */
export function endMorning(w, late) {
  if (w.ended === w.date) return w;
  const s = { ...w, ended: w.date, ontime: late ? 0 : (w.ontime || 0) + 1 };
  return late ? bumpRel(s, { 'truong-phong': -1 }) : s;
}

/**
 * Việc trong ngày, theo khung giờ. `open`: { bien (số biển cần tìm, Nhập môn), scenes: [{ id, task, slot, kind, errand, opt }]
 * các cảnh đã mở có trên bản đồ hôm nay (errand: cảnh giao việc đi lấy tài liệu ở máy in) }, `weekend`.
 * Ngày thường phải tới công ty trước 9:00, tối về nhà đi ngủ; cuối tuần không đi làm, việc nào cũng tùy chọn.
 * `open.cho`: { vi: đồ cần mua ở chợ, nho: bà Kim nhờ (mua xong thì mang về cho bà), du: đã mua đủ }, `open.phim`: có chiếu phim, `open.hen`: giờ hẹn Minji.
 * Cảnh `opt` và việc mua cà phê là việc tùy chọn (không làm cũng không sao). Trả về [{ id, vi, slot, done, opt }] theo thứ tự khung giờ.
 */
export function dayTasks(today, open, weekend, goodsVi = {}) {
  const did = today.did, t = [];
  const add = (id, vi, slot, done = !!did[id], opt = false) => t.push({ id, vi, slot, done, opt });
  if (open.bien) add('bien', `Nghe rồi tìm đúng ${open.bien} biển hiệu ${weekend ? 'ở chợ' : 'trên phố'}`, 'sang', !!did.bien, weekend);
  for (const s of open.scenes || []) {
    if (s.id === 'tien-loi') add('mua', `Mua ${today.list.map(k => (goodsVi[k] || k).toLowerCase()).join(' và ')} ở cửa hàng tiện lợi`, 'sang', !!did.mua, weekend);
    // Chợ và vé phim có dòng việc riêng (open.cho, open.phim); nói chuyện sau phim, ở sông Hàn chỉ tính khi đã gặp hoặc hẹn Minji.
    else if (['cho-mua', 'mua-ve'].includes(s.id) || (s.id === 'sau-phim' && !did['gap-minji']) || (s.id === 'minji-song-han' && !did['minji-ru-song-han'])) continue;
    else if (s.id === 'ca-phe') add('cafe', 'Mua một ly americano đá mang đi', 'sang', !!did.cafe, true);
    else add(s.id, `${s.kind === 'email' ? '📧 ' : s.kind === 'tin' ? '💬 ' : ''}${s.task}`, s.slot || 'sang', !!did[s.id], !!s.opt);
    if (s.errand && did['in-cho']) add('in', 'Lấy tài liệu ở máy in, đưa trưởng nhóm', s.slot || 'sang');
  }
  if (open.cho) {
    add('cho', `Ra chợ mua ${open.cho.vi}${open.cho.nho ? ' cho bà Kim' : ''}`, 'sang', open.cho.du, true);
    if (open.cho.nho && open.cho.du) add('cho-dua', 'Mang đồ về cho bà Kim (tới 21:00)', 'chieu', !!did['cho-dua'], true);
  }
  if (open.hen) add('gap-minji', `Gặp Minji ở rạp phim lúc ${open.hen}`, 'trua', !!did['gap-minji'], true);
  if (open.phim) add('xem-phim', 'Xem một bộ phim ở rạp', 'chieu', !!did['xem-phim'], true);
  if (!weekend) add('den', 'Tới công ty trước 9:00 (đi tàu từ ga 강남 tới ga 역삼)', 'sang');
  add('ngu', weekend ? 'Về nhà nghỉ ngơi' : 'Tan làm, đi tàu về rồi về nhà đi ngủ', 'toi', !!today.end);
  const order = id => SLOTS.findIndex(s => s.id === id);
  return t.map((x, i) => [x, i]).sort(([a, i], [b, j]) => order(a.slot) - order(b.slot) || i - j).map(([x]) => x);
}

/**
 * Cảnh nói chuyện tiếp theo với một người: trong các mã `ids` (theo thứ tự, chọn bản theo cấp bằng pickScene), cảnh đầu tiên
 * đã mở, diễn ra hôm nay (nếu `ctx.weekend` có giá trị, xem onDay), đúng khung giờ `part` (cảnh không ghi khung thì lúc nào cũng được) và hôm nay chưa nói (`did`). Không có thì null.
 */
export function talkScene(scenes, ids, ctx, did, part) {
  for (const id of ids || []) {
    const s = pickScene(scenes, id, ctx);
    if (s && (ctx.weekend === undefined || onDay(s, ctx.weekend)) && sceneOpen(s, ctx) && !did[s.alt || s.id] && (!s.slot || s.slot === part)) return s;
  }
  return null;
}

/**
 * Độ thân với người trong cảnh sau khi chơi: nói đúng mực (không câu '~' nào) và đáp được ít nhất nửa số lượt
 * ngay lần đầu thì +1; nói sai mức lịch sự từ 2 lần thì −1; còn lại giữ nguyên.
 */
export function relChange({ first = 0, total = 0, rude = 0 }) {
  if (rude >= 2) return -1;
  if (!rude && total && first / total >= 0.5) return 1;
  return 0;
}

/** Điểm một cảnh: mỗi lượt đáp đúng ngay 10 điểm, đáp được sau khi sửa 3 điểm; cách đáp càng khó thì nhân càng cao. */
export function scenePoints({ first = 0, total = 0 }, mode = 'chon') {
  const k = { chon: 1, ghep: 1.5, go: 2, noi: 2 }[mode] || 1;
  return Math.round((first * 10 + Math.max(0, total - first) * 3) * k);
}

/** Làm sạch kh_world đọc từ bản sao lưu; sai cấu trúc thì null. Bản cũ (có `slot`, chưa có ví, tên) được bổ sung mặc định. */
export function cleanWorld(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const int = (x, max) => (Number.isInteger(x) && x >= 0 ? Math.min(x, max) : 0);
  const key = k => /^[a-z0-9-]+$/.test(k);
  const map = (o, max) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {})
    .filter(([k, x]) => key(k) && Number.isInteger(x) && x >= 0).map(([k, x]) => [k, Math.min(x, max)]));
  const isDate = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const base = emptyWorld();
  const cash = v.cash && typeof v.cash === 'object'
    ? Object.fromEntries(DENOMS.filter(d => Number.isInteger(v.cash[d]) && v.cash[d] > 0).map(d => [d, Math.min(v.cash[d], 999)]))
    : base.cash;
  const words = a => (Array.isArray(a) ? a.filter(x => typeof x === 'string' && /^[가-힣 ]{1,12}$/.test(x)).slice(0, 12) : []);
  const cart = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {})
    .filter(([k, n]) => words([k]).length && Number.isInteger(n) && n > 0).slice(0, 12).map(([k, n]) => [k, Math.min(n, 99)]));
  const t = v.today;
  const today = t && typeof t === 'object' && isDate(t.date) && typeof t.loc === 'string' && key(t.loc) && MAP[t.loc] ? {
    date: t.date,
    t: Number.isFinite(t.t) ? Math.max(0, Math.min(24 * 60, t.t)) : START,
    loc: t.loc,
    x: Number.isFinite(t.x) ? Math.max(0, Math.min(5000, t.x)) : MAP.pho.start[0],
    y: Number.isFinite(t.y) ? Math.max(0, Math.min(5000, t.y)) : MAP.pho.start[1],
    list: words(t.list), bag: words(t.bag), cho: cart(t.cho), da: cart(t.da),
    hen: int(t.hen, 24 * 60),
    ve: t.ve && words([t.ve.p]).length && ['t', 'h', 's'].every(k => Number.isInteger(t.ve[k]) && t.ve[k] > 0) && /^[가-힣]$/.test(t.ve.r)
      ? { p: t.ve.p, t: int(t.ve.t, 24 * 60), h: int(t.ve.h, 9), r: t.ve.r, s: int(t.ve.s, 99) } : null,
    did: Object.fromEntries(Object.entries(t.did && typeof t.did === 'object' ? t.did : {}).filter(([k, x]) => key(k) && x === true)),
    cup: [0, 1, 2].includes(t.cup) ? t.cup : 0,
    end: t.end === true,
    pts: int(t.pts, 1e6),
  } : null;
  return {
    day: int(v.day, 1e6),
    date: isDate(v.date) ? v.date : null,
    rel: map(v.rel, 10),
    m: map(v.m, MASTERY_MAX),
    plays: int(v.plays, 1e9),
    name: cleanName(v.name) || base.name,
    vi: cleanViName(v.vi) || (cleanName(v.name) ? cleanName(v.name) : base.vi),
    look: v.look === 'nam' ? 'nam' : 'nu',
    cash,
    today: today && today.date === v.date ? today : null,
    ended: isDate(v.ended) ? v.ended : null,
    seen: Object.fromEntries(Object.entries(v.seen && typeof v.seen === 'object' && !Array.isArray(v.seen) ? v.seen : {})
      .filter(([k, d]) => key(k) && isDate(d)).slice(0, 500)),
    ontime: int(v.ontime, 1000),
  };
}

// ---- Cách trả lời và chấm

/** Cách trả lời theo độ thạo; máy không nghe được thì bậc Nói thành Tự gõ. */
export function modeFor(mastery = 0, canListen = false) {
  const m = MODES[Math.max(0, Math.min(MASTERY_MAX, mastery))];
  return m === 'noi' && !canListen ? 'go' : m;
}

/** Tách câu thành mảnh để ghép (theo khoảng trắng, dấu câu dính vào mảnh trước). */
export const tiles = ko => ko.trim().split(/\s+/).filter(Boolean);

/**
 * Mảnh để ghép câu: các mảnh của câu '+', thêm tối đa `extra` mảnh nhiễu lấy từ câu đáp khác (không trùng mảnh đúng).
 * Trả về { answer: [mảnh theo thứ tự đúng], pool: [mảnh đã xáo] }.
 */
export function tileSet(step, rng = Math.random, extra = 2) {
  const best = bestReply(step), answer = tiles(best.ko);
  const strip = t => t.replace(/[?!.,]/g, '');
  const used = new Set(answer.map(strip));
  const decoys = [...new Set(step.replies.filter(r => r !== best).flatMap(r => tiles(r.ko)))].filter(t => !used.has(strip(t)));
  const pick = [];
  while (decoys.length && pick.length < extra) pick.push(decoys.splice(Math.floor(rng() * decoys.length), 1)[0]);
  const pool = [...answer, ...pick];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return { answer, pool };
}

/**
 * Chấm câu tự gõ hoặc nói so với câu '+' và các cách nói được chấp nhận. Bỏ khoảng trắng, dấu câu khi so.
 * `loose`: nói (giọng nhận dạng hay sai chính tả nhỏ) thì dễ hơn gõ.
 * Trả về { verdict: 'dung' | 'gan' | 'sai', target (câu gần nhất), score (0–1) }.
 * 'gan' = hiểu được (sai ≤ 20% âm tiết khi gõ, ≤ 30% khi nói), vẫn tính là đáp được nhưng hiện câu chuẩn để sửa.
 */
export function judge(step, input, loose = false) {
  const best = bestReply(step);
  const targets = [best.ko, ...(step.accept || [])];
  let top = { target: best.ko, score: 0, exact: false };
  for (const t of targets) {
    const r = compare(t, input);
    if (r.exact) return { verdict: 'dung', target: t, score: 1 };
    if (r.score > top.score) top = { target: t, score: r.score };
  }
  // Câu ngắn lệch 1 âm tiết cũng đổi nghĩa (주세요 → 주요), nên chỉ coi là gần đúng khi câu đủ dài.
  const okRatio = loose ? 0.7 : 0.8;
  return { ...top, verdict: top.score >= okRatio && top.target.replace(/\s/g, '').length >= 4 ? 'gan' : 'sai' };
}

/** Một câu đáp '~' hoặc '-' có trùng với câu người chơi gõ không (để hiện đúng ghi chú, vd. nói trống không). */
export function matchReply(step, input) {
  return step.replies.find(r => r.kind !== '+' && compare(r.ko, input).exact) || null;
}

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

/** Số ngày từ `a` tới `b` ('YYYY-MM-DD'). */
export const daysBetween = (a, b) => {
  const t = d => { const [y, m, n] = d.split('-').map(Number); return Date.UTC(y, m - 1, n); };
  return Math.round((t(b) - t(a)) / 864e5);
};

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
