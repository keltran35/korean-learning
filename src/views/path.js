import { esc } from '../lib/util.js';
import { levelById } from '../lib/levels.js';
import { state, today } from '../state.js';
import { enter, view } from '../ui/shell.js';
import { dayRow } from './parts.js';

export function showPath() {
  enter('path');
  const { days, phases } = state.course, now = today();
  const lv = levelById(state.course.level);
  view().innerHTML = `<section class="band"><div class="wrap narrow"><p class="kick hint">${esc(lv.topik)}</p><h1>${esc(lv.name)}</h1>
    <p class="lead">${days.filter(x => state.done.has(x.id)).length}/${days.length} buổi đã xong. Chạm một buổi để học hoặc ôn lại.</p>
    ${phases.map(p => `<div class="phase"><h2>${esc(p.wk)} · ${esc(p.name)}</h2><p>${esc(p.intro.split('\n')[0])}</p>
      <div class="rows">${p.days.map(d => dayRow(d, now)).join('')}</div></div>`).join('')}
  </div></section>`;
}
