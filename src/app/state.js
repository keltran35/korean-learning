// Trạng thái dùng chung + tiến độ học, lưu trong localStorage của trình duyệt.
import { migrateDone } from '../lib/course/levels.js';
import { buildPath, normalizeProfile } from '../lib/course/plan.js';
import { addCards, grade, queue, isNew, dayKey, newPerDay, dueToday } from '../lib/progress/srs.js';
import { cardsOf } from '../lib/course/course.js';
import { cleanExams, emptyExams } from '../lib/course/exam.js';
import { recordPlay, emptyGameStore, buyFreeze as buy, migrateBest, addPoints } from '../lib/games/score.js';
import { dailyGame, lockReason, GAMES, numberScope } from '../lib/games/games.js';
import { emptyWorld, cleanWorld } from '../seoul/lib/progress.js';
import { flagsOf } from '../seoul/lib/scenes.js';
import { particleRoles } from '../lib/korean/particles.js';
import { topicLock } from '../lib/games/quick.js';
import { verbScope } from '../lib/korean/conjugate.js';
import { add, dayLog, prune, applyFreezes } from '../lib/progress/stats.js';
import { canListen, canDictate } from '../ui/listen.js';
import { KEYS, makeBackup } from './backup.js';

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* bộ nhớ bị chặn: bỏ qua */ } },
};

// Bản cũ lưu số buổi (15); bản mới lưu mã buổi ('cap-1:15'). Chuyển một lần rồi ghi lại.
const rawDone = store.get('kh_done', []);
const done = migrateDone(rawDone);
if (rawDone.some(x => typeof x === 'number')) store.set('kh_done', done);

// Hồ sơ người học. Người dùng cũ (đã có tiến độ, chưa có hồ sơ) được tạo hồ sơ mặc định,
// không phải qua màn hình chọn cấp.
let saved = store.get('kh_profile', null);
if (!saved && done.length) {
  saved = normalizeProfile({ level: store.get('kh_level', undefined) });
  store.set('kh_profile', saved);
}

export const state = {
  /** Giáo trình của cấp đang học: { level, phases, days, refs } */
  course: null,
  /** Hồ sơ: { level, skills, minutes }; null = chưa chọn (lần đầu mở app) */
  profile: saved ? normalizeProfile(saved) : null,
  /** Mã các buổi đã hoàn thành, vd. 'cap-1:15' */
  done: new Set(done),
  /** Chữ/từ đã viết đạt từ 80 điểm */
  ok: new Set(store.get('kh_ok', [])),
  slow: store.get('kh_slow', false),
  /** Bộ thẻ ôn: { 'chữ Hàn': { vi, due, ivl, ease, reps, lapses, src } } */
  srs: store.get('kh_srs', {}),
  /** Nhật ký học: { 'YYYY-MM-DD': { m: phút, c: thẻ đã ôn, n: thẻ mới, d: buổi xong } } */
  log: store.get('kh_log', {}),
  /** Game: { best: { mã game: điểm }, plays, daily: ngày đã xong thử thách, xp, coins, freezes } */
  game: (g => ({ ...emptyGameStore(), ...g, best: migrateBest(g?.best) }))(store.get('kh_game', {})),
  /** Một năm ở Seoul: { day, date, rel, m, plays, name, vi, look, cash, today } (xem src/seoul/lib/progress.js) */
  world: cleanWorld(store.get('kh_world', null)) || emptyWorld(),
  /** Thi thử TOPIK: { cur: bài đang làm dở, log: các lần đã nộp } (xem src/lib/course/exam.js) */
  exams: cleanExams(store.get('kh_thi', null)) || emptyExams(),
  /** Các ngày nghỉ vừa được đóng băng tự động lần mở app này (để báo cho người học). */
  frozenNow: [],
};

/** Ghi tiến độ Một năm ở Seoul. */
export function saveWorld(w) {
  state.world = w;
  store.set('kh_world', w);
}

/** Ghi bài thi thử. */
export function saveExams(v) {
  state.exams = v;
  store.set('kh_thi', v);
}

/** Bối cảnh mở cảnh Seoul: cấp, buổi đã xong, độ thân, sự kiện đã xảy ra (đọc lại mỗi lần dùng, vì kh_world đổi trong lúc chơi). */
export const worldCtx = () => ({
  level: profile().level,
  isDone: id => state.done.has(id),
  get rel() { return state.world.rel || {}; },
  get seen() { return flagsOf(state.world); },
});

/** Cộng điểm (không thuộc game nào, vd. cảnh Seoul) vào điểm tích lũy. Trả về hạng mới nếu vừa lên hạng. */
export function gainPoints(n) {
  const r = addPoints(state.game, n);
  state.game = r.store;
  store.set('kh_game', r.store);
  return r.rankUp;
}

/** Ngày hôm nay theo giờ máy, 'YYYY-MM-DD'. */
export const today0 = () => dayKey();

/** Ghi thêm vào nhật ký hôm nay, vd. logStudy({ m: 1 }). */
export function logStudy(delta) {
  state.log = prune(add(state.log, today0(), delta), today0());
  store.set('kh_log', state.log);
}

/** Thêm các cặp { ko, vi } vào bộ thẻ. Trả về số thẻ mới thêm. */
export function addToDeck(pairs, src) {
  const r = addCards(state.srs, pairs, src);
  if (r.added) { state.srs = r.store; store.set('kh_srs', state.srs); }
  return r.added;
}

/** Chấm thẻ `ko` với mức `g` ('again' | 'hard' | 'good' | 'easy'). */
export function gradeCard(ko, g) {
  const card = state.srs[ko];
  if (!card) return;
  const wasNew = isNew(card);
  state.srs = { ...state.srs, [ko]: grade(card, g, today0()) };
  store.set('kh_srs', state.srs);
  logStudy({ c: 1, n: wasNew ? 1 : 0 });
}

/** Thẻ mới còn được học hôm nay (theo thời lượng trong hồ sơ). */
export const newLeft = () => newPerDay(profile().minutes) - dayLog(state.log, today0()).n;

/** Lượt ôn hôm nay: mã các thẻ đến hạn + thẻ mới còn trong giới hạn. */
export const reviewQueue = () => queue(state.srs, today0(), newLeft());

/** Hồ sơ đang dùng (chưa chọn thì dùng mặc định để vẫn hiện được giáo trình). */
export const profile = () => state.profile || normalizeProfile();

export function setProfile(p) {
  state.profile = normalizeProfile(p);
  store.set('kh_profile', state.profile);
}
export function setDone(id, on) {
  const was = state.done.has(id);
  on ? state.done.add(id) : state.done.delete(id);
  store.set('kh_done', [...state.done]);
  if (on && !was) logStudy({ d: 1 });
}
export function markOk(c) {
  state.ok.add(c);
  store.set('kh_ok', [...state.ok]);
}
export function setSlow(v) {
  state.slow = v;
  store.set('kh_slow', v);
}

/** Lộ trình của cấp đang học theo kỹ năng đã chọn. */
export const path = () => buildPath(state.course.days, state.course.tracks, profile().skills);

/** Buổi đầu tiên chưa hoàn thành trong lộ trình. */
export const today = () => {
  const p = path();
  return p.find(d => !state.done.has(d.id)) || p.at(-1);
};

/** Tìm buổi (hoặc bài đào sâu) theo đoạn URL đã đọc ({ level, track, n }); chỉ tìm trong cấp đang nạp. */
export function findDay(ref) {
  if (!ref || ref.level !== state.course.level) return null;
  const list = ref.track ? state.course.tracks?.find(t => t.key === ref.track)?.lessons || [] : state.course.days;
  return list.find(d => d.n === ref.n) || null;
}

/** Buổi trước / sau theo lộ trình riêng; bài không nằm trong lộ trình thì theo nhóm của nó. */
export function neighbours(d) {
  const p = path();
  let list = p.includes(d) ? p : d.track ? state.course.tracks.find(t => t.key === d.track).lessons : state.course.days;
  const i = list.indexOf(d);
  return { prev: list[i - 1], next: list[i + 1] };
}

// ---- Game

/**
 * Kho từ cho game: bộ flashcard + các cặp của buổi đã hoàn thành trong cấp đang học.
 * Chưa đủ 8 cặp thì thêm cả buổi hôm nay và các buổi trước đó.
 */
export function learnedCards() {
  const m = new Map(Object.entries(state.srs).map(([ko, c]) => [ko, c.vi]));
  const p = path();
  const addDay = d => { for (const c of cardsOf(d.md)) if (!m.has(c.ko)) m.set(c.ko, c.vi); };
  p.filter(d => state.done.has(d.id)).forEach(addDay);
  if (m.size < 8) p.slice(0, p.indexOf(today()) + 1).forEach(addDay);
  return [...m].map(([ko, vi]) => ({ ko, vi }));
}

/**
 * Từ vừa làm sai trong bài tập trắc nghiệm: thêm vào bộ thẻ nếu chưa có (thẻ mới), thẻ đã học thì hẹn ôn hôm nay.
 * Trả về danh sách chữ Hàn đã xử lý.
 */
export function reviewWrong(pairs, src) {
  addToDeck(pairs, src);
  reviewSoon(pairs.map(p => p.ko));
  return pairs.map(p => p.ko);
}

/** Các từ vừa sai trong game: thẻ đã học được hẹn ôn lại ngay hôm nay. */
export function reviewSoon(kos) {
  let changed = false;
  const srs = { ...state.srs };
  for (const ko of kos) {
    if (!srs[ko]) continue;
    const c = dueToday(srs[ko], today0());
    if (c !== srs[ko]) { srs[ko] = c; changed = true; }
  }
  if (changed) { state.srs = srs; store.set('kh_srs', srs); }
}

/**
 * Dùng đóng băng chuỗi cho các ngày nghỉ (nếu đủ). Gọi khi mở app và ngay sau khi đổi điểm lấy đóng băng,
 * nên đổi điểm ngay hôm sau ngày quên học vẫn cứu được chuỗi.
 */
export function useFreezes() {
  const r = applyFreezes(state.log, today0(), state.game.freezes || 0);
  if (!r.used.length) return 0;
  state.log = r.log; store.set('kh_log', state.log);
  state.game = { ...state.game, freezes: r.left }; store.set('kh_game', state.game);
  state.frozenNow = [...state.frozenNow, ...r.used];
  return r.used.length;
}
useFreezes();

/** Đổi điểm lấy một đóng băng chuỗi. Trả về { ok, why, used (số ngày vừa được đóng băng ngay) }. */
export function buyFreeze() {
  const r = buy(state.game);
  if (!r.ok) return { ...r, used: 0 };
  state.game = r.store; store.set('kh_game', r.store);
  const used = useFreezes();
  if (used) state.frozenNow = [];
  return { ...r, used };
}

/**
 * Phạm vi các game theo cấp và các buổi đã xong: { forms, types } (chia động từ), roles (trợ từ),
 * native, clock (số thuần Hàn, đọc giờ).
 */
export const gameScope = () => {
  const lv = profile().level, done = id => state.done.has(id);
  return { ...verbScope(lv, done), roles: particleRoles(lv, done), ...numberScope(lv, done) };
};

/**
 * Lý do game `id` còn khoá trên máy này ('' nếu chơi được): kho từ, tiến độ (chia động từ, trợ từ, số),
 * Nghe chép cần trình duyệt đọc được tiếng Hàn, Đọc to cần nhận được giọng nói (Web Speech hoặc bàn phím có đọc chính tả).
 */
export function gameLock(id, pool = learnedCards(), scope = gameScope()) {
  if (id === 'nghe-chep' && typeof speechSynthesis === 'undefined') return 'Trình duyệt này chưa đọc được tiếng Hàn.';
  if (id === 'doc-to' && !canListen() && !canDictate()) return 'Trình duyệt này chưa nhận được giọng nói. Hãy thử Chrome trên Android hoặc máy tính.';
  return lockReason(id, pool, scope);
}

/** Game của thử thách hôm nay, chỉ trong các game đang chơi được (null nếu chưa game nào chơi được). */
/** Mã route để vào game `id` (#game-…): Ôn nhanh vào thẳng chủ đề Trộn nếu đã mở, không thì màn chọn chủ đề. */
export const gameHref = id => (id === 'on-nhanh' && !topicLock('tron', learnedCards(), gameScope()) ? 'on-nhanh-tron' : id);

export const todayGame = (pool = learnedCards()) => {
  const scope = gameScope();
  return dailyGame(today0(), GAMES.map(g => g.id).filter(id => !gameLock(id, pool, scope)));
};

/** Ghi điểm một lượt chơi; trả về { best, daily } để báo kỷ lục mới / xong thử thách hôm nay. */
export function savePlay(id, score) {
  const r = recordPlay(state.game, id, score, today0(), todayGame());
  state.game = r.store;
  store.set('kh_game', r.store);
  return r;
}

// Thời gian chơi cộng vào số phút học hôm nay (gom đủ phút mới ghi).
let playSec = 0;
export function logPlay(sec) {
  playSec += Math.max(0, sec);
  const m = Math.floor(playSec / 60);
  if (m) { playSec -= m * 60; logStudy({ m }); }
}

// ---- Sao lưu / chuyển máy

/** Bản sao lưu toàn bộ tiến độ trên máy này; ghi lại thời điểm để nhắc sao lưu định kỳ. */
export function backupNow() {
  const b = makeBackup(k => store.get(k, undefined));
  store.set('kh_backup', b.at);
  return b;
}

/** Thời điểm sao lưu gần nhất (ISO) hoặc null. */
export const lastBackup = () => store.get('kh_backup', null);

/** Ghi đè tiến độ bằng dữ liệu đã kiểm tra (checkBackup). Gọi xong thì tải lại trang. */
export function restore(data) {
  for (const k of KEYS) { try { localStorage.removeItem(k); } catch { /* bỏ qua */ } }
  for (const [k, v] of Object.entries(data)) store.set(k, v);
  store.set('kh_backup', new Date().toISOString());
}
