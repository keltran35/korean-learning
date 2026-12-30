// Màn chơi mini-game (#game-<mã>, mã trong GAMES của src/lib/games/games.js).
import { esc } from '../../lib/util.js';
import { gameById, LIVES, matchTiles, sentenceQuestions, dictationItems, speakItems, sameOrder } from '../../lib/games/games.js';
import { rankOf, comboPoints, matchScore, sentencePoints } from '../../lib/games/score.js';
import { FORMS } from '../../lib/korean/conjugate.js';
import { compare, dictationPoints } from '../../lib/games/dictation.js';
import { SPEAK_PASS, speakPoints } from '../../lib/korean/speech-check.js';
import { TOPICS, topicById, topicLock, quickQuestions, OLD_GAMES } from '../../lib/games/quick.js';
import { daySlug } from '../../lib/course/levels.js';
import { state, today, learnedCards, reviewSoon, savePlay, logPlay, gameScope, gameLock } from '../../app/state.js';
import { enter, onLeave, view } from '../../ui/shell.js';
import { say } from '../../ui/speech.js';
import { speaking } from '../../ui/speaking.js';
import { showPractice } from './practice.js';

const canSpeak = () => typeof speechSynthesis !== 'undefined';

/** `slug`: mã game, hoặc 'on-nhanh-<chủ đề>' (vd. on-nhanh-gio) để vào thẳng một chủ đề Ôn nhanh. */
export function showGame(slug) {
  if (OLD_GAMES[slug]) slug = `on-nhanh-${OLD_GAMES[slug]}`;
  const topic = slug.startsWith('on-nhanh-') ? slug.slice('on-nhanh-'.length) : '';
  const id = topic ? 'on-nhanh' : slug, g = gameById(id);
  if (!g || (topic && !topicById(topic))) return showPractice();
  enter('practice');
  const pool = learnedCards(), scope = gameScope(), why = gameLock(id, pool, scope);

  view().innerHTML = `<section class="band"><div class="wrap narrow">
    <a class="back" href="${topic ? '#game-on-nhanh' : '#practice'}">‹ ${topic ? 'Chủ đề' : 'Luyện tập'}</a>
    <h1>${g.icon} ${esc(g.name)}${topic ? ` · ${esc(topicById(topic).name)}` : ''}</h1>
    <div id="gm"></div>
  </div></section>`;
  const box = view().querySelector('#gm');

  if (why) {
    box.innerHTML = `<p>${esc(why)}</p><div class="acts"><a class="btn pri" href="#day-${daySlug(today())}">Vào bài hôm nay</a><a class="btn" href="#practice">Game khác</a></div>`;
    return;
  }
  if (id === 'on-nhanh' && !topic) return topicPicker(box, pool, scope);
  const topicWhy = topic && topicLock(topic, pool, scope);
  if (topicWhy) {
    box.innerHTML = `<p>${esc(topicWhy)}</p><div class="acts"><a class="btn pri" href="#game-on-nhanh">Chọn chủ đề khác</a></div>`;
    return;
  }

  // Hẹn giờ của lượt chơi; rời màn hình thì huỷ hết và ghi thời gian đã chơi.
  const timers = new Set();
  let t0 = Date.now(), over = false;
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
  const every = (fn, ms) => { const t = setInterval(fn, ms); timers.add(t); return t; };
  const stopAll = () => { for (const t of timers) { clearTimeout(t); clearInterval(t); } timers.clear(); };
  onLeave(() => { stopAll(); if (!over) logPlay((Date.now() - t0) / 1000); });

  // `extra`: HTML (đã escape) hiện thêm dưới điểm, vd. doanh thu của quán.
  const end = (score, missed = [], extra = '') => {
    over = true; stopAll();
    logPlay((Date.now() - t0) / 1000);
    reviewSoon(missed.map(m => m.ko));
    const r = savePlay(id, score);
    box.innerHTML = `<div class="gm-res">
      <p class="rv-big">${score} điểm</p>
      ${extra}
      <p>${r.best ? '🏆 Kỷ lục mới!' : `Kỷ lục: ${state.game.best[id] || score} điểm`}${r.daily ? ' · ✓ Xong thử thách hôm nay' : ''}</p>
      <p class="hint">Điểm tích lũy: ${state.game.xp} · còn lại để đổi: ${state.game.coins}</p>
      ${r.rankUp ? `<p class="gm-up">🎉 Lên hạng: ${r.rankUp.icon} <b>${esc(r.rankUp.name)}</b></p>` : ''}
      ${missed.length ? `<h2>Cần ôn lại</h2><ul class="gm-miss">${missed.map(m =>
        `<li><button class="ko" type="button">${esc(m.ko)}</button> <span>${esc(m.vi)}</span></li>`).join('')}</ul>
        <p class="hint">Các từ này đã có trong Flashcard sẽ được hẹn ôn lại hôm nay.</p>` : ''}
      <div class="acts gap-top"><button class="btn pri" type="button" id="gmAgain">Chơi lại</button>${topic ? '<a class="btn" href="#game-on-nhanh">Chủ đề khác</a>' : ''}<a class="btn" href="#practice">Game khác</a></div>
    </div>`;
    box.querySelector('#gmAgain').onclick = () => showGame(slug);
  };

  const ctx = { box, later, every, end };
  if (id === 'on-nhanh') return runQuick(ctx, pool, scope, topic);
  ({ 'lat-the': runMatch, 'xep-cau': runSentence, 'nghe-chep': runDictation, 'doc-to': runSpeaking })[id](ctx, pool, scope);
}

// ---- Ôn nhanh: chọn chủ đề

function topicPicker(box, pool, scope) {
  box.innerHTML = `<p class="lead">10 câu chọn 1 trong 4, sai 3 lần là hết lượt. Đúng liên tiếp thì điểm tăng dần.</p>
    <div class="gm-list">${TOPICS.map(t => {
      const why = topicLock(t.id, pool, scope);
      const body = `<span class="gm-ic">${t.icon}</span><span><b>${esc(t.name)}</b><small>${esc(t.desc)}</small>${why ? `<em>${esc(why)}</em>` : ''}</span>`;
      return why ? `<div class="gm-card off" aria-disabled="true">${body}</div>` : `<a class="gm-card" href="#game-on-nhanh-${t.id}">${body}</a>`;
    }).join('')}</div>`;
}

// ---- Ôn nhanh: lời hỏi và cách trình bày theo loại câu (kind trong src/lib/games/quick.js)

const KIND_TOPIC = { 'gia-nghe': 'gia', 'gia-doc': 'gia', 'gio-doc': 'gio', 'gio-nghe': 'gio', tuoi: 'gio', dem: 'gio', 'tinh-tien': 'goi-mon' };

/** Thêm audio/show/ask cho một câu; máy không có giọng đọc thì câu nghe hiện thành chữ. */
function present(q, speak) {
  const listen = (ask, askRead) => (speak ? { ...q, audio: q.ko, ask } : { ...q, show: q.ko, ask: askRead });
  switch (q.kind) {
    case 'tu': return listen('Nghe rồi chọn nghĩa đúng:', 'Đọc rồi chọn nghĩa đúng:');
    case 'gia-nghe': return listen('Người bán nói giá. Bạn trả bao nhiêu?', 'Giá này là bao nhiêu?');
    case 'gia-doc': return { ...q, show: q.vi, koOptions: true, ask: 'Đọc giá này thế nào?' };
    case 'dong-tu': return { ...q, ask: `Chia từ này (${q.verb.vi}) ở dạng ${FORMS[q.form]}:` };
    case 'tro-tu': return { ...q, ask: `Chọn trợ từ cho chỗ trống (${q.vi})` };
    case 'gio-doc': return { ...q, ask: 'Đọc giờ này thế nào?' };
    case 'gio-nghe': return listen('Nghe rồi chọn giờ đúng:', 'Đây là mấy giờ?');
    case 'tuoi': return { ...q, ask: 'Đọc tuổi này thế nào?' };
    case 'dem': return { ...q, ask: 'Đếm thế nào cho đúng?' };
    case 'goi-mon': return listen('Khách gọi món. Khách gọi gì?', 'Khách gọi món. Khách gọi gì?');
    case 'tinh-tien': return { ...q, ask: 'Khách hỏi 얼마예요? Cộng hoá đơn rồi chọn cách báo giá:' };
    default: return { ...q, ask: '' };
  }
}

function runQuick(ctx, pool, scope, topic) {
  const speak = canSpeak();
  const qs = quickQuestions(topic, { pool, scope, rank: rankOf(state.game.xp).i, n: 10 }).map(q => {
    const p = present(q, speak);
    // Trộn: ghi biểu tượng chủ đề trước lời hỏi để người chơi biết đang ở chủ đề nào.
    return topic === 'tron' ? { ...p, ask: `${topicById(KIND_TOPIC[q.kind] || q.kind)?.icon || ''} ${p.ask}`.trim() } : p;
  });
  choiceGame(ctx, qs);
}

// ---- Trắc nghiệm có mạng và combo

/**
 * `qs`: [{ ko, vi, options, answer, ask, audio?, show?, bill?, koOptions?, miss?, note? }]
 * - ask: lời hỏi; audio: câu app đọc khi hiện câu hỏi; show: chữ hiện to (khi không nghe);
 *   bill: các dòng hoá đơn { icon, ko, vi, qty, price }; koOptions: lựa chọn là chữ Hàn;
 *   miss: mục (hoặc mảng mục) ghi vào "Cần ôn lại" khi sai (mặc định { ko, vi }); note: dòng giải thích sau khi trả lời.
 */
function choiceGame({ box, later, end }, qs) {
  let i = 0, lives = LIVES, streak = 0, score = 0, lock = false;
  const missed = [];

  const render = () => {
    const q = qs[i];
    lock = false;
    box.innerHTML = `<div class="quiz">
      <div class="gm-top"><span>Câu ${i + 1}/${qs.length}</span><span aria-label="Còn ${lives} mạng">${'❤️'.repeat(lives)}${'🤍'.repeat(LIVES - lives)}</span><span>${score} điểm${streak > 1 ? ` · x${Math.min(5, streak)}` : ''}</span></div>
      <p class="quiz-q">${esc(q.ask)}</p>
      ${q.show ? `<p class="gm-show">${esc(q.show)}</p>` : ''}
      ${q.bill ? `<ul class="qa-bill">${q.bill.map(b => `<li>${b.icon} ${esc(b.vi)} <span class="gm-ko">${esc(b.ko)}</span> ×${b.qty}<span>${esc(b.price)}</span></li>`).join('')}</ul>` : ''}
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
    if (ok) { streak++; score += comboPoints(streak); } else { btns[k].classList.add('bad'); streak = 0; lives--; missed.push(...[].concat(q.miss || { ko: q.ko, vi: q.vi })); }
    box.querySelector('#gmFb').innerHTML = `${ok ? '✓ Đúng' : '✗ Chưa đúng'}: <b class="gm-ko">${esc(q.ko)}</b> = ${esc(q.vi)}${q.note ? `<br><small>${esc(q.note)}</small>` : ''}`;
    if (!q.audio || !ok) say(q.ko);
    later(() => (++i < qs.length && lives > 0 ? render() : end(score, missed)), ok ? 1100 : 2200);
  };
  render();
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
  // Máy không đọc được tiếng Hàn thì game đã bị khoá ở gameLock (state.js).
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

// ---- Đọc to

function runSpeaking({ box, end }, pool) {
  let score = 0;
  const missed = [], qs = speakItems(pool, 8);
  box.innerHTML = '<div></div><p class="hint">Giọng nói do dịch vụ của Google hoặc Apple chuyển thành chữ nên thường cần mạng; app không lưu giọng của bạn. Máy cũng có lúc nghe nhầm, hãy coi đây là gợi ý.</p>';
  onLeave(speaking(box.firstElementChild, qs, {
    top: i => `<span>Câu ${i + 1}/${qs.length}</span><span>${score} điểm</span>`,
    onNext: (q, best) => {
      if (best) score += speakPoints(best, best.at);
      if (!best || best.score < SPEAK_PASS) missed.push({ ko: q.ko, vi: q.vi });
    },
    onEnd: () => end(score, missed),
  }));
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
