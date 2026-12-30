// Đọc to từng câu vào micro rồi xem máy nghe được gì. Dùng ở game Đọc to và phần Phản xạ của buổi học.
import { esc } from '../lib/util.js';
import { checkSpeech, SPEAK_PASS } from '../lib/korean/speech-check.js';
import { listen } from './listen.js';
import { hush, say } from './speech.js';

/** Tô từng âm tiết của câu mẫu theo `ans` ([{ ok }] theo thứ tự âm tiết); dấu câu, khoảng trắng giữ nguyên. */
function painted(ko, ans) {
  let k = 0;
  return [...ko.normalize('NFC')].map(ch => (/[가-힣ㄱ-ㅣ0-9]/.test(ch) ? `<span class="${ans[k++]?.ok ? 'nc-ok' : 'nc-miss'}">${esc(ch)}</span>` : esc(ch))).join('');
}

/**
 * Vẽ lần lượt các câu `items` ([{ ko, vi? }]) vào `box`. `top(i)`: HTML đầu mỗi câu (đã escape).
 * `onNext(câu, kết quả tốt nhất kèm `at` = lần đọc thứ mấy, null nếu chưa đọc)` khi sang câu sau; `onEnd()` khi hết.
 * Trả về hàm dọn dẹp (tắt micro).
 */
export function speaking(box, items, { top = i => `Câu ${i + 1}/${items.length}`, onNext = () => {}, onEnd = () => {} } = {}) {
  let i = 0, stop = null, turn = 0;
  const quiet = () => { turn++; stop?.(); stop = null; };

  const render = () => {
    const it = items[i];
    let best = null, tries = 0;
    box.innerHTML = `<div class="gm-top">${top(i)}</div>
      <p class="rd-line" lang="ko">${esc(it.ko)}</p>${it.vi ? `<p class="rd-vi">${esc(it.vi)}</p>` : ''}
      <div class="acts center"><button class="btn" type="button" data-a="nghe">🔊 Nghe mẫu</button><button class="btn pri" type="button" data-a="doc">🎤 Đọc</button></div>
      <div class="rd-res" aria-live="polite"></div>
      <div class="acts center"><button class="btn" type="button" data-a="sau">Bỏ qua ›</button></div>`;
    const q = s => box.querySelector(s), mic = q('[data-a=doc]'), res = q('.rd-res'), next = q('[data-a=sau]'), line = q('.rd-line');
    q('[data-a=nghe]').onclick = () => { quiet(); mic.textContent = '🎤 Đọc'; say(it.ko); };
    next.onclick = () => {
      quiet(); hush();
      onNext(it, best);
      if (++i < items.length) render(); else onEnd();
    };
    mic.onclick = () => {
      if (stop) return stop();
      hush();
      const my = ++turn;
      line.textContent = it.ko;
      mic.textContent = '⏹️ Đang nghe… bấm để dừng';
      res.innerHTML = '<p class="hint" data-t></p>';
      const idle = () => { stop = null; mic.textContent = tries ? '🎤 Đọc lại' : '🎤 Đọc'; };
      let h;
      try { h = listen(t => { const p = res.querySelector('[data-t]'); if (my === turn && p) p.textContent = t; }); } catch {
        idle(); res.innerHTML = '<p>Chưa mở được micro, thử lại nhé.</p>'; return;
      }
      stop = h.stop;
      h.done.then(alts => {
        if (my !== turn) return;
        if (!alts.length) { idle(); res.innerHTML = '<p>Chưa nghe rõ. Bấm Đọc rồi nói to, gần micro hơn nhé.</p>'; return; }
        tries++;
        idle();
        const r = checkSpeech(it.ko, alts);
        if (!best || r.score > best.score) best = { ...r, at: tries };
        line.innerHTML = painted(it.ko, r.ans);
        res.innerHTML = `<p><b>${r.exact ? '✓ Khớp cả câu' : r.score >= SPEAK_PASS ? '👍 Gần khớp' : 'Chưa khớp, đọc chậm lại nhé'}</b> · ${r.ans.filter(x => x.ok).length}/${r.ans.length} âm tiết</p>
          ${r.exact ? '' : `<p>Máy nghe được: <span lang="ko">${esc(r.heard)}</span></p>`}
          ${r.tips.map(t => `<p class="hint">💡 ${esc(t)}</p>`).join('')}`;
        next.textContent = i + 1 < items.length ? 'Câu tiếp ›' : 'Xong';
        next.classList.toggle('pri', r.score >= SPEAK_PASS);
      }, err => {
        if (my !== turn) return;
        idle();
        res.innerHTML = `<p>${esc(err.message)}</p>`;
      });
    };
  };
  render();
  return quiet;
}
