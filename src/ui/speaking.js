// Đọc to từng câu vào micro (của trình duyệt, hoặc nút 🎤 trên bàn phím) rồi xem máy nghe được gì. Dùng ở game Đọc to và phần Phản xạ của buổi học.
import { esc } from '../lib/util.js';
import { checkSpeech, SPEAK_PASS } from '../lib/korean/speech-check.js';
import { listen, canListen, canDictate } from './listen.js';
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
  let i = 0, stop = null, turn = 0, best = null, tries = 0;
  let keyboard = !canListen(); // đọc bằng nút 🎤 của bàn phím thay cho micro của trình duyệt
  const quiet = () => { turn++; stop?.(); stop = null; };

  const render = () => {
    const it = items[i];
    box.innerHTML = `<div class="gm-top">${top(i)}</div>
      <p class="rd-line" lang="ko">${esc(it.ko)}</p>${it.vi ? `<p class="rd-vi">${esc(it.vi)}</p>` : ''}
      ${keyboard ? `<input class="nc-in" type="text" lang="ko" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Chạm vào đây để đọc" aria-label="Đọc bằng nút micro của bàn phím">
        <p class="hint">Chạm vào ô, đổi sang bàn phím <b>tiếng Hàn</b> (🌐), bấm 🎤 trên bàn phím rồi đọc. Không thấy 🎤 trên iPhone: Cài đặt › Cài đặt chung › Bàn phím › bật Đọc chính tả.</p>` : ''}
      <div class="acts center"><button class="btn" type="button" data-a="nghe">🔊 Nghe mẫu</button><button class="btn pri" type="button" data-a="doc"></button></div>
      <div class="rd-res" aria-live="polite"></div>
      <div class="acts center"><button class="btn" type="button" data-a="sau">Bỏ qua ›</button></div>`;
    const q = s => box.querySelector(s), mic = q('[data-a=doc]'), res = q('.rd-res'), next = q('[data-a=sau]'), line = q('.rd-line'), input = q('.nc-in');
    const idle = () => { stop = null; mic.textContent = keyboard ? '✓ Chấm' : tries ? '🎤 Đọc lại' : '🎤 Đọc'; };
    const fail = msg => {
      idle();
      res.innerHTML = `<p>${esc(msg)}</p>${canDictate() ? '<p><button class="btn" type="button" data-a="phim">⌨️ Đọc bằng 🎤 của bàn phím</button></p>' : ''}`;
      const swap = q('[data-a=phim]');
      if (swap) swap.onclick = () => { keyboard = true; render(); };
    };
    const nextLabel = () => {
      if (!best) return;
      next.textContent = i + 1 < items.length ? 'Câu tiếp ›' : 'Xong';
      next.classList.toggle('pri', best.score >= SPEAK_PASS);
    };
    const grade = alts => {
      tries++;
      idle();
      const r = checkSpeech(it.ko, alts);
      if (!best || r.score > best.score) best = { ...r, at: tries };
      line.innerHTML = painted(it.ko, r.ans);
      res.innerHTML = `<p><b>${r.exact ? '✓ Khớp cả câu' : r.score >= SPEAK_PASS ? '👍 Gần khớp' : 'Chưa khớp, đọc chậm lại nhé'}</b> · ${r.ans.filter(x => x.ok).length}/${r.ans.length} âm tiết</p>
        ${r.exact ? '' : `<p>Máy nghe được: <span lang="ko">${esc(r.heard)}</span></p>`}
        ${r.tips.map(t => `<p class="hint">💡 ${esc(t)}</p>`).join('')}`;
      nextLabel();
    };
    idle();
    nextLabel();
    q('[data-a=nghe]').onclick = () => { quiet(); idle(); input?.blur(); say(it.ko); };
    next.onclick = () => {
      quiet(); hush();
      onNext(it, best);
      best = null; tries = 0;
      if (++i < items.length) render(); else onEnd();
    };
    if (keyboard) {
      mic.onclick = () => {
        input.blur(); // kết thúc đọc chính tả trước, để chữ cuối kịp vào ô
        const text = input.value.trim();
        if (!text) return input.focus();
        grade([text]);
        input.value = ''; // sẵn ô trống để đọc lại
      };
      input.onfocus = hush;
      input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); mic.click(); } };
      return;
    }
    mic.onclick = () => {
      if (stop) return stop();
      hush();
      const my = ++turn;
      line.textContent = it.ko;
      mic.textContent = '⏹️ Đang nghe… bấm để dừng';
      res.innerHTML = '<p class="hint" data-t></p>';
      const h = listen(t => { const p = res.querySelector('[data-t]'); if (my === turn && p) p.textContent = t; });
      stop = h.stop;
      h.done.then(alts => {
        if (my !== turn) return;
        if (alts.length) grade(alts); else fail('Chưa nghe rõ. Bấm Đọc rồi nói to, gần micro hơn nhé.');
      }, err => { if (my === turn) fail(err.message); });
    };
  };
  render();
  return quiet;
}
