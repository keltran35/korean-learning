// Trạng thái dùng chung + tiến độ học, lưu trong localStorage của trình duyệt.
import { migrateDone } from './lib/levels.js';
import { buildPath, normalizeProfile } from './lib/plan.js';
import { addCards, grade, queue, isNew, dayKey, newPerDay } from './lib/srs.js';
import { add, dayLog, prune } from './lib/stats.js';
import { KEYS, makeBackup } from './lib/backup.js';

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
};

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
