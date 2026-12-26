import { esc } from '../../lib/util.js';
import { weekOf } from '../../lib/course/course.js';
import { daySlug } from '../../lib/course/levels.js';
import { state } from '../../app/state.js';

/** Một dòng buổi học trong danh sách. */
export function dayRow(d, now) {
  const isDone = state.done.has(d.id);
  const status = isDone ? 'Đã xong' : d === now ? 'Hôm nay' : d.track ? `Đào sâu · ${d.skill}` : 'Tuần ' + weekOf(d);
  return `<a class="row ${isDone ? 'done' : ''} ${d === now ? 'now' : ''} ${d.track ? 'deep' : ''}" href="#day-${daySlug(d)}">
    <span class="n">${d.track ? `${d.n}` : d.label.replace('Ngày ', '')}</span>
    <span><span class="t">${d.track ? `${esc(d.skill)}: ` : ''}${esc(d.title)}</span><br><span class="s">${esc(status)}</span></span>
    <span aria-hidden="true">›</span></a>`;
}
