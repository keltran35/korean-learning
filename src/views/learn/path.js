import { esc } from '../../lib/util.js';
import { levelById } from '../../lib/course/levels.js';
import { state, today, path } from '../../app/state.js';
import { enter, view } from '../../ui/shell.js';
import { dayRow } from './parts.js';

export function showPath() {
  enter('path');
  const { phases } = state.course, now = today(), steps = path();
  const lv = levelById(state.course.level);
  // Bài đào sâu nằm trong giai đoạn của buổi chính đứng trước nó.
  const byPhase = new Map(phases.map(p => [p, []]));
  let cur = phases[0];
  for (const d of steps) { if (!d.track) cur = d.phase; byPhase.get(cur)?.push(d); }
  const deep = steps.filter(d => d.track).length;
  view().innerHTML = `<section class="band"><div class="wrap narrow"><p class="kick hint">${esc(lv.topik)}</p><h1>${esc(lv.name)}</h1>
    <p class="lead">${steps.filter(x => state.done.has(x.id)).length}/${steps.length} buổi đã xong${deep ? `, gồm ${deep} bài đào sâu kỹ năng` : ''}. Chạm một buổi để học hoặc ôn lại.</p>
    ${phases.map(p => `<div class="phase"><h2>${esc(p.wk)} · ${esc(p.name)}</h2><p>${esc(p.intro.split('\n')[0].replace(/\*\*/g, ''))}</p>
      <div class="rows">${byPhase.get(p).map(d => dayRow(d, now)).join('')}</div></div>`).join('')}
  </div></section>`;
}
