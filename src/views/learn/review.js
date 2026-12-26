// Tab "Flashcard": ôn các flashcard đến hạn và flashcard mới trong ngày (SRS).
import { deckStats } from '../../lib/progress/srs.js';
import { daySlug } from '../../lib/course/levels.js';
import { state, reviewQueue, newLeft, today0, today } from '../../app/state.js';
import { enter, onLeave, view } from '../../ui/shell.js';
import { reviewer } from '../../ui/reviewer.js';

export function showReview() {
  enter('review');
  view().innerHTML = `<section class="band"><div class="wrap narrow">
    <h1>Ôn flashcard</h1>
    <p class="lead" id="rvStats"></p>
    <div id="rvBox"></div>
  </div></section>`;

  const stats = () => {
    const s = deckStats(state.srs, today0());
    document.getElementById('rvStats').textContent = s.total
      ? `${s.due} đến hạn · ${Math.max(0, Math.min(s.fresh, newLeft()))} mới hôm nay · bộ có ${s.total} flashcard`
      : '';
  };
  stats();

  const box = document.getElementById('rvBox');
  const keys = reviewQueue();
  if (!Object.keys(state.srs).length) {
    box.innerHTML = `<div class="md"><p>Bộ flashcard còn trống. Mỗi khi bấm <b>Hoàn thành buổi này</b>, các từ và câu trong buổi
      (dạng <i>chữ Hàn (nghĩa)</i>) được thêm vào đây và app tự hẹn ngày ôn lại: nhớ tốt thì gặp lại thưa dần, quên thì gặp lại sớm.</p>
      <p><a class="btn pri" href="#day-${daySlug(today())}">Vào bài hôm nay</a></p></div>`;
    return;
  }
  if (!keys.length) {
    box.innerHTML = `<div class="md"><p class="rv-big">Hôm nay ôn xong rồi.</p>
      <p>Flashcard tiếp theo sẽ đến hạn vào những ngày tới. Học buổi mới để có thêm flashcard.</p></div>`;
    return;
  }
  onLeave(reviewer(box, keys, stats));
}
