// Trạng thái dùng chung + tiến độ học, lưu trong localStorage của trình duyệt.
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* bộ nhớ bị chặn: bỏ qua */ } },
};

export const state = {
  /** Giáo trình đã parse: { phases, refs, days } */
  course: null,
  /** Số các buổi đã hoàn thành */
  done: new Set(store.get('kh_done', [])),
  /** Chữ/từ đã viết đạt từ 80 điểm */
  ok: new Set(store.get('kh_ok', [])),
  slow: store.get('kh_slow', false),
};

export function setDone(n, on) {
  on ? state.done.add(n) : state.done.delete(n);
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

/** Buổi đầu tiên chưa hoàn thành. */
export const today = () => state.course.days.find(d => !state.done.has(d.n)) || state.course.days.at(-1);
