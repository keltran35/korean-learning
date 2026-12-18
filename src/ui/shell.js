// Khung app: vùng nội dung, tab dưới cùng, dọn dẹp khi chuyển màn hình.
let leaveFns = [];

export const view = () => document.getElementById('view');

/** Gọi khi mở một màn hình mới: dọn màn hình cũ, đánh dấu tab, cuộn lên đầu. */
export function enter(tab) {
  for (const f of leaveFns) { try { f(); } catch { /* bỏ qua */ } }
  leaveFns = [];
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.t === tab));
  window.scrollTo(0, 0);
}

/** Đăng ký việc cần dọn (timer, animation…) khi rời màn hình hiện tại. */
export const onLeave = fn => leaveFns.push(fn);
