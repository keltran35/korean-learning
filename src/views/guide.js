// Hướng dẫn sử dụng (#huong-dan): nội dung ở content/huong-dan/huong-dan.md, gói sẵn vào app để đọc offline.
import guideMd from '../../content/huong-dan/huong-dan.md?raw';
import { esc } from '../lib/util.js';
import { state } from '../state.js';
import { mdNode, $, reduceMotion } from '../ui/dom.js';
import { enter, view } from '../ui/shell.js';

/** Tên các mục (dòng `## …`) theo thứ tự, để làm mục lục. */
export const guideSections = md => md.split('\n').filter(l => /^## /.test(l)).map(l => l.slice(3).trim());

export function showGuide() {
  enter('me');
  const secs = guideSections(guideMd);
  view().innerHTML = `<article class="band"><div class="wrap narrow">
    <a class="back" href="${state.profile ? '#me' : '#start'}">‹ ${state.profile ? 'Tôi' : 'Bắt đầu học'}</a>
    <h1>Hướng dẫn sử dụng</h1>
    <p class="lead">Mọi thứ trong app, từ chọn lộ trình, học một buổi, ôn flashcard tới game, sao lưu và báo lỗi.</p>
    <nav class="gd-toc" aria-label="Mục lục"><b>Mục lục</b><ol>${secs.map((s, i) => `<li><button type="button" data-i="${i}">${esc(s)}</button></li>`).join('')}</ol></nav>
    <div id="lesson" class="gd"></div>
    <p class="gap-top"><button class="btn" type="button" id="gdTop">↑ Về mục lục</button></p>
  </div></article>`;
  $('#lesson').append(mdNode(guideMd));
  // Mục lục dùng nút cuộn (không dùng link #…, vì router coi #… là đổi màn hình).
  const heads = [...view().querySelectorAll('#lesson h3')];
  const behavior = reduceMotion ? 'auto' : 'smooth';
  view().querySelectorAll('.gd-toc button').forEach(b => (b.onclick = () => heads[+b.dataset.i]?.scrollIntoView({ behavior, block: 'start' })));
  $('#gdTop').onclick = () => view().querySelector('.gd-toc').scrollIntoView({ behavior, block: 'start' });
}
