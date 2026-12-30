// Thi thử TOPIK: #thi-thu (chọn đề, lịch sử), #thi-thu-lam (đang làm), #thi-thu-xem-N (kết quả lần nộp thứ N, 0 là mới nhất).
import { esc } from '../../lib/util.js';
import { MARKS } from '../../lib/course/mcq.js';
import {
  EXAMS, PARTS, PLAYS, byKind, clockOf, examById, gradeOf, nextPart, pagesOf, parseExam, scoreExam, startExam, submitExam,
} from '../../lib/course/exam.js';
import { examMarkdown } from '../../app/content.js';
import { state, saveExams, logPlay, today0 } from '../../app/state.js';
import { go } from '../../app/router.js';
import { toast, wrapKorean } from '../../ui/dom.js';
import { enter, onLeave, view } from '../../ui/shell.js';
import { canSpeak, hush, sayLines } from '../../ui/speech.js';

const partName = id => PARTS.find(p => p.id === id).name;
const day = d => d.split('-').reverse().map(Number).join('/');
const $ = s => view().querySelector(s);
const frame = html => { view().innerHTML = `<section class="band"><div class="wrap narrow">${html}</div></section>`; };
/** Dòng chữ của đề: **in đậm** là phần đề hỏi tới. */
const rich = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b class="ex-u">$1</b>');
const passage = lines => (lines.length ? `<div class="ex-text" lang="ko">${lines.map(l => `<p>${rich(l)}</p>`).join('')}</div>` : '');

const cache = new Map();
/** Nạp đề; lỗi mạng thì báo trên màn hình và trả null. `my` để bỏ kết quả khi đã sang màn khác. */
async function load(id) {
  let alive = true;
  onLeave(() => { alive = false; });
  if (!cache.has(id)) {
    frame('<p class="hint">Đang tải đề…</p>');
    try { cache.set(id, parseExam(await examMarkdown(id))); } catch {
      if (alive) frame('<a class="back" href="#thi-thu">‹ Thi thử</a><p>Chưa tải được đề. Kiểm tra mạng rồi thử lại.</p>');
      return null;
    }
  }
  return alive ? cache.get(id) : null;
}

export function showExam(arg = '') {
  enter('practice');
  if (arg === 'lam') return state.exams.cur ? play() : go('thi-thu');
  const m = arg.match(/^xem-(\d+)$/);
  if (m) return state.exams.log[+m[1]] ? result(state.exams.log[+m[1]], +m[1]) : go('thi-thu');
  list();
}

// ---- Chọn đề

function list() {
  const { cur, log } = state.exams;
  frame(`<a class="back" href="#practice">‹ Luyện tập</a>
    <h1>Thi thử TOPIK</h1>
    <p class="lead">Làm bài có giờ như thi thật, chấm điểm ngay và xem giải thích từng câu.</p>
    ${cur ? `<div class="note"><p><b>Đang làm dở:</b> ${esc(examById(cur.id).name)}, phần ${partName(cur.part)}, còn ${clockOf(cur.left)}.</p>
      <div class="acts"><a class="btn pri" href="#thi-thu-lam">Làm tiếp</a><button class="btn" type="button" id="exDrop">Bỏ bài này</button></div></div>` : ''}
    ${EXAMS.map(e => `<section class="ex-card"><h2>${esc(e.name)}</h2><p>${esc(e.desc)}</p>
      <p class="hint">Nghe ${e.count.nghe} câu, ${e.min.nghe} phút · Đọc ${e.count.doc} câu, ${e.min.doc} phút</p>
      <div class="acts"><button class="btn pri" type="button" data-id="${e.id}" data-parts="nghe,doc">Thi cả hai phần</button>
        <button class="btn" type="button" data-id="${e.id}" data-parts="nghe">Chỉ Nghe</button><button class="btn" type="button" data-id="${e.id}" data-parts="doc">Chỉ Đọc</button></div></section>`).join('')}
    <ul class="md ex-rules"><li>Mỗi đoạn nghe phát tối đa ${PLAYS} lần. Thử loa trước khi thi: <button class="btn" type="button" data-say="안녕하세요? 잘 들려요?">🔊 Nghe thử</button></li>
      <li>Hết giờ một phần thì app tự chuyển sang phần sau, không quay lại được.</li>
      <li>Thoát giữa chừng thì đồng hồ dừng, lần sau làm tiếp từ chỗ đó.</li>
      <li>Đề do dự án tự soạn theo cấu trúc TOPIK, không phải đề thật. Giọng đọc là giọng của máy.</li></ul>
    ${log.length ? `<h2>Các lần đã thi</h2><ul class="ex-log">${log.map((l, i) => `<li><a href="#thi-thu-xem-${i}"><b>${esc(examById(l.id).name)}</b>
      <span>${day(l.date)} · ${l.parts.map(partName).join(' và ')} · ${Object.keys(l.ans).length} câu đã trả lời</span></a></li>`).join('')}</ul>` : ''}`);
  const drop = $('#exDrop');
  if (drop) drop.onclick = () => { saveExams({ ...state.exams, cur: null }); list(); };
  view().querySelectorAll('[data-id]').forEach(b => (b.onclick = () => {
    const parts = b.dataset.parts.split(',');
    if (parts.includes('nghe') && !canSpeak()) return toast('Trình duyệt này chưa đọc được tiếng Hàn, hãy chọn Chỉ Đọc.');
    if (state.exams.cur && !confirm('Bạn đang làm dở một bài. Bỏ bài đó và bắt đầu bài mới?')) return;
    saveExams({ ...state.exams, cur: startExam(examById(b.dataset.id), parts) });
    go('thi-thu-lam');
  }));
}

// ---- Làm bài

async function play() {
  const exam = await load(state.exams.cur.id);
  if (!exam) return;
  // Sửa tại chỗ, ghi xuống máy mỗi lần trả lời, đổi trang và vài giây một lần.
  let cur = { ...state.exams.cur, ans: { ...state.exams.cur.ans }, plays: { ...state.exams.cur.plays } };
  const save = () => saveExams({ ...state.exams, cur: { ...cur, ans: { ...cur.ans }, plays: { ...cur.plays } } });
  let pages = pagesOf(exam[cur.part]), over = false, last = Date.now(), since = 0;
  cur.page = Math.min(cur.page, pages.length - 1);

  frame(`<div class="ex-bar"><a class="ex-out" href="#thi-thu" aria-label="Tạm dừng, để sau">‹</a><b id="exPart"></b><span id="exLeft" role="timer"></span><button class="btn" type="button" id="exEnd"></button></div>
    <div id="exPage"></div>
    <div class="ex-nav"><button class="btn" type="button" id="exPrev">‹ Trước</button><button class="btn" type="button" id="exMap" aria-expanded="false" aria-controls="exGrid"></button><button class="btn pri" type="button" id="exNext">Sau ›</button></div>
    <div id="exAsk"></div><div class="ex-grid" id="exGrid" hidden></div>`);

  const qs = () => pages.flatMap(p => p.qs), left = () => qs().filter(q => cur.ans[q.n] === undefined).length;
  const isLast = () => cur.parts.at(-1) === cur.part;
  const drawTime = () => { const el = $('#exLeft'); el.textContent = `⏱ ${clockOf(cur.left)}`; el.classList.toggle('late', cur.left < 300); };
  const drawGrid = () => {
    $('#exMap').textContent = `${qs().length - left()}/${qs().length} câu`;
    $('#exGrid').innerHTML = pages.flatMap((p, i) => p.qs.map(q => `<button type="button" data-p="${i}" class="${cur.ans[q.n] !== undefined ? 'on' : ''}"${i === cur.page ? ' aria-current="true"' : ''} aria-label="Câu ${q.n}${cur.ans[q.n] !== undefined ? ', đã trả lời' : ''}">${q.n}</button>`)).join('');
    view().querySelectorAll('#exGrid [data-p]').forEach(b => (b.onclick = () => turn(+b.dataset.p)));
  };
  const drawPage = () => {
    const p = pages[cur.page], used = () => cur.plays[p.key] || 0;
    $('#exPart').textContent = partName(cur.part);
    $('#exEnd').textContent = isLast() ? 'Nộp bài' : 'Xong phần';
    $('#exAsk').innerHTML = '';
    $('#exPrev').disabled = cur.page === 0;
    $('#exNext').disabled = cur.page === pages.length - 1;
    $('#exPage').innerHTML = `<div class="ex-lead"><b lang="ko">${esc(p.group.ko)}</b><small>${esc(p.group.vi)}</small></div>
      ${p.audio.length ? '<p><button class="btn ex-play" type="button" id="exPlay"></button></p>' : ''}
      ${passage(p.text)}
      ${p.qs.map(q => `<fieldset class="quiz ex-q"><legend lang="ko"><b>${q.n}.</b> ${rich(q.q)}</legend>
        <div class="quiz-opts" lang="ko">${q.options.map((o, k) => `<button class="choice${cur.ans[q.n] === k ? ' on' : ''}" type="button" data-q="${q.n}" data-k="${k}" aria-pressed="${cur.ans[q.n] === k}"><b>${MARKS[k]}</b><span>${esc(o)}</span></button>`).join('')}</div></fieldset>`).join('')}`;
    const btn = $('#exPlay');
    const drawBtn = () => { const n = PLAYS - used(); btn.disabled = n <= 0; btn.textContent = n > 0 ? `🔊 Nghe (còn ${n} lần)` : '🔇 Đã nghe hết số lần'; };
    if (btn) {
      drawBtn();
      btn.onclick = () => {
        if (used() >= PLAYS) return;
        cur.plays[p.key] = used() + 1;
        save();
        // Khoá nút tới khi đọc xong, để bấm nhầm hai lần liền không mất một lượt nghe.
        btn.disabled = true;
        btn.textContent = '🔊 Đang phát…';
        sayLines(p.audio, drawBtn);
      };
    }
    view().querySelectorAll('[data-q]').forEach(b => (b.onclick = () => {
      const n = b.dataset.q;
      cur.ans[n] = +b.dataset.k;
      save();
      view().querySelectorAll(`[data-q="${n}"]`).forEach(x => { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      drawGrid();
    }));
    drawGrid();
  };
  const turn = i => {
    if (i < 0 || i >= pages.length) return;
    hush();
    cur.page = i;
    save();
    drawPage();
    window.scrollTo(0, 0);
  };
  const finish = (note = '') => {
    hush();
    const n = nextPart(cur);
    if (n) {
      cur = n;
      pages = pagesOf(exam[cur.part]);
      save(); drawPage(); drawTime();
      window.scrollTo(0, 0);
      return toast(`${note} Bắt đầu phần ${partName(cur.part)}, ${examById(cur.id).min[cur.part]} phút.`.trim());
    }
    over = true;
    save();
    saveExams(submitExam(state.exams, today0()));
    if (note) toast(note);
    go('thi-thu-xem-0');
  };
  const ask = () => {
    const n = left();
    $('#exAsk').innerHTML = `<div class="note"><p>${n ? `Còn <b>${n} câu</b> chưa trả lời. ` : ''}${isLast() ? 'Nộp bài và xem kết quả?' : `Sang phần ${partName(nextPart(cur).part)}? Bạn sẽ không quay lại phần ${partName(cur.part)} được.`}</p>
      <div class="acts"><button class="btn pri" type="button" id="exYes">${isLast() ? 'Nộp bài' : 'Sang phần sau'}</button><button class="btn" type="button" id="exNo">Làm tiếp</button></div></div>`;
    $('#exYes').onclick = () => finish();
    $('#exNo').onclick = () => { $('#exAsk').innerHTML = ''; };
    $('#exYes').focus();
  };
  // Đồng hồ theo giờ thật giữa hai nhịp (nhịp chậm vẫn đúng); ẩn tab, khoá máy hay máy ngủ thì dừng.
  const tick = () => {
    const now = Date.now(), dt = document.hidden ? 0 : Math.min(5, (now - last) / 1000);
    last = now;
    if (over || !dt) return;
    cur.left = Math.max(0, cur.left - dt);
    since += dt;
    logPlay(dt);
    drawTime();
    if (cur.left <= 0) return finish('⏰ Hết giờ!');
    if (since >= 5) { since = 0; save(); }
  };
  const timer = setInterval(tick, 1000);
  const onHide = () => { if (document.hidden) { hush(); save(); } last = Date.now(); };
  document.addEventListener('visibilitychange', onHide);
  onLeave(() => { clearInterval(timer); document.removeEventListener('visibilitychange', onHide); hush(); if (!over) save(); });

  $('#exPrev').onclick = () => turn(cur.page - 1);
  $('#exNext').onclick = () => turn(cur.page + 1);
  $('#exEnd').onclick = ask;
  $('#exMap').onclick = e => { const g = $('#exGrid'); g.hidden = !g.hidden; e.currentTarget.setAttribute('aria-expanded', !g.hidden); };
  drawPage();
  drawTime();
}

// ---- Kết quả

async function result(rec, index) {
  const parsed = await load(rec.id);
  if (!parsed) return;
  const exam = examById(rec.id), score = scoreExam(parsed, rec.parts, rec.ans), grade = gradeOf(exam, score);
  frame(`<a class="back" href="#thi-thu">‹ Thi thử</a>
    <p class="kick">Kết quả · ${day(rec.date)}</p><h1>${esc(exam.name)}</h1>
    <h2 class="quiz-res">${score.sum}/${score.max} điểm${grade ? ` · ${esc(grade)}` : ''}</h2>
    <dl class="facts">${rec.parts.map(p => `<dt>${partName(p)}</dt><dd>${score[p].right}/${score[p].total} câu · ${score[p].pts} điểm</dd>`).join('')}</dl>
    <p class="hint">Điểm ước lượng: mỗi câu tính điểm như nhau, còn đề thật mỗi câu một điểm khác nhau.${grade ? '' : ' Làm cả hai phần để ước lượng cấp.'} ${esc(exam.note)}</p>
    <h2>Đúng theo từng dạng</h2>
    <ul class="ex-kinds">${byKind(parsed, rec.parts, rec.ans).map(k => `<li><span>${esc(k.vi)}</span><b>${k.right}/${k.total}</b><i class="bar" aria-hidden="true"><i style="width:${(k.right / k.total) * 100}%"></i></i></li>`).join('')}</ul>
    <h2>Xem lại bài</h2>
    <div class="acts"><button class="btn pri" type="button" data-f="sai" aria-pressed="true">Câu sai</button><button class="btn" type="button" data-f="het" aria-pressed="false">Tất cả</button></div>
    <div id="exReview"></div>
    <div class="acts gap-top"><a class="btn" href="#thi-thu">Thi đề khác</a></div>`);

  const review = all => {
    const box = $('#exReview'), wrong = q => rec.ans[q.n] !== q.answer;
    const list = rec.parts.flatMap(part => pagesOf(parsed[part])).map(p => ({ ...p, qs: p.qs.filter(q => all || wrong(q)) })).filter(p => p.qs.length);
    box.innerHTML = list.map((p, i) => `<article class="ex-rev"><p class="hint">${esc(p.group.vi)}</p>
      ${p.audio.length ? `<p><button class="btn" type="button" data-i="${i}">🔊 Nghe lại</button></p>${passage(p.audio.map(a => `${a.who ? `${a.who}: ` : ''}${a.ko}`))}` : passage(p.text)}
      ${p.qs.map(q => `<div><p lang="ko"><b>${q.n}.</b> ${rich(q.q)}</p>
        <ol class="ex-opts" lang="ko">${q.options.map((o, k) => `<li class="${k === q.answer ? 'ok' : k === rec.ans[q.n] ? 'bad' : ''}">${MARKS[k]} ${esc(o)}${k === q.answer ? ' ✓' : k === rec.ans[q.n] ? ' ✗ (bạn chọn)' : ''}</li>`).join('')}</ol>
        ${rec.ans[q.n] === undefined ? '<p class="hint">Bạn chưa trả lời câu này.</p>' : ''}<p class="ex-why">💡 ${esc(q.why)}</p></div>`).join('')}</article>`).join('')
      || '<p class="note">🎉 Không sai câu nào!</p>';
    wrapKorean(box);
    box.querySelectorAll('[data-i]').forEach(b => (b.onclick = () => sayLines(list[+b.dataset.i].audio)));
  };
  onLeave(hush);
  view().querySelectorAll('[data-f]').forEach(b => (b.onclick = () => {
    view().querySelectorAll('[data-f]').forEach(x => { x.classList.toggle('pri', x === b); x.setAttribute('aria-pressed', x === b); });
    review(b.dataset.f === 'het');
  }));
  review(false);
  if (index === 0) window.scrollTo(0, 0);
}
