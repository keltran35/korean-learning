import { esc } from '../lib/util.js';
import { weekOf } from '../lib/course.js';
import { daySlug } from '../lib/levels.js';
import { state } from '../state.js';

/** Một dòng buổi học trong danh sách. */
export function dayRow(d, now) {
  const isDone = state.done.has(d.id);
  const status = isDone ? 'Đã xong' : d === now ? 'Hôm nay' : 'Tuần ' + weekOf(d);
  return `<a class="row ${isDone ? 'done' : ''} ${d === now ? 'now' : ''}" href="#day-${daySlug(d)}">
    <span class="n">${d.label.replace('Ngày ', '')}</span>
    <span><span class="t">${esc(d.title)}</span><br><span class="s">${status}</span></span>
    <span aria-hidden="true">›</span></a>`;
}
