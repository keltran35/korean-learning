// Cảnh hội thoại của Một năm ở Seoul: đọc và kiểm tra cảnh viết trong content/the-gioi/*.md (định dạng: mục
// "Thế giới ảo" trong CONTRIBUTING.md), điều kiện mở cảnh, cảnh sắp mở. Hàm thuần, ngày truyền vào dạng 'YYYY-MM-DD'.
import { isRecent } from './calendar.js';
import { LEVELS } from '../../lib/course/levels.js';

/** Số cấp của mã cấp: 'cap-2' → 2. */
export const levelNum = level => Number(String(level).replace('cap-', '')) || 0;
/** Tên cấp theo số: 1 → 'Sơ cấp 1'. */
export const levelName = n => LEVELS[n]?.name || '';
/** Người học cấp `n` đã học tới buổi `after` của cấp `lv` chưa (học cấp cao hơn thì coi như đã học hết). */
export const learned = (lv, after, n, isDone = () => false) => n > lv || (n === lv && (!after || isDone(`cap-${lv}:${after}`)));

/** Khung giờ trong ngày, theo thứ tự. */
export const SLOTS = [
  { id: 'sang', name: 'Sáng', icon: '🌅' },
  { id: 'trua', name: 'Trưa', icon: '☀️' },
  { id: 'chieu', name: 'Chiều', icon: '🌤️' },
  { id: 'toi', name: 'Tối', icon: '🌙' },
];
const SKY_BY_NAME = { 'trời quang': 'quang', 'mưa': 'mua', 'tuyết': 'tuyet' };
const SLOT_BY_NAME = Object.fromEntries(SLOTS.map(s => [s.name.toLowerCase(), s.id]));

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

export const pair = s => {
  const [ko, vi = ''] = s.split(/\s=\s/);
  return { ko: ko.trim(), vi: vi.trim() };
};

/**
 * Đọc các cảnh trong Markdown. Mỗi cảnh:
 *   ## Cảnh: ca-phe – Mua cà phê
 *   Khung: Sáng · Nơi: ca-phe · Người: nv-cafe · Mở sau: 45 · Việc: Mua cà phê mang đi · Cần thân: minji 2 · Ngày: thường
 *   (tuỳ chọn: Cần cờ: mã cảnh đã từng chơi hoặc sự kiện trong CODE_FLAGS · Một lần: có (chơi xong một lần là thôi) · Tùy chọn: có (việc không bắt buộc))
 *   (Thời tiết: trời quang, mưa, tuyết (chỉ diễn ra những ngày như vậy) · Mới đây: mã / mã (một trong các sự kiện này xảy ra 1–3 ngày trước, mỗi lần xảy ra chỉ nhắc một lần))
 *   (cảnh truyện: Chương: 2 (tự thành Một lần, Tùy chọn; thứ tự mở theo thứ tự trong file, xem story.js), kèm dòng `Nhật ký: …` ghi vào Sổ hành trình)
 *   (bản rút gọn cho người học Nhập môn thêm: Cấp: Nhập môn · Thay cho: mã cảnh Sơ cấp 1 cùng chỗ; Mở sau tính theo buổi Nhập môn)
 *   (cảnh cho cấp cao hơn: Cấp: Sơ cấp 2 (tên cấp trong LEVELS); Mở sau tính theo buổi của cấp đó; không ghi là Sơ cấp 1)
 *   > nv-cafe: 어서 오세요. = Xin mời vào.      (nhân vật nói)
 *   * Bạn đưa thẻ.                              (lời dẫn)
 *   ! tra-tien                                  (hành động: mở ví trả tiền, xem ACTS)
 *   + 아메리카노 주세요. = Cho tôi americano. | ghi chú   (câu đáp hay nhất, đúng 1 câu sau mỗi lượt hỏi)
 *     Chấp nhận: 아메리카노 한 잔 주세요 / …       (cách nói khác cũng đúng khi tự gõ, nói)
 *   ~ 아메리카노 줘. = … | ghi chú                (hiểu được nhưng chưa hợp, vd. sai mức lịch sự)
 *   - 아메리카노예요. = … | ghi chú                (sai, người kia không hiểu, phải nói lại)
 *   ? chon-a: 이야기하세요. = Hãy nói chuyện.       (rẽ nhánh thay cho + ~ -: câu nào cũng được, mã được ghi vào `seen`)
 * Trả về [{ id, name, slot, place, npc, after (buổi của cấp lv), lv (số cấp, mặc định 1), alt (cảnh được thay), task, need: { who, n } | null, days: 'thuong'|'cuoi'|'ca',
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
      sc = { id: m[1], name: m[2].trim(), slot: '', place: '', npc: '', after: 0, lv: 1, alt: '', kind: '', task: '', need: null, days: 'thuong', req: '', once: false, opt: false, sky: [], fresh: [], chapter: 0, diary: '', steps: [] };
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
        else if (key === 'Cấp') sc.lv = LEVELS.findIndex(l => l.name === val);
        else if (key === 'Thay cho') sc.alt = val;
        else if (key === 'Kiểu') sc.kind = val === 'email' ? 'email' : val === 'tin nhắn' ? 'tin' : '?';
        else if (key === 'Ngày') sc.days = val === 'cuối tuần' ? 'cuoi' : val === 'cả tuần' ? 'ca' : 'thuong';
        else if (key === 'Cần thân') { const [who, n] = val.split(/\s+/); sc.need = { who, n: Number(n) || 1 }; }
        else if (key === 'Cần cờ') sc.req = val;
        else if (key === 'Thời tiết') sc.sky = val.split(',').map(x => SKY_BY_NAME[x.trim().toLowerCase()] || '?');
        else if (key === 'Mới đây') sc.fresh = val.split('/').map(x => x.trim()).filter(Boolean);
        else if (key === 'Một lần') sc.once = val === 'có' || '?';
        else if (key === 'Tùy chọn') sc.opt = val === 'có' || '?';
        else if (key === 'Chương') { sc.chapter = Number(val) || -1; sc.once = true; sc.opt = true; }
      }
    } else if ((m = line.match(/^Nhật ký:\s*(.+)$/))) {
      sc.diary = m[1];
    } else if ((m = line.match(/^>\s*([a-z0-9-]+):\s*(.+)$/))) {
      last = { type: 'say', who: m[1], ...pair(m[2]), replies: [], accept: [], picks: [] };
      sc.steps.push(last);
    } else if ((m = line.match(/^!\s*([a-z0-9-]+)$/))) {
      sc.steps.push({ type: 'act', act: m[1] });
      last = null;
    } else if ((m = line.match(/^\*\s+(.+)$/))) {
      sc.steps.push({ type: 'note', text: m[1] });
      last = null;
    } else if ((m = line.match(/^\?\s*([a-z0-9-]+):\s*(.+)$/)) && last) {
      last.picks.push({ code: m[1], ...pair(m[2]) });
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

/** Mọi mã rẽ nhánh (dòng `?`) trong các cảnh. */
export const pickCodes = scenes => scenes.flatMap(s => s.steps.flatMap(st => (st.picks || []).map(p => p.code)));

/**
 * Kiểm tra cảnh: mỗi lượt có đáp thì đúng 1 câu '+', có ít nhất 1 lựa chọn khác; khung, nơi, người hợp lệ.
 * `known`: { places: Set, people: Set }. Trả về danh sách lỗi (chuỗi), rỗng là ổn.
 */
export function checkScenes(scenes, known) {
  const errs = [], ids = new Set(), codes = pickCodes(scenes);
  for (const s of scenes) {
    const at = `Cảnh ${s.id}`;
    if (ids.has(s.id)) errs.push(`${at}: trùng mã`);
    ids.add(s.id);
    if (!s.slot) errs.push(`${at}: thiếu hoặc sai Khung (Sáng, Trưa, Chiều, Tối)`);
    if (!known.places.has(s.place)) errs.push(`${at}: chưa có hình cho nơi "${s.place}"`);
    if (!known.people.has(s.npc)) errs.push(`${at}: chưa có nhân vật "${s.npc}"`);
    if (s.need && !known.people.has(s.need.who)) errs.push(`${at}: Cần thân với người lạ "${s.need.who}"`);
    if (!s.task) errs.push(`${at}: thiếu Việc`);
    if (s.lv < 0) errs.push(`${at}: Cấp chỉ ghi được ${LEVELS.map(l => `"${l.name}"`).join(', ')}`);
    if (s.kind === '?') errs.push(`${at}: Kiểu chỉ ghi được "email" hoặc "tin nhắn"`);
    if (s.alt && !scenes.some(x => x.id === s.alt && x.lv === 1)) errs.push(`${at}: Thay cho cảnh lạ "${s.alt}"`);
    if (s.req && !CODE_FLAGS.includes(s.req) && !codes.includes(s.req) && !scenes.some(x => x.id === s.req)) errs.push(`${at}: Cần cờ lạ "${s.req}" (phải là mã cảnh hoặc ${CODE_FLAGS.join(', ')})`);
    if (s.req === s.id) errs.push(`${at}: Cần cờ chính cảnh này thì không bao giờ mở`);
    if (s.sky.includes('?')) errs.push(`${at}: Thời tiết chỉ ghi được "trời quang", "mưa", "tuyết"`);
    for (const f of s.fresh) if (!CODE_FLAGS.includes(f) && !scenes.some(x => x.id === f)) errs.push(`${at}: Mới đây lạ "${f}"`);
    if (s.once === '?') errs.push(`${at}: Một lần chỉ ghi được "có"`);
    if (s.opt === '?') errs.push(`${at}: Tùy chọn chỉ ghi được "có"`);
    if (s.chapter < 0) errs.push(`${at}: Chương phải là số từ 1`);
    if (s.chapter && !s.diary) errs.push(`${at}: cảnh truyện thiếu dòng Nhật ký`);
    if (!s.steps.some(st => st.replies?.length)) errs.push(`${at}: không có lượt nào để người chơi đáp`);
    const fills = JSON.stringify(s.steps).match(/\{[^{}"]+\}/g) || [];
    for (const f of new Set(fills)) if (!FILLS.includes(f.slice(1, -1))) errs.push(`${at}: chỗ điền lạ ${f}`);
    for (const st of s.steps) {
      if (st.type === 'act' && !ACTS.includes(st.act)) errs.push(`${at}: hành động lạ "! ${st.act}"`);
      if (st.type !== 'say') continue;
      if (!known.people.has(st.who)) errs.push(`${at}: nhân vật "${st.who}" chưa có`);
      if (!st.vi) errs.push(`${at}: câu "${st.ko}" thiếu nghĩa`);
      if (st.picks?.length) {
        if (!s.chapter) errs.push(`${at}: chỉ cảnh truyện mới rẽ nhánh được`);
        if (st.replies.length || st.picks.length < 2) errs.push(`${at}: lượt "${st.ko}" rẽ nhánh cần từ 2 dòng '?' và không có câu đáp khác`);
        for (const p of st.picks) {
          if (!p.vi) errs.push(`${at}: lựa chọn "${p.ko}" thiếu nghĩa`);
          if (!p.code.startsWith('chon-') || codes.filter(c => c === p.code).length > 1) errs.push(`${at}: mã rẽ nhánh "${p.code}" phải bắt đầu bằng chon- và không trùng`);
        }
      }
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

/**
 * Cảnh chơi được: đã học tới buổi `after` của cấp `lv` (học cấp cao hơn thì mở hết), đủ độ thân nếu cảnh cần.
 * Cảnh `Cần cờ` chỉ mở khi sự kiện đó đã xảy ra, cảnh `Một lần` đóng hẳn sau lần chơi đầu.
 * Cảnh `Thời tiết` chỉ mở đúng thời tiết đó, cảnh `Mới đây` chỉ mở 1–3 ngày sau sự kiện và chưa nhắc lại sự kiện đó.
 * Cảnh truyện (`Chương`) chỉ mở khi là chuyện tiếp theo `story` (storyNext trong story.js).
 * `ctx`: { level ('cap-1'…), isDone(mã buổi), rel: { người: điểm }, seen: sự kiện đã xảy ra (flagsOf), date, weather: hôm nay }.
 */
export function sceneOpen(s, { level = 'cap-1', isDone = () => false, rel = {}, seen = {}, date = '', weather = '', story = '' } = {}) {
  return learned(s.lv, s.after, levelNum(level), isDone) && (!s.chapter || story === s.id) && (!s.need || (rel[s.need.who] || 0) >= s.need.n) && (!s.req || !!seen[s.req]) && (!s.once || !seen[s.id])
    && (!s.sky?.length || s.sky.includes(weather)) && (!s.fresh?.length || s.fresh.some(f => isRecent(seen[f], date) && (!seen[s.id] || seen[s.id] === date || seen[f] > seen[s.id])));
}

/**
 * Sự kiện do code ghi (không phải cảnh), dùng trong `Cần cờ`: giup-nhom (ở lại làm thêm giúp nhóm, dùng được cả trong
 * lời chào), cho-dua (mua đồ ở chợ về cho bà Kim), xem-phim (đã xem phim ở rạp), an-mi (nấu và ăn mì ở sông Hàn), cuoi-tuan (có chơi hôm cuối tuần đó), mua-2 (chọn chơi truyện Mùa 2 trước, xem story.js), dung-gio-3 (đi làm đúng giờ 3 ngày liền, tính từ `ontime`).
 */
export const CODE_FLAGS = ['giup-nhom', 'dung-gio-3', 'cho-dua', 'xem-phim', 'an-mi', 'cuoi-tuan', 'mua-2'];

/** Sự kiện đã xảy ra: { mã cảnh hoặc CODE_FLAGS: ngày gần nhất } (`seen` của kh_world, thêm dung-gio-3 theo `ontime`). */
export const flagsOf = w => ({ ...(w?.seen || {}), ...((w?.ontime || 0) >= 3 && { 'dung-gio-3': w.date || '' }) });

/** Cảnh có diễn ra hôm nay không: `Ngày` mặc định ngày thường, `cuối tuần` chỉ thứ 7, CN, `cả tuần` ngày nào cũng được. */
export const onDay = (s, weekend) => s.days === 'ca' || (s.days === 'cuoi') === !!weekend;

/** Lý do một cảnh còn khoá (để hiện cho người chơi), '' nếu mở. */
export function sceneLock(s, ctx = {}) {
  if (sceneOpen(s, ctx)) return '';
  const n = levelNum(ctx.level || 'cap-1'), name = levelName(s.lv);
  if (n < s.lv) return `Mở khi bạn ${s.after ? `học ${name} tới buổi ${s.after}` : `lên ${name}`} (bạn đang học ${levelName(n)}).`;
  if (!learned(s.lv, s.after, n, ctx.isDone)) return `Mở sau buổi ${s.after} (${name}).`;
  if (s.need && (ctx.rel?.[s.need.who] || 0) < s.need.n) return `Cần thân hơn với ${s.need.who}.`;
  return 'Chưa tới lúc.';
}

/** Cảnh dùng cho chỗ `id` theo cấp: người học Nhập môn gặp bản rút gọn (Thay cho: id) nếu có. */
export function pickScene(scenes, id, { level = 'cap-1' } = {}) {
  return (levelNum(level) < 1 && scenes.find(s => s.alt === id && s.lv === 0)) || scenes.find(s => s.id === id) || null;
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
