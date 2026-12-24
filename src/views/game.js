// Màn chơi mini-game (#game-nghe, #game-lat-the, #game-xep-cau, #game-di-cho, #game-chia-dong-tu, #game-nghe-chep).
import { esc } from '../lib/util.js';
import {
  gameById, LIVES, choiceQuestions, matchTiles, sentenceQuestions, priceQuestions, verbQuestions, dictationItems,
  comboPoints, matchScore, sentencePoints, sameOrder, lockReason,
} from '../lib/games.js';
import { FORMS } from '../lib/conjugate.js';
import { compare, dictationPoints } from '../lib/dictation.js';
import { daySlug } from '../lib/levels.js';
import { state, today, learnedCards, reviewSoon, savePlay, logPlay, conjScope } from '../state.js';
import { enter, onLeave, view } from '../ui/shell.js';
import { say } from '../ui/speech.js';
import { showPractice } from './practice.js';

const canSpeak = () => typeof speechSynthesis !== 'undefined';

export function showGame(id) {
  const g = gameById(id);
  if (!g) return showPractice();
  enter('practice');
  const pool = learnedCards(), scope = conjScope(), why = lockReason(id, pool, scope);

  view().innerHTML = `<section class="band"><div class="wrap narrow">
    <a class="back" href="#practice">‹ Luyện tập</a>
    <h1>${g.icon} ${esc(g.name)}</h1>
    <div id="gm"></div>
  </div></section>`;
  const box = view().querySelector('#gm');

  if (why) {
    box.innerHTML = `<p>${esc(why)}</p><p><a class="btn pri" href="#day-${daySlug(today())}">Vào bài hôm nay</a></p>`;
    return;
  }

  // Hẹn giờ của lượt chơi; rời màn hình thì huỷ hết và ghi thời gian đã chơi.
  const timers = new Set();
  let t0 = Date.now(), over = false;
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.add(t); return t; };
  const stopAll = () => { for (const t of timers) { clearTimeout(t); clearInterval(t); } timers.clear(); };
  onLeave(() => { stopAll(); if (!over) logPlay((Date.now() - t0) / 1000); });

  const end = (score, missed = []) => {
    over = true; stopAll();
    logPlay((Date.now() - t0) / 1000);
    reviewSoon(missed.map(m => m.ko));
    const r = savePlay(id, score);
    box.innerHTML = `<div class="gm-res">
      <p class="rv-big">${score} điểm</p>
      <p>${r.best ? '🏆 Kỷ lục mới!' : `Kỷ lục: ${state.game.best[id] || score} điểm`}${r.daily ? ' · ✓ Xong thử thách hôm nay' : ''}</p>
      <p class="hint">Điểm tích lũy: ${state.game.xp} · còn lại để đổi: ${state.game.coins}</p>
      ${r.rankUp ? `<p class="gm-up">🎉 Lên hạng: ${r.rankUp.icon} <b>${esc(r.rankUp.name)}</b></p>` : ''}
      ${missed.length ? `<h2>Cần ôn lại</h2><ul class="gm-miss">${missed.map(m =>
        `<li><button class="ko" type="button">${esc(m.ko)}</button> <span>${esc(m.vi)}</span></li>`).join('')}</ul>
        <p class="hint">Các từ này đã có trong Flashcard sẽ được hẹn ôn lại hôm nay.</p>` : ''}
      <div class="acts gap-top"><button class="btn pri" type="button" id="gmAgain">Chơi lại</button><a class="btn" href="#practice">Game khác</a></div>
    </div>`;
    box.querySelector('#gmAgain').onclick = () => showGame(id);
  };

  const ctx = { box, later, every, end };
  ({ nghe: runListen, 'lat-the': runMatch, 'xep-cau': runSentence, 'di-cho': runPrice, 'chia-dong-tu': runVerbs, 'nghe-chep': runDictation })[id](ctx, pool, scope);
}

// ---- Trắc nghiệm có mạng và combo (dùng cho "Nghe chọn đúng", "Đi chợ" và "Chia động từ")

/**
 * `qs`: [{ ko, vi, options, answer, audio?, show?, koOptions? }]
 * - audio: câu app đọc khi hiện câu hỏi; show: chữ hiện to (khi không nghe); koOptions: lựa chọn là chữ Hàn;
 *   miss: mục ghi vào "Cần ôn lại" khi sai (mặc định { ko, vi }).
 */
function choiceGame({ box, later, end }, qs, ask) {
  let i = 0, lives = LIVES, streak = 0, score = 0, lock = false;
  const missed = [];

  const render = () => {
    const q = qs[i];
    lock = false;
    box.innerHTML = `<div class="quiz">
      <div class="gm-top"><span>Câu ${i + 1}/${qs.length}</span><span aria-label="Còn ${lives} mạng">${'❤️'.repeat(lives)}${'🤍'.repeat(LIVES - lives)}</span><span>${score} điểm${streak > 1 ? ` · x${Math.min(5, streak)}` : ''}</span></div>
      <p class="quiz-q">${esc(ask(q))}</p>
      ${q.show ? `<p class="gm-show">${esc(q.show)}</p>` : ''}
      ${q.audio ? '<p><button class="btn gm-say" type="button" id="gmSay">🔊 Nghe lại</button></p>' : ''}
      <div class="quiz-opts">${q.options.map((o, k) => `<button class="choice" type="button" data-k="${k}"><b>${k + 1}</b><span${q.koOptions ? ' class="gm-ko"' : ''}>${esc(o)}</span></button>`).join('')}</div>
      <p class="gm-fb" id="gmFb" aria-live="polite"></p></div>`;
    if (q.audio) { const play = () => say(q.audio); box.querySelector('#gmSay').onclick = play; play(); }
    box.querySelectorAll('[data-k]').forEach(b => (b.onclick = () => pick(+b.dataset.k)));
  };

  const pick = k => {
    if (lock) return;
    lock = true;
    const q = qs[i], ok = k === q.answer;
    const btns = box.querySelectorAll('[data-k]');
    btns.forEach(b => (b.disabled = true));
    btns[q.answer].classList.add('ok');
    if (ok) { streak++; score += comboPoints(streak); } else { btns[k].classList.add('bad'); streak = 0; lives--; missed.push(q.miss || { ko: q.ko, vi: q.vi }); }
    box.querySelector('#gmFb').innerHTML = `${ok ? '✓ Đúng' : '✗ Chưa đúng'}: <b class="gm-ko">${esc(q.ko)}</b> = ${esc(q.vi)}`;
    if (!q.audio || !ok) say(q.ko);
    later(() => (++i < qs.length && lives > 0 ? render() : end(score, missed)), ok ? 1100 : 2200);
  };
  render();
}

function runListen(ctx, pool) {
  const speak = canSpeak();
  const qs = choiceQuestions(pool, 10).map(q => ({ ...q, audio: speak ? q.ko : '', show: speak ? '' : q.ko }));
  choiceGame(ctx, qs, () => (speak ? 'Nghe rồi chọn nghĩa đúng:' : 'Máy chưa có giọng đọc. Đọc rồi chọn nghĩa đúng:'));
}

function runPrice(ctx) {
  const speak = canSpeak();
  const qs = priceQuestions(10).map(q => {
    const listen = q.mode === 'nghe' && speak;
    if (q.mode === 'nghe' && !speak) return { ...q, show: q.ko, koOptions: false };
    return listen ? { ...q, audio: q.ko } : { ...q, show: q.vi, koOptions: true };
  });
  choiceGame(ctx, qs, q => (q.audio ? 'Người bán nói giá. Bạn trả bao nhiêu?' : q.koOptions ? 'Đọc giá này thế nào?' : 'Giá này là bao nhiêu?'));
}

function runVerbs(ctx, pool, scope) {
  choiceGame(ctx, verbQuestions(scope, 10), q => `Chia từ này (${q.verb.vi}) ở dạng ${FORMS[q.form]}:`);
}

// ---- Nghe chép

/** Tô từng âm tiết của `text`: `marks` là kết quả so khớp theo thứ tự âm tiết ({ ok }); ký tự khác giữ nguyên. */
function marked(text, marks, bad) {
  let k = 0;
  return [...text].map(ch => {
    if (!/[가-힣ㄱ-ㅣ0-9]/.test(ch)) return esc(ch);
    const m = marks[k++];
    return `<span class="${m?.ok ? 'nc-ok' : bad}">${esc(ch)}</span>`;
  }).join('');
}

function runDictation({ box, end }, pool) {
  if (!canSpeak()) {
    box.innerHTML = '<p>Máy này chưa đọc được tiếng Hàn nên chưa chơi được Nghe chép. Hãy thử game khác hoặc mở app bằng Chrome, Safari.</p><p><a class="btn" href="#practice">Game khác</a></p>';
    return;
  }
  const qs = dictationItems(pool, 8);
  let i = 0, score = 0;
  const missed = [];

  const render = () => {
    const q = qs[i];
    let checked = false;
    box.innerHTML = `<div class="gm-top"><span>Câu ${i + 1}/${qs.length}</span><span id="ncScore">${score} điểm</span></div>
      <p class="quiz-q">Nghe rồi gõ lại bằng chữ Hàn:</p>
      <div class="acts"><button class="btn" type="button" id="ncPlay">🔊 Nghe lại</button><button class="btn" type="button" id="ncSlow">🐢 Nghe chậm</button></div>
      <input class="nc-in" id="ncIn" type="text" lang="ko" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" aria-label="Gõ điều bạn nghe được">
      <p class="hint">Cần bàn phím tiếng Hàn (xem Hướng dẫn › Gõ chữ Hàn). Không cần gõ dấu câu.</p>
      <div id="ncRes" aria-live="polite"></div>
      <div class="acts"><button class="btn" type="button" id="ncSkip">Chịu, xem đáp án</button><button class="btn pri" type="button" id="ncCheck">Kiểm tra</button></div>`;
    const input = box.querySelector('#ncIn'), check = box.querySelector('#ncCheck'), skip = box.querySelector('#ncSkip');
    box.querySelector('#ncPlay').onclick = () => { say(q.ko, false); input.focus(); };
    box.querySelector('#ncSlow').onclick = () => { say(q.ko, true); input.focus(); };
    const grade = typed => {
      checked = true;
      const r = compare(q.ko, typed), pts = dictationPoints(r), hit = r.ans.filter(x => x.ok).length;
      score += pts;
      if (!r.exact) missed.push({ ko: q.ko, vi: q.vi });
      input.disabled = true; skip.hidden = true;
      box.querySelector('#ncScore').textContent = `${score} điểm`;
      const head = r.exact ? `✓ Chính xác${r.spacing ? ' (xem lại chỗ cách chữ)' : ''}` : typed.trim() ? `Đúng ${hit}/${r.ans.length} âm tiết` : 'Đáp án';
      box.querySelector('#ncRes').innerHTML = `<p class="gm-fb">${head} · +${pts} điểm</p>
        <p class="nc-line" lang="ko">${marked(q.ko, r.ans, 'nc-miss')}</p>
        ${typed.trim() && !r.exact ? `<p class="hint">Bạn gõ:</p><p class="nc-line" lang="ko">${marked(typed, r.typed, 'nc-bad')}</p>` : ''}
        <p>${esc(q.vi)}</p>`;
      check.textContent = i + 1 < qs.length ? 'Câu tiếp' : 'Xem kết quả';
      check.focus();
    };
    check.onclick = () => {
      if (checked) return (++i < qs.length ? render() : end(score, missed));
      if (!input.value.trim()) return input.focus();
      grade(input.value);
    };
    skip.onclick = () => { if (!checked) grade(''); };
    input.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); check.click(); } };
    say(q.ko, false);
    input.focus();
  };
  render();
}

// ---- Lật thẻ ghép đôi

function runMatch({ box, later, every, end }, pool) {
  const { tiles, cards } = matchTiles(pool, 6);
  const pairs = cards.length, t0 = Date.now();
  let open = [], done = 0, misses = 0, lock = false;
  const secs = () => Math.round((Date.now() - t0) / 1000);

  box.innerHTML = `<div class="gm-top"><span id="mtTime">0 giây</span><span id="mtLeft">Còn ${pairs} cặp</span><span id="mtMiss">Lật sai: 0</span></div>
    <p class="hint">Lật 2 thẻ: một chữ Hàn và nghĩa của nó. Đúng cặp thì thẻ ở lại.</p>
    <div class="mt-grid">${tiles.map((t, k) => `<button class="mt" type="button" data-k="${k}" aria-label="Thẻ ${k + 1}"><span>${esc(t.text)}</span></button>`).join('')}</div>`;
  const btn = k => box.querySelector(`.mt[data-k="${k}"]`);
  every(() => { const el = box.querySelector('#mtTime'); if (el) el.textContent = `${secs()} giây`; }, 1000);

  box.querySelectorAll('.mt').forEach(b => (b.onclick = () => {
    const k = +b.dataset.k, t = tiles[k];
    if (lock || b.classList.contains('up') || b.classList.contains('done')) return;
    b.classList.add('up');
    b.setAttribute('aria-label', t.text);
    if (t.side === 'ko') say(t.text);
    open.push(k);
    if (open.length < 2) return;
    const [a, c] = open.map(x => tiles[x]);
    if (a.pair === c.pair && a.side !== c.side) {
      open.forEach(x => btn(x).classList.add('done'));
      open = [];
      box.querySelector('#mtLeft').textContent = `Còn ${pairs - ++done} cặp`;
      if (done === pairs) later(() => end(matchScore(secs(), misses, pairs)), 500);
    } else {
      lock = true; misses++;
      box.querySelector('#mtMiss').textContent = `Lật sai: ${misses}`;
      later(() => { open.forEach(x => { btn(x).classList.remove('up'); btn(x).setAttribute('aria-label', `Thẻ ${x + 1}`); }); open = []; lock = false; }, 900);
    }
  }));
}

// ---- Xếp câu

function runSentence({ box, end }, pool) {
  const qs = sentenceQuestions(pool, 5);
  let i = 0, score = 0;
  const missed = [];

  const render = () => {
    const q = qs[i];
    let picked = [], hinted = false, checked = false;
    box.innerHTML = `<div class="gm-top"><span>Câu ${i + 1}/${qs.length}</span><span id="xcScore">${score} điểm</span></div>
      <p class="quiz-q">${esc(q.vi)}</p>
      <div class="xc-ans" id="xcAns" aria-label="Câu của bạn"></div>
      <div class="xc-bank" id="xcBank">${q.tiles.map((t, k) => `<button class="xc" type="button" data-k="${k}">${esc(t)}</button>`).join('')}</div>
      <p class="gm-fb" id="gmFb" aria-live="polite"></p>
      <div class="acts"><button class="btn" type="button" id="xcHint">🔊 Gợi ý</button><button class="btn pri" type="button" id="xcCheck" disabled>Kiểm tra</button></div>`;
    const ans = box.querySelector('#xcAns'), bank = box.querySelector('#xcBank'), check = box.querySelector('#xcCheck');
    const sync = () => {
      ans.innerHTML = picked.map(k => `<button class="xc" type="button" data-k="${k}">${esc(q.tiles[k])}</button>`).join('');
      bank.querySelectorAll('.xc').forEach(b => (b.style.visibility = picked.includes(+b.dataset.k) ? 'hidden' : ''));
      check.disabled = picked.length !== q.tiles.length;
    };
    bank.onclick = e => { const b = e.target.closest('.xc'); if (b && !checked && !picked.includes(+b.dataset.k)) { picked.push(+b.dataset.k); sync(); } };
    ans.onclick = e => { const b = e.target.closest('.xc'); if (b && !checked) { picked = picked.filter(k => k !== +b.dataset.k); sync(); } };
    box.querySelector('#xcHint').onclick = () => { hinted = true; say(q.ko); };
    check.onclick = () => {
      if (checked) return (++i < qs.length ? render() : end(score, missed));
      checked = true;
      const ok = sameOrder(picked.map(k => q.tiles[k]), q.answer);
      if (ok) score += sentencePoints(hinted); else missed.push({ ko: q.ko, vi: q.vi });
      box.querySelector('#xcScore').textContent = `${score} điểm`;
      ans.classList.add(ok ? 'ok' : 'bad');
      box.querySelector('#gmFb').innerHTML = `${ok ? '✓ Đúng' : '✗ Câu đúng là'}: <b class="gm-ko">${esc(q.ko)}</b>`;
      say(q.ko);
      check.textContent = i + 1 < qs.length ? 'Câu tiếp' : 'Xem kết quả';
      box.querySelector('#xcHint').disabled = true;
    };
  };
  render();
}
