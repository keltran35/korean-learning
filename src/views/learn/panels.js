// Nội dung 5 phần của một buổi học. Mỗi hàm vẽ vào `box` và trả về hàm dọn dẹp.
import { esc } from '../../lib/util.js';
import { splitDay, pairsOf, phrasesOf, cardsOf, exerciseIds, answersOf } from '../../lib/course/course.js';
import { daySlug } from '../../lib/course/levels.js';
import { splitMcq, mcqKeys, mcqWords, MARKS } from '../../lib/course/mcq.js';
import { splitExercises, conjSegs, checkConj } from '../../lib/course/conj.js';
import { VERBS } from '../../lib/korean/conjugate.js';
import { SPEAK_PASS } from '../../lib/korean/speech-check.js';
import { inl } from '../../lib/markdown.js';
import { answersBlockMd } from '../../lib/course/answers.js';
import { state, reviewQueue, addToDeck, reviewWrong } from '../../app/state.js';
import { mdNode, toast } from '../../ui/dom.js';
import { say } from '../../ui/speech.js';
import { reviewer } from '../../ui/reviewer.js';
import { canListen, canDictate } from '../../ui/listen.js';
import { speaking } from '../../ui/speaking.js';
import { speakItems } from '../../lib/games/games.js';
import { dictatable } from '../../lib/games/dictation.js';

/** Câu hỏi dạng TOPIK bắt đầu có ích từ tuần 3 của Sơ cấp 1 (sau phần phát âm). */
const topikReady = d => d.level !== 'cap-0' && (d.level !== 'cap-1' || d.n >= 15);

const head = (title, hint) =>
  `<h2 class="ph-title">${title}</h2><p class="hint ph-hint">${hint}</p>`;

const koButtons = list => list.map(p => `<button class="ko" type="button">${esc(p.ko)}</button>`).join(' · ');

/** Thẻ hai mặt: hiện nghĩa tiếng Việt, chạm để xem chữ Hàn và nghe. */
function cardsHTML(list) {
  return `<div class="cards">${list.map(p => `<button type="button" class="card" data-ko="${esc(p.ko)}">
    <span>${esc(p.vi)}</span><b hidden>${esc(p.ko)}</b><small>Nói to rồi chạm để xem</small></button>`).join('')}</div>`;
}
function bindCards(root) {
  root.querySelectorAll('.card').forEach(c => (c.onclick = () => {
    const b = c.querySelector('b'), s = c.querySelector('small');
    if (b.hidden) { b.hidden = false; s.textContent = 'Chạm lần nữa để nghe lại'; }
    say(c.dataset.ko);
  }));
}

/**
 * Luyện phản xạ: có nghĩa → hiện tiếng Việt, 3 giây để nói, rồi đọc đáp án;
 * không có nghĩa → đọc câu, người học nói đuổi theo trong 3 giây.
 */
function drill(el, items) {
  const withMeaning = !!items[0]?.vi;
  el.innerHTML = `<div class="drill">
    <p class="dq">${withMeaning
      ? 'Thấy nghĩa tiếng Việt → nói to câu tiếng Hàn trước khi vạch đỏ chạy hết (3 giây). Sau đó nghe đáp án.'
      : 'Nghe câu tiếng Hàn → nói đuổi theo ngay trong 3 giây.'}</p>
    <p class="da"></p><div class="dbar"><i></i></div>
    <div class="acts center"><button class="btn pri" data-a="go" type="button">Bắt đầu luyện</button>
      <button class="btn" data-a="next" type="button">Câu tiếp</button></div>
    <p class="hint dcount">${items.length} câu</p></div>`;
  const q = el.querySelector('.dq'), a = el.querySelector('.da'), bar = el.querySelector('.dbar i'),
    count = el.querySelector('.dcount'), goBtn = el.querySelector('[data-a=go]');
  let i = -1, timer = 0, running = false;

  const runBar = ms => {
    bar.style.transition = 'none'; bar.style.width = '0';
    void bar.offsetWidth;
    bar.style.transition = `width ${ms}ms linear`; bar.style.width = '100%';
  };
  const show = () => {
    clearTimeout(timer);
    i = (i + 1) % items.length;
    const it = items[i];
    q.textContent = it.vi || it.ko; a.textContent = ''; count.textContent = `${i + 1}/${items.length}`;
    if (!it.vi) say(it.ko);
    runBar(3000);
    timer = setTimeout(() => {
      if (it.vi) { a.textContent = it.ko; say(it.ko); }
      if (running) timer = setTimeout(show, 2600);
    }, 3000);
  };
  goBtn.onclick = () => {
    running = !running;
    goBtn.textContent = running ? 'Dừng' : 'Bắt đầu luyện';
    running ? show() : clearTimeout(timer);
  };
  el.querySelector('[data-a=next]').onclick = show;
  return () => { running = false; goBtn.textContent = 'Bắt đầu luyện'; clearTimeout(timer); };
}

function review(box, day, prev) {
  if (!prev) {
    box.innerHTML = head('Ôn bài cũ', 'Buổi đầu tiên chưa có bài cũ: thay bằng ghi âm “bản gốc”.') +
      `<div class="md"><p>Mở ghi âm trên điện thoại, đọc to 1 lượt rồi lưu tên “Ngày 1”. Ngày 14 bạn ghi lại và so sánh.</p>
      <p class="big">${koButtons([...'아어오우으이애에'].map(ko => ({ ko })))}</p></div>`;
    return;
  }
  // Có thẻ đến hạn trong bộ ôn → ôn theo lịch SRS (tối đa 15 thẻ cho vừa phần đầu buổi).
  const keys = reviewQueue().slice(0, 15);
  if (keys.length) {
    box.innerHTML = head('Ôn bài cũ', `${keys.length} flashcard đến hạn hôm nay. Nhìn nghĩa, nói to tiếng Hàn, lật flashcard rồi tự chấm.`);
    const w = document.createElement('div');
    box.append(w);
    return reviewer(w, keys);
  }
  const pairs = pairsOf(prev.md).slice(0, 8);
  box.innerHTML = head('Ôn bài cũ', `Từ ${esc(prev.label)}: nhìn nghĩa, nói to tiếng Hàn, rồi chạm flashcard để kiểm tra.`) +
    (pairs.length ? cardsHTML(pairs) : `<div class="md"><p>${koButtons(phrasesOf(prev.md).slice(0, 14))}</p></div>`) +
    `<p><a href="#day-${daySlug(prev)}">Mở lại ${esc(prev.label)}</a></p>`;
  bindCards(box);
}

/** Đáp án theo mã bài, đọc một lần từ mục "Đáp án" của cấp đang học. */
const answers = () =>
  (state.course.answers ??= answersOf(state.course.refs.find(r => /^Đáp án/.test(r.title))?.md || ''));

/**
 * Bài tập có câu trắc nghiệm ①②③④ mà tìm được đáp án: vẽ lựa chọn thành nút, chạm là chấm ngay.
 * `segs` xen kẽ đoạn Markdown và câu hỏi (từ splitMcq), `keys` = chỉ số đáp án đúng của từng câu.
 * `onWrong(câu, đề, lựa chọn đã chọn)` (tuỳ chọn) trả về các từ đã đưa vào Flashcard để báo cho người học.
 */
function gradedExercise(box, segs, keys, onWrong) {
  const qs = segs.filter(s => typeof s !== 'string');
  const picked = new Array(qs.length).fill(-1);
  const groups = [], stems = [], notes = [];
  let stem = '';
  for (const s of segs) {
    // Đề của câu: vài dòng chữ ngay trước (không lấy cả đoạn hướng dẫn dài phía trên).
    if (typeof s === 'string') { box.append(mdNode(s)); stem = s.split('\n').filter(l => l.trim()).slice(-3).join('\n'); continue; }
    stems.push(stem); stem = '';
    const qi = groups.length, g = document.createElement('div');
    g.className = 'quiz-opts mcq';
    g.setAttribute('role', 'group');
    g.setAttribute('aria-label', s.n ? `Câu ${s.n}` : `Câu trắc nghiệm ${qi + 1}`);
    g.innerHTML = s.options.map((o, i) =>
      `<button class="choice" type="button" data-i="${i}"><b>${MARKS[i]}</b><span>${inl(o)}</span></button>`).join('');
    g.onclick = e => {
      const b = e.target.closest('.choice');
      if (!b || picked[qi] >= 0) return;
      picked[qi] = +b.dataset.i;
      paint(qi);
      if (picked[qi] !== keys[qi] && onWrong) {
        const kos = onWrong(qs[qi], stems[qi], picked[qi]);
        if (kos.length) {
          notes[qi].textContent = `Đã đưa ${kos.join(', ')} vào Flashcard để ôn lại.`;
          notes[qi].hidden = false;
        }
      }
      score();
    };
    groups.push(g);
    box.append(g);
    const note = document.createElement('p');
    note.className = 'hint mcq-note';
    note.hidden = true;
    notes.push(note);
    box.append(note);
  }
  const res = document.createElement('div');
  res.className = 'mcq-res';
  res.setAttribute('aria-live', 'polite');
  box.append(res);

  function paint(qi) {
    groups[qi].querySelectorAll('.choice').forEach((b, i) => {
      const done = picked[qi] >= 0;
      b.disabled = done;
      b.classList.toggle('ok', done && i === keys[qi]);
      b.classList.toggle('bad', done && i === picked[qi] && i !== keys[qi]);
    });
  }
  function score() {
    const done = picked.filter(p => p >= 0).length, right = picked.filter((p, i) => p === keys[i]).length;
    if (!done) { res.innerHTML = ''; return; }
    res.innerHTML = `<p class="hint"><b>Trắc nghiệm: đúng ${right}/${done}</b>${done < qs.length ? ` · còn ${qs.length - done} câu` : ''}</p>` +
      (done === qs.length ? `<p>${right === qs.length ? 'Đúng hết, giỏi lắm!' : 'Câu sai có viền đỏ, đáp án đúng viền xanh. Đọc lại đề rồi làm lại nhé.'}</p>
        <button class="btn" type="button">Làm lại trắc nghiệm</button>` : '');
    const again = res.querySelector('button');
    if (again) again.onclick = () => { picked.fill(-1); groups.forEach((_, i) => paint(i)); notes.forEach(n => (n.hidden = true)); score(); groups[0]?.scrollIntoView({ block: 'center' }); };
  }
}

/**
 * Bài chia động từ: mỗi ý một ô gõ, bấm "Chấm bài" thì chấm các ô đã gõ; ô sai hiện đáp án.
 * `segs` xen kẽ Markdown và ý (từ conjSegs), `onWrong(các ý sai)` trả về các từ đã đưa vào Flashcard.
 */
function conjExercise(box, segs, onWrong) {
  const form = document.createElement('form'), rows = [];
  form.className = 'conj';
  for (const s of segs) {
    if (typeof s === 'string') { form.append(mdNode(s)); continue; }
    const row = document.createElement('label');
    row.className = 'conj-row';
    row.innerHTML = `<span>${inl(s.label)}</span><input type="text" lang="ko" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="Gõ chữ Hàn"><small hidden></small>`;
    rows.push({ s, row, input: row.querySelector('input'), out: row.querySelector('small') });
    // Nút chấm đứng ngay sau ý cuối, trước phần còn lại của bài (vd. câu dịch).
    form.append(row);
  }
  const foot = document.createElement('div');
  foot.className = 'conj-foot';
  foot.innerHTML = '<button class="btn pri" type="submit">Chấm bài</button><p class="hint" aria-live="polite"></p>';
  rows.at(-1).row.after(foot);
  const btn = foot.querySelector('button'), res = foot.querySelector('p');
  rows.forEach((r, i) => (r.input.onkeydown = e => {
    // Đang ghép chữ Hàn thì Enter chỉ chốt chữ, chưa sang ô sau.
    if (e.key !== 'Enter' || e.isComposing || i === rows.length - 1) return;
    e.preventDefault();
    rows[i + 1].input.focus();
  }));
  let finished = false;
  form.onsubmit = e => {
    e.preventDefault();
    if (finished) {
      finished = false;
      for (const r of rows) { r.input.value = ''; r.input.readOnly = false; r.row.classList.remove('ok', 'bad'); r.out.hidden = true; }
      btn.textContent = 'Chấm bài'; res.textContent = '';
      rows[0].input.focus();
      return;
    }
    const wrong = [];
    for (const r of rows) {
      if (r.input.readOnly || !r.input.value.trim()) continue;
      const ok = checkConj(r.s, r.input.value);
      r.input.readOnly = true;
      r.row.classList.add(ok ? 'ok' : 'bad');
      r.out.textContent = ok ? '✓ Đúng' : `Đáp án: ${r.s.key}`;
      r.out.hidden = false;
      if (!ok) wrong.push(r.s);
    }
    const done = rows.filter(r => r.input.readOnly), right = done.filter(r => r.row.classList.contains('ok')).length;
    if (!done.length) { res.textContent = 'Gõ ít nhất một ô rồi chấm nhé.'; return; }
    const kos = wrong.length ? onWrong(wrong) : [];
    finished = done.length === rows.length;
    res.textContent = `Đúng ${right}/${done.length}${finished ? '' : ` · còn ${rows.length - done.length} ô chưa làm`}.${kos.length ? ` Đã đưa ${kos.join(', ')} vào Flashcard để ôn lại.` : ''}`;
    if (finished) btn.textContent = 'Làm lại';
  };
  box.append(form);
}

function exercises(box, day, parts, pairs) {
  // Bài chia động từ vẽ riêng (gõ rồi chấm); các bài liền nhau còn lại gộp thành một khối, có thể có câu trắc nghiệm.
  const blocks = [];
  for (const md of parts.ex ? splitExercises(parts.ex) : []) {
    const segs = conjSegs(md, answers()[exerciseIds(md)[0]]);
    if (segs) blocks.push({ segs });
    else if (blocks.at(-1)?.md) blocks.at(-1).md += `\n${md}`;
    else blocks.push({ md });
  }
  for (const b of blocks) {
    if (b.segs) continue;
    b.mcq = splitMcq(b.md);
    b.keys = mcqKeys(exerciseIds(b.md).map(id => answers()[id]).filter(Boolean).join(' · '), b.mcq.qs);
  }
  const hasMcq = blocks.some(b => b.keys), hasConj = blocks.some(b => b.segs);
  box.innerHTML = head('Bài tập', hasMcq || hasConj
    ? `${hasMcq ? 'Câu trắc nghiệm: chạm vào lựa chọn, app chấm ngay. ' : ''}${hasConj ? 'Bài chia động từ: gõ vào ô rồi bấm Chấm bài. ' : ''}Phần còn lại làm bằng cả tay và miệng: viết ra rồi đọc to, làm xong mới mở đáp án.`
    : 'Làm bằng cả tay và miệng: viết ra rồi đọc to. Làm xong mới mở đáp án.');
  // Câu sai: từ trong đề, đáp án đúng và lựa chọn đã chọn được đưa vào Flashcard (từ của bài, hoặc thẻ đã có).
  const known = () => [...cardsOf(day.md), ...Object.entries(state.srs).map(([ko, c]) => ({ ko, vi: c.vi }))];
  const onWrong = (mcq, keys) => (q, stem, k) => {
    const words = mcqWords([stem, q.options[keys[mcq.qs.indexOf(q)]], q.options[k]].join('\n'), known());
    return words.length ? reviewWrong(words, day.id) : [];
  };
  // Từ gốc chia sai: lấy nghĩa trong bài, trong bộ thẻ, không có thì trong kho động từ.
  const onWrongVerbs = items => {
    const all = [...known(), ...VERBS], words = [...new Set(items.map(i => i.verb))].map(ko => all.find(c => c.ko === ko)).filter(Boolean);
    return words.length ? reviewWrong(words.map(({ ko, vi }) => ({ ko, vi })), day.id) : [];
  };
  for (const b of blocks) {
    if (b.segs) conjExercise(box, b.segs, onWrongVerbs);
    else if (b.keys) gradedExercise(box, b.mcq.parts, b.keys, onWrong(b.mcq, b.keys));
    else box.append(mdNode(b.md));
  }
  if (!parts.ex) box.insertAdjacentHTML('beforeend', '<p>Hôm nay làm theo nội dung ở mục Bài giảng, rồi luyện thêm bên dưới.</p>');

  // Đáp án ngay dưới bài, ẩn cho tới khi người học mở ra.
  const ids = exerciseIds(parts.ex).filter(id => answers()[id]);
  if (ids.length) {
    const det = document.createElement('details');
    det.className = 'answers';
    det.innerHTML = '<summary>Xem đáp án</summary>';
    det.append(mdNode(answersBlockMd(ids.map(id => [id, answers()[id]]))));
    box.append(det);
  }

  // Luyện thêm tự động từ các cặp "chữ Hàn (nghĩa)" trong bài.
  if (pairs.length >= 3) {
    const pick = [...pairs].sort(() => Math.random() - 0.5).slice(0, 8);
    box.insertAdjacentHTML('beforeend', `<h3>Luyện thêm: dịch nhanh</h3>
      <p class="hint ph-hint">Nhìn nghĩa, nói và viết câu tiếng Hàn ra giấy, rồi chạm flashcard để kiểm tra.</p>${cardsHTML(pick)}`);
    bindCards(box);
  }

  const topik = state.course.refs.findIndex(r => /^Ngân hàng/.test(r.title));
  box.insertAdjacentHTML('beforeend', `<div class="acts gap-top">
    <a class="btn" href="#write-${daySlug(day)}">Luyện viết chữ trong bài</a>
    ${topikReady(day) && topik >= 0 ?`<a class="btn" href="#ref-${topik}">Câu hỏi dạng TOPIK</a>` : ''}</div>`);
}

function flashcards(box, day) {
  const cards = cardsOf(day.md);
  if (!cards.length) {
    box.innerHTML = head('Flashcard', 'Buổi này không có cặp "chữ Hàn (nghĩa)" để làm flashcard. Đọc to lại các cụm dưới đây.') +
      `<div class="md"><p>${koButtons(phrasesOf(day.md).slice(0, 10))}</p></div>`;
    return;
  }
  const draw = () => {
    const missing = cards.filter(p => !state.srs[p.ko]).length;
    box.innerHTML = head('Flashcard', 'Flashcard của buổi này: mặt trước tiếng Việt, mặt sau tiếng Hàn. Trong bộ ôn, app tự hẹn ngày gặp lại: nhớ tốt thì thưa dần, quên thì gặp lại sớm.') +
      `<div class="acts">${missing
        ? `<button class="btn pri" type="button" id="addDeck">Thêm ${missing} flashcard vào bộ ôn</button>`
        : '<span class="hint">Tất cả flashcard của buổi này đã có trong bộ ôn.</span>'}
        <a class="btn" href="#review">Mở tab Ôn flashcard</a></div>
      <p class="hint">Bấm “Hoàn thành buổi này” cũng tự thêm các flashcard này.</p>` + cardsHTML(cards);
    bindCards(box);
    const b = box.querySelector('#addDeck');
    if (b) b.onclick = () => { toast(`Đã thêm ${addToDeck(cards, day.id)} flashcard vào bộ ôn.`); draw(); };
  };
  draw();
}

/** Đọc to câu của buổi vào micro (máy không nhận giọng nói, hoặc buổi có dưới 3 câu hợp thì bỏ qua). `onStart` gọi khi bắt đầu đọc. Trả về hàm dọn dẹp. */
function readAloud(box, items, onStart) {
  const pool = items.filter(p => dictatable(p.ko)), list = canListen() || canDictate() ? speakItems(pool.map(p => ({ ko: p.ko, vi: p.vi || p.ko })), 5) : [];
  if (list.length < 3) return () => {};
  box.insertAdjacentHTML('beforeend', `<h3>🎤 Đọc to cho app nghe</h3>
    <p class="hint ph-hint">Đọc ${list.length} câu của buổi này vào micro ${canListen() ? '(cần mạng)' : 'của bàn phím'}. App chỉ ra chỗ máy nghe khác; máy cũng có lúc nghe nhầm.</p><div class="rd-box"></div>`);
  const w = box.lastElementChild;
  let off = () => {};
  const begin = () => {
    w.innerHTML = '<div class="acts center"><button class="btn" type="button">Bắt đầu đọc</button></div>';
    w.querySelector('button').onclick = () => {
      let ok = 0;
      onStart();
      off = speaking(w, list.map(c => (c.vi === c.ko ? { ko: c.ko } : c)), {
        onNext: (_, best) => { if (best?.score >= SPEAK_PASS) ok++; },
        onEnd: () => { begin(); w.insertAdjacentHTML('afterbegin', `<p class="center">Đọc khớp ${ok}/${list.length} câu.</p>`); },
      });
    };
  };
  begin();
  return () => off();
}

/** Vẽ phần thứ j (theo PLAN) của buổi `day` vào `box`. Trả về hàm dọn dẹp. */
export function renderPanel(j, day, prev, box) {
  const parts = splitDay(day.md), pairs = pairsOf(day.md);
  box.innerHTML = '';
  switch (j) {
    case 0: return review(box, day, prev) || (() => {});
    case 1:
      box.innerHTML = head('Bài giảng', 'Đọc giải thích, đọc to mọi ví dụ ít nhất 3 lần. Chạm chữ Hàn để nghe.');
      box.append(mdNode(parts.lec || day.md));
      break;
    case 2: exercises(box, day, parts, pairs); break;
    case 3: {
      box.innerHTML = head('Phản xạ', 'Không cần đúng hoàn hảo, quan trọng là nói ra miệng nhanh.');
      if (parts.rf) box.append(mdNode(parts.rf));
      const w = document.createElement('div');
      box.append(w);
      const items = pairs.length >= 4 ? pairs : phrasesOf(day.md);
      // Đọc vào micro thì dừng luyện phản xạ, kẻo micro nghe luôn giọng đọc của máy.
      const stopDrill = drill(w, items), stopRead = readAloud(box, items, stopDrill);
      return () => { stopDrill(); stopRead(); };
    }
    default: flashcards(box, day);
  }
  return () => {};
}
