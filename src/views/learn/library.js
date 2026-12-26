import { esc } from '../../lib/util.js';
import { state } from '../../app/state.js';
import { mdNode, $ } from '../../ui/dom.js';
import { enter, view } from '../../ui/shell.js';
import { answerPageMd } from '../../lib/course/answers.js';

const firstLine = md => (md.split('\n').find(l => l.trim() && !/^[|#]/.test(l)) || '').replace(/[*\\]/g, '').slice(0, 90);

export function showLibrary() {
  enter('me');
  view().innerHTML = `<section class="band"><div class="wrap narrow"><a class="back" href="#me">‹ Tôi</a><h1>Tài liệu</h1>
    <p class="lead">Phần tham khảo dùng chung cho mọi buổi.</p>
    <div class="libs"><a href="#tra-cuu">🔎 Tra cứu<span>Tìm từ, nghĩa hoặc mẫu ngữ pháp trong giáo trình mọi cấp.</span></a><a href="#so-tay">📒 Sổ tay ngữ pháp<span>Mọi mẫu ngữ pháp theo thứ tự học, từ Sơ cấp tới Trung cấp.</span></a><a href="#huong-dan">Hướng dẫn sử dụng<span>Cách dùng từng phần của app: buổi học, flashcard, game, sao lưu, báo lỗi.</span></a>${state.course.refs.map(r => `<a href="#ref-${r.id}">${esc(r.title)}<span>${esc(firstLine(r.md))}</span></a>`).join('')}</div>
  </div></section>`;
}

export function showRef(id) {
  const r = state.course.refs[id];
  if (!r) return showLibrary();
  enter('me');
  view().innerHTML = `<article class="band"><div class="wrap narrow"><a class="back" href="#lib">‹ Tài liệu</a>
    <h1>${esc(r.title)}</h1><div id="lesson"></div></div></article>`;
  // Trang Đáp án: bảng đáp án dài đổi thành từng khối, mỗi ý một dòng.
  $('#lesson').append(mdNode(/^Đáp án/.test(r.title) ? answerPageMd(r.md) : r.md));
}
