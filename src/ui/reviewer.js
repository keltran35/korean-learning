// Lượt ôn thẻ: hiện nghĩa tiếng Việt → người học nói/viết tiếng Hàn → lật thẻ, nghe → tự chấm 4 mức.
// Dùng ở tab Flashcard và phần "Ôn bài cũ" của buổi học. Trả về hàm dọn dẹp.
import { esc } from '../lib/util.js';
import { GRADES, nextLabel } from '../lib/progress/srs.js';
import { state, gradeCard, today0 } from '../app/state.js';
import { say } from './speech.js';

/**
 * @param el     phần tử để vẽ vào
 * @param keys   mã các thẻ cần ôn (chữ Hàn), theo thứ tự
 * @param onDone gọi khi ôn hết (để màn hình cha vẽ lại số liệu)
 */
export function reviewer(el, keys, onDone = () => {}) {
  const q = [...keys];
  const again = new Map(); // số lần một thẻ bị "Quên" trong lượt này
  let done = 0, shown = false;

  const finish = () => {
    el.innerHTML = `<div class="rv rv-end"><p class="rv-big">Xong lượt ôn!</p>
      <p class="hint">${done} lần chấm flashcard. Flashcard nào bạn nhớ tốt sẽ được hẹn gặp lại thưa dần.</p></div>`;
    onDone();
  };

  const draw = () => {
    if (!q.length) return finish();
    const ko = q[0], c = state.srs[ko];
    shown = false;
    el.innerHTML = `<div class="rv">
      <p class="hint rv-count">Còn ${q.length} flashcard</p>
      <div class="rv-card">
        <p class="rv-vi">${esc(c.vi)}</p>
        <p class="hint rv-ask">Nói to (hoặc viết ra) câu tiếng Hàn, rồi lật flashcard.</p>
        <p class="rv-ko" hidden><button class="ko" type="button">${esc(ko)}</button></p>
      </div>
      <div class="acts center rv-flip"><button class="btn pri" type="button" data-a="flip">Lật flashcard</button></div>
      <div class="rv-grades" hidden>${GRADES.map(([g, label], i) => `<button class="btn rv-${g}" type="button" data-g="${g}">
        <b>${label}</b><small>${nextLabel(c, g, today0())}</small><kbd>${i + 1}</kbd></button>`).join('')}</div>
    </div>`;
    el.querySelector('[data-a=flip]').onclick = flip;
    el.querySelector('.rv-card').onclick = e => { if (!e.target.closest('button')) flip(); };
    el.querySelectorAll('[data-g]').forEach(b => (b.onclick = () => rate(b.dataset.g)));
  };

  const flip = () => {
    if (shown || !q.length) return;
    shown = true;
    el.querySelector('.rv-ko').hidden = false;
    el.querySelector('.rv-ask').hidden = true;
    el.querySelector('.rv-flip').hidden = true;
    el.querySelector('.rv-grades').hidden = false;
    say(q[0]);
  };

  const rate = g => {
    if (!shown) return;
    const ko = q.shift();
    gradeCard(ko, g);
    done++;
    // Quên thì gặp lại cuối lượt (tối đa 2 lần, tránh vòng lặp mãi).
    if (g === 'again' && (again.get(ko) || 0) < 2) { again.set(ko, (again.get(ko) || 0) + 1); q.push(ko); }
    draw();
  };

  // Phím tắt: Space/Enter lật thẻ, 1–4 chấm.
  const onKey = e => {
    if (!el.isConnected || e.target.closest?.('input, textarea')) return;
    if ((e.key === ' ' || e.key === 'Enter') && !shown && q.length) { e.preventDefault(); flip(); }
    const g = GRADES[+e.key - 1];
    if (g && shown) rate(g[0]);
  };
  document.addEventListener('keydown', onKey);

  draw();
  return () => document.removeEventListener('keydown', onKey);
}
