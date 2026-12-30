// Hội thoại của "Một năm ở Seoul": hộp thoại kiểu game (ảnh người nói, câu đang nói, lựa chọn trả lời) nằm trong
// khung game. Chỉ hiện lượt hiện tại, không cộng dồn lịch sử nên không phải cuộn. Câu người chơi nói hiện thành
// bong bóng trên đầu nhân vật (`onReply`). Cảnh đã điền tên, giá… bằng fillScene; chấm câu ở src/seoul/lib/reply.js.
import { esc } from '../../lib/util.js';
import { MODE_NAMES, tileSet, judge, matchReply } from '../lib/reply.js';
import { bestReply } from '../lib/scenes.js';
import { PEOPLE, person } from '../art/people.js';
import { listen } from '../../ui/listen.js';
import { hush, say } from '../../ui/speech.js';

const AGAIN = ['네? 다시 한번 말해 주세요.', 'Dạ? Bạn nói lại được không?'];

/**
 * Chạy cảnh `sc` trong phần tử `box`. `opts`:
 *   mode: cách đáp ban đầu, onMood(mood): đổi nét mặt người đang nói trong khung cảnh, onTime(phút): cộng giờ trong game,
 *   onReply(câu, sai): câu người chơi vừa nói, onAct(act, el, done): vẽ hành động (vd. trả tiền) vào `el`, gọi done() khi xong,
 *   onClose(): người chơi bấm ✕ vì chưa muốn nói chuyện (không tính là đã chơi cảnh); nút tự ẩn khi đã làm xong một hành động,
 *   onEnd({ first, total, rude, missed, easy, mode }): hết cảnh.
 * Trả về hàm dừng (dọn timer, micro) để gọi khi rời màn hình.
 */
export function talk(box, sc, { mode: m0, onMood = () => {}, onTime = () => {}, onReply = () => {}, onAct, onClose, onEnd }) {
  let mode = m0, easy = false;
  const res = { first: 0, total: sc.steps.filter(s => s.replies?.length).length, rude: 0, missed: [], picks: [] };
  let i = -1, tries = 0, busy = false, stopMic = null, showVi = false, dead = false, mood = 'bt', who = sc.npc, note = '';
  // Lựa chọn đã loại (chọn sai) và thứ tự lựa chọn của từng lượt.
  const gone = new Set(), orders = new Map();
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); if (!dead) fn(); }, ms); timers.add(t); };

  box.innerHTML = `<div class="tk-head"><span class="tk-pic" aria-hidden="true"></span><b class="tk-name"></b><span class="sw-chip" id="tkMode"></span><button class="sw-x" type="button" id="tkClose" aria-label="Đóng, để sau">✕</button></div>
    <p class="tk-note" hidden></p><div class="tk-line" aria-live="polite"></div><div class="tk-tip"></div><div class="tk-in"></div>`;
  const $ = s => box.querySelector(s);
  const line = $('.tk-line'), tipBox = $('.tk-tip'), inp = $('.tk-in');

  $('#tkClose').onclick = () => { if (!dead) onClose?.(); };
  const drawPic = () => {
    $('.tk-pic').innerHTML = `<svg viewBox="14 12 72 84">${person(who, mood)}</svg>`;
    $('.tk-name').textContent = PEOPLE[who]?.name || '';
  };
  const setMood = m => { if (m !== mood) { mood = m; drawPic(); onMood(m); } };
  const drawMode = () => {
    $('#tkMode').innerHTML = `${esc(MODE_NAMES[mode])}${mode !== 'chon' ? ' <button class="sw-easy" type="button" id="tkEasy">Dễ hơn</button>' : ''}`;
    const b = $('#tkEasy');
    // Đang chờ bấm Tiếp (vừa đáp xong) thì chỉ đổi cách đáp cho các lượt sau, không vẽ lại ô trả lời.
    if (b) b.onclick = () => { easy = true; mode = 'chon'; drawMode(); if (!busy && stepNow()?.replies?.length) drawAsk(); };
  };
  /** Câu người kia đang nói (bấm để nghe lại, mở Nghĩa để xem nghĩa). */
  const showLine = (w, ko, vi, open = false) => {
    if (w !== who) { who = w; drawPic(); }
    line.innerHTML = `<button class="sw-ko" type="button" data-say="${esc(ko)}">${esc(ko)} <span aria-hidden="true">🔊</span></button><details${open ? ' open' : ''}><summary>Nghĩa</summary>${esc(vi)}</details>`;
  };
  const tip = (html, cls) => { tipBox.innerHTML = `<p class="sw-tip ${cls}">${html}</p>`; };
  const again = w => { showLine(w, AGAIN[0], AGAIN[1], true); say(AGAIN[0]); };
  box.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say); });

  const stepNow = () => sc.steps[i];
  const nextBtn = () => {
    busy = true;
    inp.innerHTML = '<button class="btn pri" type="button" id="tkNext">Tiếp ›</button>';
    $('#tkNext').onclick = next;
  };
  const act = st => {
    busy = true;
    const el = document.createElement('div');
    el.className = 'sw-act';
    inp.append(el);
    onAct(st.act, el, () => { if (!dead) next(); });
  };

  const next = () => {
    if (dead) return;
    i++; tries = 0; busy = false;
    inp.innerHTML = '';
    tipBox.innerHTML = '';
    const st = stepNow();
    if (!st) { dead = true; return onEnd({ ...res, easy, mode }); }
    if (st.type === 'note') { note = [note, st.text].filter(Boolean).join(' '); return next(); }
    const n = $('.tk-note');
    n.hidden = !note;
    n.textContent = note;
    note = '';
    // Hành động ngay sau lời dẫn: câu cũ của nhân vật không còn liên quan, chỉ giữ lời dẫn.
    if (st.type === 'act') { if (sc.steps[i - 1]?.type === 'note') $('.tk-line').innerHTML = ''; return act(st); }
    setMood('bt');
    showLine(st.who, st.ko, st.vi);
    say(st.ko);
    if (st.picks?.length) return drawPicks(st);
    if (!st.replies.length) {
      // Lời nói không cần đáp: hành động ngay sau đó (vd. trả tiền) thì mở luôn, giữ câu (giá tiền) trên màn hình.
      if (sc.steps[i + 1]?.type === 'act') { i++; act(sc.steps[i]); } else nextBtn();
      return;
    }
    drawAsk();
  };

  /** Rẽ nhánh: câu nào cũng được nên luôn hiện nghĩa và không chấm. */
  const drawPicks = st => {
    inp.innerHTML = `<p class="sw-want">💭 Câu nào cũng được. Hãy chọn điều bạn thật sự nghĩ:</p>
      <div class="sw-opts">${st.picks.map((p, k) => `<button class="choice" type="button" data-k="${k}"><span class="gm-ko">${esc(p.ko)}</span><small>${esc(p.vi)}</small></button>`).join('')}</div>`;
    inp.querySelectorAll('[data-k]').forEach(b => (b.onclick = () => {
      if (busy) return;
      const p = st.picks[+b.dataset.k];
      res.picks.push(p.code);
      onReply(p.ko, false);
      setMood('vui');
      goOn();
    }));
  };

  const drawAsk = () => {
    const st = stepNow(), best = bestReply(st);
    const want = mode === 'chon' ? '' : `<p class="sw-want">Bạn muốn nói: <b>${esc(best.vi)}</b></p>`;
    if (mode === 'chon') {
      if (!orders.has(i)) orders.set(i, st.replies.map((r, k) => k).sort(() => Math.random() - 0.5));
      inp.innerHTML = `<div class="sw-opts">${orders.get(i).map(k => `<button class="choice" type="button" data-k="${k}"${gone.has(st.replies[k]) ? ' disabled' : ''}><span class="gm-ko">${esc(st.replies[k].ko)}</span><small${showVi ? '' : ' hidden'}>${esc(st.replies[k].vi)}</small></button>`).join('')}</div>
        <label class="sw-vi"><input type="checkbox" id="tkVi"${showVi ? ' checked' : ''}> Hiện nghĩa các câu</label>`;
      $('#tkVi').onchange = e => { showVi = e.target.checked; inp.querySelectorAll('.sw-opts small').forEach(x => (x.hidden = !showVi)); };
      inp.querySelectorAll('[data-k]').forEach(b => (b.onclick = () => answerChoice(st.replies[+b.dataset.k])));
    } else if (mode === 'ghep') {
      const { pool } = tileSet(st);
      const picked = [];
      inp.innerHTML = `${want}<div class="sw-line" id="tkLine" aria-label="Câu đang ghép"></div><div class="sw-tiles" id="tkTiles"></div>
        <div class="acts"><button class="btn" type="button" id="tkClear">Xoá</button><button class="btn pri" type="button" id="tkSend" disabled>Nói ›</button></div>`;
      const draw = () => {
        $('#tkLine').innerHTML = picked.map((k, j) => `<button class="sw-tile on" type="button" data-j="${j}">${esc(pool[k])}</button>`).join('') || '<span class="hint">Chạm các mảnh bên dưới theo thứ tự</span>';
        $('#tkTiles').innerHTML = pool.map((t, k) => `<button class="sw-tile" type="button" data-k="${k}"${picked.includes(k) ? ' disabled' : ''}>${esc(t)}</button>`).join('');
        $('#tkSend').disabled = !picked.length;
        inp.querySelectorAll('#tkTiles [data-k]').forEach(b => (b.onclick = () => { picked.push(+b.dataset.k); draw(); }));
        inp.querySelectorAll('#tkLine [data-j]').forEach(b => (b.onclick = () => { picked.splice(+b.dataset.j, 1); draw(); }));
      };
      draw();
      $('#tkClear').onclick = () => { picked.length = 0; draw(); };
      $('#tkSend').onclick = () => answerText(picked.map(k => pool[k]).join(' '), false, true);
    } else if (mode === 'go') {
      inp.innerHTML = `${want}<form class="sw-type" id="tkForm"><input id="tkText" lang="ko" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Gõ bằng chữ Hàn…" aria-label="Câu trả lời bằng tiếng Hàn"><button class="btn pri" type="submit">Nói ›</button></form>`;
      const input = $('#tkText');
      input.focus({ preventScroll: true });
      $('#tkForm').onsubmit = e => { e.preventDefault(); if (input.value.trim()) answerText(input.value.trim()); };
    } else {
      inp.innerHTML = `${want}<div class="acts"><button class="btn pri sw-mic" type="button" id="tkMic">🎤 Bấm để nói</button><button class="btn" type="button" id="tkType">⌨️ Gõ thay</button></div><p class="sw-heard" id="tkHeard" aria-live="polite"></p>`;
      $('#tkType').onclick = () => { mode = 'go'; drawMode(); drawAsk(); };
      $('#tkMic').onclick = () => {
        if (stopMic) { stopMic(); return; }
        const mic = $('#tkMic'), heard = $('#tkHeard');
        mic.textContent = '⏹️ Đang nghe… bấm để dừng';
        hush(); // micro không thu nhầm giọng máy đang đọc
        const h = listen(t => { heard.textContent = t; });
        stopMic = h.stop;
        h.done.then(alts => {
          stopMic = null;
          if (dead || stepNow() !== st) return;
          mic.textContent = '🎤 Bấm để nói';
          if (!alts.length) { heard.textContent = 'Chưa nghe rõ, bấm nói lại nhé.'; return; }
          // Chọn cách nghe khớp nhất trong các phương án máy đưa ra.
          const ranked = alts.map(a => ({ a, r: judge(st, a, true) })).sort((x, y) => y.r.score - x.r.score);
          answerText(ranked[0].a, true);
        }, err => {
          stopMic = null;
          if (dead) return;
          mic.textContent = '🎤 Bấm để nói';
          heard.textContent = `${err.message} Bạn cũng có thể bấm "Gõ thay".`;
        });
      };
    }
  };

  const goOn = (delay = 1100) => { busy = true; inp.innerHTML = ''; onTime(1); later(next, delay); };
  const missed = st => { if (!res.missed.includes(bestReply(st))) res.missed.push(bestReply(st)); };

  /** Chọn câu (bậc 1). */
  const answerChoice = r => {
    if (busy) return;
    const st = stepNow();
    onReply(r.ko, r.kind === '-');
    if (r.kind === '+') {
      if (!tries) res.first++;
      setMood('vui');
      return goOn();
    }
    if (r.kind === '~') {
      res.rude++;
      missed(st);
      setMood('buc');
      tip(`💡 ${esc(r.note)}<br>Nên nói: <b class="gm-ko">${esc(bestReply(st).ko)}</b>`, 'warn');
      onTime(1);
      return nextBtn();
    }
    // Sai: người kia không hiểu, hỏi lại; bỏ lựa chọn đó để chọn lại. Nói lại tốn thêm thời gian.
    tries++;
    gone.add(r);
    setMood('ngac');
    onTime(1);
    tip(`✗ <span class="gm-ko">${esc(r.ko)}</span>: ${esc(r.note)}`, 'bad');
    again(st.who);
    missed(st);
    drawAsk();
  };

  /** Ghép, gõ, nói (bậc 2–4): chấm theo câu '+' và các cách nói được chấp nhận. */
  const answerText = (text, spoken = false, tiled = false) => {
    if (busy) return;
    const st = stepNow(), best = bestReply(st);
    const r = judge(st, text, spoken);
    // Ghép câu phải đúng hẳn thứ tự; gõ/nói cho phép lệch nhỏ.
    const ok = tiled ? r.verdict === 'dung' : r.verdict !== 'sai';
    if (ok) {
      onReply(text, false);
      if (!tries) res.first++;
      if (r.verdict === 'gan') tip(`✓ Hiểu được! Câu chuẩn: <b class="gm-ko">${esc(r.target)}</b>`, 'ok');
      setMood('vui');
      return goOn(r.verdict === 'gan' ? 2200 : 1100);
    }
    const other = matchReply(st, text);
    if (other?.kind === '~') return answerChoice({ ...other, ko: text });
    onReply(text, true);
    tries++;
    onTime(1);
    missed(st);
    setMood('ngac');
    if (tries >= 2) {
      tip(`${other ? `✗ ${esc(other.note)}<br>` : ''}Câu nên nói: <b class="gm-ko">${esc(best.ko)}</b> = ${esc(best.vi)}`, 'warn');
      say(best.ko);
      return nextBtn();
    }
    tip(`✗ <span class="gm-ko">${esc(text)}</span>${other ? `: ${esc(other.note)}` : ''}`, 'bad');
    again(st.who);
    if (mode === 'ghep') drawAsk();
    else if (mode === 'go') $('#tkText')?.select();
  };

  drawPic();
  drawMode();
  next();
  return () => { dead = true; for (const t of timers) clearTimeout(t); timers.clear(); stopMic?.(); };
}
