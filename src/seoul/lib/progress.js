// Tiến độ Một năm ở Seoul (khoá kh_world): ngày mới, việc trong ngày, độ thân, điểm, làm sạch dữ liệu khôi phục.
import { START } from './clock.js';
import { MAP, homeOf } from './map.js';
import { START_CASH, addCash, DAILY_CASH, WEEK_PAY, DENOMS } from './money.js';
import { isWeekend, weekday, daysBetween } from './calendar.js';
import { MASTERY_MAX } from './reply.js';
import { SLOTS, pickScene, onDay, sceneOpen } from './scenes.js';
import { cleanName, cleanViName } from './names.js';

// ---- Tiến độ thế giới (khoá kh_world)

/** Chỗ đứng trước cửa nhà trên phố (nhà mới sau khi dọn nhà ở Mùa 2). */
export const homeDoor = (seen = {}) => MAP.pho.spots.find(s => s.kind === 'door' && s.to === homeOf(seen)).at;

/**
 * Một buổi sáng: { date, t: giờ trong game (phút), loc: nơi đang đứng, x, y: vị trí, list: món cần mua (chữ Hàn),
 * bag: giỏ hàng, cho: giỏ ở chợ { món: số lượng } chưa trả tiền, da: đồ đã mua ở chợ, hen: giờ hẹn Minji (phút, 0 = không hẹn),
 * ve: vé xem phim { p: tên phim, t: giờ chiếu, h: phòng, r: hàng ghế, s: số ghế } hoặc null, did: { việc: true }, cup: 0 chưa gọi / 1 đang chờ chuông / 2 đã lấy, end: đã xong buổi, pts: điểm }.
 */
export const newToday = (date, list = [], seen = {}) => ({ date, t: START, loc: 'pho', x: homeDoor(seen)[0], y: homeDoor(seen)[1], list, bag: [], cho: {}, da: {}, hen: 0, ve: null, did: {}, cup: 0, end: false, pts: 0 });

/**
 * { day: số ngày đã sống ở Seoul, date: ngày thật của ngày game hiện tại, rel: { người: độ thân },
 *   m: { cảnh: độ thạo 0–3 }, plays: số cảnh đã chơi, name/vi: tên nhân vật (Hàn/Việt), look: 'nu' | 'nam',
 *   cash: ví { mệnh giá: số tờ }, today: buổi sáng đang chơi (newToday) hoặc null,
 *   ended: ngày đã tới công ty/hết ngày lần đầu (để chơi lại không bị trừ độ thân nữa),
 *   noi: { nơi đã tới: ngày đầu tiên }, tu: { tên đồ vật đã chạm (chữ Hàn): ngày đầu tiên },
 *   seen: { mã cảnh hoặc sự kiện CODE_FLAGS: ngày gần nhất xảy ra }, ontime: số ngày làm liền đi đúng giờ }
 */
export const emptyWorld = () => ({ day: 0, date: null, rel: {}, m: {}, plays: 0, name: '란', vi: 'Lan', look: 'nu', cash: { ...START_CASH }, today: null, ended: null, seen: {}, ontime: 0, noi: {}, tu: {} });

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
  if (s.date === date) return s.today?.date === date ? s : { ...s, today: newToday(date, list, s.seen) };
  return { ...s, date, day: s.day + 1, cash: addCash(addCash(s.cash, DAILY_CASH), weekPayDue(s, date) ? WEEK_PAY : {}), today: newToday(date, list, s.seen) };
}

/** Chơi lại buổi sáng hôm nay (giữ ví, độ thân, độ thạo). */
export const replayDay = (w, list = []) => ({ ...w, today: newToday(w.date, list, w.seen) });

/**
 * Ghi kết quả một cảnh. `res`: { first (số lượt đáp đúng ngay lần đầu), total (số lượt cần đáp), rel: { người: ±n },
 * easy (đã bấm "Dễ hơn"), date (ghi vào `seen`), picks (mã rẽ nhánh đã chọn, cũng ghi vào `seen`) }. Độ thạo +1 khi đúng ngay ≥ 80% số lượt và không bấm Dễ hơn (tối đa 3), −1 khi dưới 50%.
 */
export function finishScene(w, scene, res) {
  const s = { ...emptyWorld(), ...w, rel: { ...(w?.rel || {}) }, m: { ...(w?.m || {}) } };
  const ratio = res.total ? res.first / res.total : 1;
  const cur = s.m[scene.id] || 0;
  s.m[scene.id] = ratio >= 0.8 && !res.easy ? Math.min(MASTERY_MAX, cur + 1) : ratio < 0.5 ? Math.max(0, cur - 1) : cur;
  addRel(s.rel, res.rel);
  if (res.date) s.seen = { ...s.seen, [scene.id]: res.date, ...Object.fromEntries((res.picks || []).map(c => [c, res.date])) };
  s.plays += 1;
  return s;
}

/** Cộng độ thân (0–10) vào bảng `rel` (sửa tại chỗ). */
function addRel(rel, d = {}) {
  for (const [who, n] of Object.entries(d)) rel[who] = Math.max(0, Math.min(10, (rel[who] || 0) + n));
}

/** Ghi một sự kiện do code xảy ra hôm `date` (xem CODE_FLAGS). */
export const markSeen = (w, flag, date) => ({ ...w, seen: { ...(w.seen || {}), [flag]: date } });

/** Ghi lần đầu tới một nơi (`noi`) hoặc chạm một đồ vật (`tu`) cho Sổ hành trình; đã có thì trả lại nguyên `w`. */
export const keepFirst = (w, kind, key, date) => (w[kind]?.[key] ? w : { ...w, [kind]: { ...w[kind], [key]: date } });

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
  const dated = (o, ok) => Object.fromEntries(Object.entries(o && typeof o === 'object' && !Array.isArray(o) ? o : {})
    .filter(([k, d]) => ok(k) && isDate(d)).slice(0, 500));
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
    seen: dated(v.seen, key),
    ontime: int(v.ontime, 1000),
    noi: dated(v.noi, k => key(k) && !!MAP[k]),
    tu: dated(v.tu, k => words([k]).length > 0),
  };
}
