// Luyện viết tay: tô theo mẫu, xem thứ tự nét, viết nhớ, chấm điểm.
import { esc } from '../../lib/util.js';
import { itemsFor } from '../../lib/course/course.js';
import { S, JAMO, strokeLength } from '../../lib/korean/strokes.js';
import { state, today, markOk, findDay } from '../../app/state.js';
import { $, dpr, reduceMotion, toast } from '../../ui/dom.js';
import { enter, onLeave, view } from '../../ui/shell.js';
import { paper, jamoPath, jamoNumbers, textGlyphs, COLORS } from '../../ui/canvas.js';
import { say } from '../../ui/speech.js';

const W = { mode: 'all', set: 'jamo', list: JAMO, idx: 0, strokes: [], cur: null, hide: false, reveal: false, cell: 0, n: 1, anim: 0 };
const current = () => W.list[W.idx];
const isJamo = () => W.set === 'jamo' && !!S[current()];

/** `ref` = { level, n } đọc từ URL, hoặc null để lấy buổi hôm nay. */
export function showWrite(ref) {
  enter('practice');
  const d = findDay(ref) || today();
  const it = itemsFor(d);
  // Mấy buổi đầu (học chữ cái) thì mở sẵn danh sách chữ cái của buổi.
  const early = (d.level === 'cap-0' || d.n <= 6) && it.jamo.length > 0;
  const lists = { day: it.jamo.length ? it.jamo : JAMO, all: JAMO, words: it.words };
  W.mode = early || !it.words.length ? (early ? 'day' : 'all') : 'words';

  view().innerHTML = `<section class="band"><div class="wrap narrow">
    <a class="back" href="#practice">‹ Luyện tập</a>
    <h1>Luyện viết</h1><p class="lead">Tô theo mẫu, rồi bật “Viết nhớ” để tự viết không nhìn.</p>
    <div class="seg" role="tablist">
      ${it.jamo.length ? `<button class="btn" type="button" data-s="day">Chữ – ${esc(d.label)}</button>` : ''}
      <button class="btn" type="button" data-s="all">Bảng chữ cái</button>
      ${it.words.length ? `<button class="btn" type="button" data-s="words">Từ – ${esc(d.label)}</button>` : ''}
    </div>
    <div class="items" id="items"></div>
    <div class="pad">
      <div class="padtop"><div><span class="cur" id="curT"></span> <span class="hint" id="curInfo"></span></div>
        <button class="btn" type="button" id="sayBtn">Nghe</button></div>
      <div class="stage" id="stage"><div class="cvbox" id="cvbox"><canvas id="bg"></canvas><canvas id="ink" aria-label="Ô viết tay"></canvas></div></div>
      <div class="tools">
        <button class="btn" type="button" id="orderBtn">Thứ tự nét</button>
        <button class="btn" type="button" id="hideBtn">Viết nhớ</button>
        <button class="btn" type="button" id="undoBtn">Hoàn tác</button>
        <button class="btn" type="button" id="clearBtn">Xoá</button>
        <button class="btn pri" type="button" id="checkBtn">Chấm điểm</button>
        <button class="btn" type="button" id="nextBtn">Tiếp ›</button>
      </div>
      <p id="result" aria-live="polite"></p>
    </div>
    <p class="hint">Thứ tự chung: trên → dưới, trái → phải. Trong một âm tiết: phụ âm đầu → nguyên âm → patchim. Chấm điểm so độ khớp nét của bạn với chữ mẫu.</p>
  </div></section>`;

  const pick = mode => { W.mode = mode; W.set = mode === 'words' ? 'words' : 'jamo'; W.list = lists[mode]; W.idx = 0; render(); };
  view().querySelectorAll('.seg button').forEach(b => (b.onclick = () => pick(b.dataset.s)));
  $('#sayBtn').onclick = () => say(current());
  $('#orderBtn').onclick = animateOrder;
  $('#hideBtn').onclick = () => { W.hide = !W.hide; W.reveal = false; $('#hideBtn').classList.toggle('on', W.hide); drawGuide(); };
  $('#undoBtn').onclick = () => { W.strokes.pop(); drawInk(); };
  $('#clearBtn').onclick = () => { W.strokes = []; W.reveal = false; $('#result').textContent = ''; drawGuide(); drawInk(); };
  $('#checkBtn').onclick = check;
  $('#nextBtn').onclick = () => { W.idx = (W.idx + 1) % W.list.length; render(); };

  // Vẽ bằng ngón tay / bút / chuột
  const ink = $('#ink');
  const pt = e => { const r = ink.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  ink.onpointerdown = e => { e.preventDefault(); ink.setPointerCapture(e.pointerId); W.cur = [pt(e)]; W.strokes.push(W.cur); drawInk(); };
  ink.onpointermove = e => {
    if (!W.cur) return;
    const evs = e.getCoalescedEvents?.() || [];
    for (const q of evs.length ? evs : [e]) W.cur.push(pt(q));
    drawInk();
  };
  ink.onpointerup = ink.onpointercancel = () => { W.cur = null; };
  ink.addEventListener('touchstart', e => e.preventDefault(), { passive: false });

  const ro = new ResizeObserver(() => { if (sizePad()) { W.strokes = []; drawGuide(); drawInk(); } });
  ro.observe($('#stage'));
  onLeave(() => { ro.disconnect(); cancelAnimationFrame(W.anim); });

  W.list = lists[W.mode]; W.set = W.mode === 'words' ? 'words' : 'jamo'; W.idx = 0;
  render();
}

function render() {
  view().querySelectorAll('.seg button').forEach(b => b.classList.toggle('on', b.dataset.s === W.mode));
  const items = $('#items');
  items.innerHTML = W.list.map((c, i) => `<button type="button" class="item ${i === W.idx ? 'on' : ''} ${state.ok.has(c) ? 'ok' : ''}" data-i="${i}">${esc(c)}</button>`).join('');
  items.querySelectorAll('.item').forEach(b => (b.onclick = () => { W.idx = +b.dataset.i; render(); }));
  items.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });

  const c = current();
  $('#curT').textContent = c;
  $('#curInfo').textContent = isJamo() ? `${S[c].length} nét` : `${[...c].length} âm tiết`;
  $('#orderBtn').disabled = !isJamo();
  W.strokes = []; W.reveal = false; $('#result').textContent = '';
  sizePad(); drawGuide(); drawInk();
  if (W.set === 'words') document.fonts?.load('400 40px "Noto Sans KR"', c).then(() => drawGuide(), () => {});
}

/** Đặt kích thước 2 canvas theo chỗ trống. Trả về true nếu kích thước đổi. */
function sizePad() {
  const c = current(), n = W.set === 'jamo' ? 1 : [...c].length;
  const avail = $('#stage').clientWidth || 320;
  const cell = Math.floor(Math.min(W.set === 'jamo' ? 340 : 250, avail / n));
  if (cell === W.cell && n === W.n && $('#bg').width === cell * n * dpr) return false;
  W.n = n; W.cell = cell;
  const w = cell * n, h = cell;
  $('#cvbox').style.width = w + 'px';
  for (const cv of [$('#bg'), $('#ink')]) { cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  return true;
}

/** Lớp dưới: giấy + chữ mẫu mờ. `progress` = độ dài nét đang hoạt ảnh. */
function drawGuide(progress) {
  const x = $('#bg').getContext('2d'), c = current(), cell = W.cell;
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  paper(x, cell * W.n, cell, cell, W.n);
  if (W.hide && !W.reveal && progress == null) return;
  x.lineCap = x.lineJoin = 'round';
  const ghost = W.reveal ? COLORS.reveal : COLORS.ghost;
  if (isJamo()) {
    x.strokeStyle = ghost; x.lineWidth = cell * 0.085; jamoPath(x, c, cell, 0, Infinity);
    if (progress != null) { x.strokeStyle = COLORS.teal; jamoPath(x, c, cell, 0, progress); }
    jamoNumbers(x, c, cell);
  } else { x.fillStyle = ghost; textGlyphs(x, c, cell, 'fill'); }
}

/** Lớp trên: nét người học viết. */
function drawInk() {
  const x = $('#ink').getContext('2d');
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, W.cell * W.n, W.cell);
  x.strokeStyle = COLORS.ink; x.lineWidth = Math.max(4, W.cell * 0.045); x.lineCap = x.lineJoin = 'round';
  for (const st of W.strokes) {
    x.beginPath(); x.moveTo(st[0][0], st[0][1]);
    if (st.length === 1) x.lineTo(st[0][0] + 0.1, st[0][1]);
    for (let i = 1; i < st.length; i++) x.lineTo(st[i][0], st[i][1]);
    x.stroke();
  }
}

function animateOrder() {
  if (!isJamo()) return;
  cancelAnimationFrame(W.anim);
  const c = current(), total = S[c].reduce((a, s) => a + strokeLength(s), 0), t0 = performance.now();
  if (reduceMotion) { drawGuide(Infinity); return; }
  const f = now => {
    const p = ((now - t0) / 1000) * 85;
    drawGuide(p);
    if (p < total + 20) W.anim = requestAnimationFrame(f); else drawGuide();
  };
  W.anim = requestAnimationFrame(f);
}

/**
 * Chấm điểm = độ phủ × độ chính xác, tính trên ảnh thu nhỏ:
 * - độ phủ: phần chữ mẫu nằm gần nét người học
 * - độ chính xác: phần nét người học nằm gần chữ mẫu
 */
function check() {
  if (!W.strokes.length) return toast('Viết vào ô trước đã.');
  const c = current(), cell = W.cell, k = Math.min(1, 150 / cell);
  const w = Math.max(1, Math.round(cell * W.n * k)), h = Math.max(1, Math.round(cell * k));
  const thin = cell * 0.04, thick = cell * 0.2;
  const mask = draw => {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const x = cv.getContext('2d'); x.scale(k, k);
    x.strokeStyle = x.fillStyle = '#000'; x.lineCap = x.lineJoin = 'round';
    draw(x);
    return x.getImageData(0, 0, w, h).data;
  };
  const guide = lw => x => { if (isJamo()) { x.lineWidth = lw; jamoPath(x, c, cell, 0, Infinity); } else textGlyphs(x, c, cell, lw > thin ? 'both' : 'fill', lw); };
  const user = lw => x => {
    x.lineWidth = lw;
    for (const st of W.strokes) { x.beginPath(); x.moveTo(st[0][0], st[0][1]); x.lineTo(st[0][0] + 0.1, st[0][1]); for (const p of st) x.lineTo(p[0], p[1]); x.stroke(); }
  };
  const G = mask(guide(cell * 0.085)), Gd = mask(guide(thick)), I = mask(user(thin)), Id = mask(user(thick));
  let g = 0, gc = 0, i = 0, ic = 0;
  for (let p = 3; p < G.length; p += 4) {
    if (G[p] > 80) { g++; if (Id[p] > 80) gc++; }
    if (I[p] > 80) { i++; if (Gd[p] > 80) ic++; }
  }
  const coverage = g ? gc / g : 0, precision = i ? ic / i : 0;
  const score = Math.round(100 * Math.min(1, coverage * 1.05) * precision);

  let msg = score >= 80 ? `${score} điểm — đẹp, sang chữ tiếp.`
    : score >= 60 ? `${score} điểm — khá, tô sát mẫu hơn chút.`
    : `${score} điểm — ${coverage < 0.6 ? 'còn thiếu nét' : 'lệch khỏi khung'}, viết lại nhé.`;
  if (isJamo() && W.strokes.length !== S[c].length) msg += ` Bạn viết ${W.strokes.length} nét, chuẩn là ${S[c].length} — bấm “Thứ tự nét”.`;
  const r = $('#result');
  r.textContent = msg;
  r.className = score >= 80 ? 'good' : score < 60 ? 'bad' : '';
  if (score >= 80) { markOk(c); $('#items .on')?.classList.add('ok'); }
  if (W.hide) { W.reveal = true; drawGuide(); }
}
