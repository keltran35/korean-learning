// Hướng dẫn sử dụng (#huong-dan) và cách chơi Một năm ở Seoul (#huong-dan-seoul): nội dung ở content/huong-dan/,
// gói sẵn vào app để đọc offline.
import guideMd from '../../../content/huong-dan/huong-dan.md?raw';
import seoulMd from '../../../content/huong-dan/seoul.md?raw';
import { esc } from '../../lib/util.js';
import { state } from '../../app/state.js';
import { mdNode, $, reduceMotion } from '../../ui/dom.js';
import { enter, view } from '../../ui/shell.js';

/** Tên các mục (dòng `## …`) theo thứ tự, để làm mục lục. */
export const guideSections = md => md.split('\n').filter(l => /^## /.test(l)).map(l => l.slice(3).trim());

/** Nội dung để hiện trong app: link sang file seoul.md thành link màn hình. */
export const guideBody = md => md.replaceAll('(seoul.md)', '(#huong-dan-seoul)');

/** `page`: '' là hướng dẫn cả app, 'seoul' là cách chơi Một năm ở Seoul. */
export function showGuide(page = '') {
  const seoul = page === 'seoul', md = guideBody(seoul ? seoulMd : guideMd);
  enter(seoul ? 'practice' : 'me');
  const secs = guideSections(md);
  const back = seoul ? ['#huong-dan', 'Hướng dẫn sử dụng'] : state.profile ? ['#me', 'Tôi'] : ['#start', 'Bắt đầu học'];
  view().innerHTML = `<article class="band"><div class="wrap narrow">
    <a class="back" href="${back[0]}">‹ ${back[1]}</a>
    <h1>${seoul ? '🏙️ Cách chơi Một năm ở Seoul' : 'Hướng dẫn sử dụng'}</h1>
    ${seoul ? (state.profile ? '<p><a class="btn pri" href="#seoul">Vào chơi ›</a></p>' : '') : '<p class="lead">Mọi thứ trong app, từ chọn lộ trình, học một buổi, ôn flashcard tới game, sao lưu và báo lỗi.</p>'}
    <nav class="gd-toc" aria-label="Mục lục"><b>Mục lục</b><ol>${secs.map((s, i) => `<li><button type="button" data-i="${i}">${esc(s)}</button></li>`).join('')}</ol></nav>
    <div id="lesson" class="gd"></div>
    <p class="gap-top"><button class="btn" type="button" id="gdTop">↑ Về mục lục</button></p>
  </div></article>`;
  $('#lesson').append(mdNode(md));
  // Mục lục dùng nút cuộn (không dùng link #…, vì router coi #… là đổi màn hình).
  const heads = [...view().querySelectorAll('#lesson h3')];
  const behavior = reduceMotion ? 'auto' : 'smooth';
  view().querySelectorAll('.gd-toc button').forEach(b => (b.onclick = () => heads[+b.dataset.i]?.scrollIntoView({ behavior, block: 'start' })));
  $('#gdTop').onclick = () => view().querySelector('.gd-toc').scrollIntoView({ behavior, block: 'start' });
}
