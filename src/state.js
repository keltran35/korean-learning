// Trạng thái dùng chung + tiến độ học, lưu trong localStorage của trình duyệt.
import { DEFAULT_LEVEL, migrateDone } from './lib/levels.js';

const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* bộ nhớ bị chặn: bỏ qua */ } },
};

// Bản cũ lưu số buổi (15); bản mới lưu mã buổi ('cap-1:15'). Chuyển một lần rồi ghi lại.
const rawDone = store.get('kh_done', []);
const done = migrateDone(rawDone);
if (rawDone.some(x => typeof x === 'number')) store.set('kh_done', done);

export const state = {
  /** Giáo trình của cấp đang học: { level, phases, days, refs } */
  course: null,
  /** Cấp đang học, vd. 'cap-1' */
  level: store.get('kh_level', DEFAULT_LEVEL),
  /** Mã các buổi đã hoàn thành, vd. 'cap-1:15' */
  done: new Set(done),
  /** Chữ/từ đã viết đạt từ 80 điểm */
  ok: new Set(store.get('kh_ok', [])),
  slow: store.get('kh_slow', false),
};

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
export function setLevel(id) {
  state.level = id;
  store.set('kh_level', id);
}

/** Buổi đầu tiên chưa hoàn thành trong cấp đang học. */
export const today = () => state.course.days.find(d => !state.done.has(d.id)) || state.course.days.at(-1);

/** Tìm buổi theo đoạn URL đã đọc ({ level, n }); chỉ tìm trong cấp đang nạp. */
export const findDay = ref => (ref && ref.level === state.course.level ? state.course.days.find(d => d.n === ref.n) : null);
