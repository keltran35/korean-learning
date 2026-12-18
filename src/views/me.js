// Tab "Tôi": hồ sơ học (cấp, kỹ năng, thời lượng), tiến độ theo từng cấp, tài liệu.
import { esc } from '../lib/util.js';
import { LEVELS, levelById } from '../lib/levels.js';
import { state, profile, path, today } from '../state.js';
import { enter, view } from '../ui/shell.js';

export function showMe() {
  enter('me');
  const p = profile(), lv = levelById(state.course.level);
  const steps = path(), doneHere = steps.filter(d => state.done.has(d.id)).length;
  // Số buổi đã xong ở mọi cấp (mã buổi dạng 'cap-1:15').
  const byLevel = LEVELS.map(l => [l, [...state.done].filter(id => id.startsWith(l.id + ':')).length]).filter(([, n]) => n);

  view().innerHTML = `<section class="band"><div class="wrap narrow">
    <h1>Tôi</h1>
    <h2>Lộ trình đang học</h2>
    <dl class="facts">
      <dt>Cấp độ</dt><dd>${esc(lv.name)} <span class="hint">${esc(lv.topik)}</span></dd>
      <dt>Kỹ năng đào sâu</dt><dd>${p.skills.length ? p.skills.map(esc).join(', ') : 'Chưa chọn'}</dd>
      <dt>Mỗi ngày</dt><dd>${p.minutes} phút</dd>
      <dt>Tiến độ</dt><dd>${doneHere}/${steps.length} buổi · buổi tiếp theo: ${esc(today().label)}</dd>
    </dl>
    <div class="acts"><a class="btn pri" href="#start">Đổi lộ trình</a></div>
    ${byLevel.length > 1 ? `<h2>Đã học ở các cấp</h2><dl class="facts">${byLevel.map(([l, n]) => `<dt>${esc(l.name)}</dt><dd>${n} buổi</dd>`).join('')}</dl>` : ''}
    <h2>Tài liệu</h2>
    <p><a href="#lib">Tổng quan, lộ trình, đáp án, đề TOPIK và công cụ luyện phản xạ ›</a></p>
    <p class="hint">Tiến độ chỉ lưu trên trình duyệt của máy này.</p>
  </div></section>`;
}
