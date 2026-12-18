// Trạng thái dùng chung + tiến độ học, lưu trong localStorage của trình duyệt.
import { migrateDone } from './lib/levels.js';
import { buildPath, normalizeProfile } from './lib/plan.js';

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
};

/** Hồ sơ đang dùng (chưa chọn thì dùng mặc định để vẫn hiện được giáo trình). */
export const profile = () => state.profile || normalizeProfile();

export function setProfile(p) {
  state.profile = normalizeProfile(p);
  store.set('kh_profile', state.profile);
}
export function setDone(id, on) {
  on ? state.done.add(id) : state.done.delete(id);
  store.set('kh_done', [...state.done]);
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

/** Tìm buổi theo đoạn URL đã đọc ({ level, n }); chỉ tìm trong cấp đang nạp. */
export const findDay = ref => (ref && ref.level === state.course.level ? state.course.days.find(d => d.n === ref.n) : null);
