// Màn hình một buổi học: đồng hồ (15/30/45 phút theo hồ sơ) chia 5 phần + nội dung từng phần.
import { esc } from '../../lib/util.js';
import { weekOf, cardsOf } from '../../lib/course/course.js';
import { planFor, planCols } from '../../lib/course/plan.js';
import { daySlug } from '../../lib/course/levels.js';
import { state, setDone, setSlow, findDay, neighbours, profile, addToDeck, logStudy } from '../../app/state.js';
import { $, toast, reduceMotion } from '../../ui/dom.js';
import { enter, onLeave, view } from '../../ui/shell.js';
import { renderPanel } from './panels.js';
import { showHome } from './home.js';

// Kế hoạch 5 phần của buổi, tính lại mỗi lần mở buổi theo số phút trong hồ sơ.
let P = planFor(30), TOTAL = 30 * 60;
const startOf = j => P.slice(0, j).reduce((a, p) => a + p[1] * 60, 0);
const phaseAt = s => { let a = 0; for (let j = 0; j < P.length; j++) { a += P[j][1] * 60; if (s < a) return j; } return P.length - 1; };
const mmss = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/**
 * Đồng hồ giữ nguyên khi chuyển sang màn hình khác.
 * `wall` / `last`: thời gian thật (ms) đồng hồ đã chạy, để ghi số phút học vào nhật ký.
 * Nhảy phần ("Phần tiếp ›") không được tính là thời gian học.
 */
const T = { day: null, acc: 0, t0: 0, run: false, wall: 0, logged: 0, last: 0 };
const elapsed = () => T.acc + (T.run ? (Date.now() - T.t0) / 1000 : 0);

/** Cộng thời gian thật đã chạy vào nhật ký, mỗi lần đủ 1 phút; một lượt tối đa bằng độ dài buổi. */
function account() {
  if (!T.run) return;
  const now = Date.now();
  T.wall = Math.min(TOTAL * 1000, T.wall + (now - T.last));
  T.last = now;
  const mins = Math.floor(T.wall / 60000) - T.logged;
  if (mins > 0) { T.logged += mins; logStudy({ m: mins }); }
}
const resetWall = () => { T.wall = 0; T.logged = 0; };

/** `ref` = { level, track, n } đọc từ URL. */
export function showDay(ref) {
  const d = findDay(ref);
  if (!d) return showHome();
  enter('path');
  const { prev, next } = neighbours(d);
  const kick = d.track ? `Đào sâu kỹ năng · ${esc(d.skill)} · Tuần ${weekOf(d)}` : `Tuần ${weekOf(d)} · ${esc(d.phase.name)}`;
  P = planFor(profile().minutes);
  TOTAL = P.reduce((a, p) => a + p[1], 0) * 60;

  view().innerHTML = `<article class="band"><div class="wrap narrow">
    <a class="back" href="#path">‹ Lộ trình</a>
    <p class="hint">${kick}</p><h1>${esc(d.label)}</h1><p class="lead">${esc(d.title)}</p>
    ${d.skills.length ? `<p class="tags">${d.skills.map(s => `<span>${esc(s)}</span>`).join('')}</p>` : ''}
    <div class="timer">
      <div class="trow"><span><b id="tClock">${mmss(TOTAL)}</b> <span class="hint" id="tPhase">Sẵn sàng</span></span>
        <span class="acts"><button class="btn pri" id="tGo" type="button">Bắt đầu</button>
        <button class="btn" id="tSkip" type="button">Phần tiếp ›</button>
        <button class="btn" id="tReset" type="button">Đặt lại</button></span></div>
      <div class="plan" role="tablist" style="${planCols(P)}">${P.map(([t, m], j) => `<div role="tab" tabindex="0" data-j="${j}"><i><b></b></i>${t} ${m}′</div>`).join('')}</div>
    </div>
    <div class="trow tools-row"><span class="hint">Chạm vào một phần ở trên để mở nội dung của phần đó.</span>
      <button class="btn ${state.slow ? 'on' : ''}" id="slowBtn" type="button">Đọc chậm</button></div>
    <div id="panel" class="panel"></div>
    <div class="endbox"><button class="btn" id="nextPanel" type="button">Sang phần tiếp ›</button>
      <button class="btn" id="doneBtn" type="button"></button></div>
    <div class="pn">${prev ? `<a class="btn" href="#day-${daySlug(prev)}">‹ ${esc(prev.label)}</a>` : '<span></span>'}
      ${next ? `<a class="btn" href="#day-${daySlug(next)}">${esc(next.label)} ›</a>` : ''}</div>
  </div></article>`;

  // Nút đọc chậm + hoàn thành
  $('#slowBtn').onclick = e => { setSlow(!state.slow); e.currentTarget.classList.toggle('on', state.slow); };
  const paintDone = () => {
    const isDone = state.done.has(d.id), b = $('#doneBtn');
    b.className = 'btn ' + (isDone ? 'on' : 'pri');
    b.textContent = isDone ? 'Đã hoàn thành ✓' : 'Hoàn thành buổi này';
  };
  $('#doneBtn').onclick = () => {
    setDone(d.id, !state.done.has(d.id));
    if (state.done.has(d.id)) {
      const added = addToDeck(cardsOf(d.md), d.id);
      const cards = added ? ` Thêm ${added} flashcard vào bộ ôn.` : '';
      toast((next ? `Xong ${d.label}.${cards} Buổi sau: ${next.label}.` : `Bạn đã đi hết lộ trình!${cards}`));
    }
    paintDone();
  };
  paintDone();

  // Các phần của buổi học
  if (T.day !== d.id && !T.run) { T.day = d.id; T.acc = 0; resetWall(); }
  const segs = [...view().querySelectorAll('.plan b')], tabs = [...view().querySelectorAll('.plan [data-j]')];
  let sel = -1, lastPhase = -1, stopPanel = () => {};
  const open = (j, scroll) => {
    if (j === sel) return;
    stopPanel(); sel = j;
    tabs.forEach((t, k) => { t.classList.toggle('sel', k === j); t.setAttribute('aria-selected', String(k === j)); });
    stopPanel = renderPanel(j, d, prev, $('#panel'));
    $('#nextPanel').hidden = j >= P.length - 1;
    if (scroll) $('#panel').scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
  };

  const tick = () => {
    account();
    const own = T.day === d.id, s = own ? Math.min(TOTAL, elapsed()) : 0;
    $('#tClock').textContent = mmss(TOTAL - s);
    let a = 0, label = 'Sẵn sàng';
    P.forEach(([t, m], j) => {
      segs[j].style.width = Math.max(0, Math.min(1, (s - a * 60) / (m * 60))) * 100 + '%';
      if (s >= a * 60 && s < (a + m) * 60 && (T.run || s > 0) && own) label = t;
      a += m;
    });
    if (s >= TOTAL) {
      label = `Xong ${TOTAL / 60} phút`;
      if (T.run) { T.acc = TOTAL; T.run = false; toast(`Hết ${TOTAL / 60} phút. Nhớ bấm “Hoàn thành buổi này”.`); }
    }
    if (!own && T.run) label = 'Đồng hồ đang chạy ở buổi khác';
    $('#tPhase').textContent = label;
    $('#tGo').textContent = own && T.run ? 'Tạm dừng' : 'Bắt đầu';
    // Đồng hồ chạy sang phần mới thì mở nội dung phần đó.
    if (own && T.run) { const p = phaseAt(s); if (p !== lastPhase) { lastPhase = p; open(p, false); } }
  };

  const timing = () => T.day === d.id && (T.run || T.acc > 0);
  const goTo = (j, scroll) => {
    if (timing()) { T.acc = startOf(j); if (T.run) T.t0 = Date.now(); lastPhase = j; }
    open(j, scroll); tick();
  };

  $('#tGo').onclick = () => {
    if (T.day !== d.id) { account(); T.day = d.id; T.acc = 0; T.run = false; resetWall(); }
    if (T.run) { account(); T.acc = elapsed(); T.run = false; }
    else {
      if (T.acc >= TOTAL) { T.acc = 0; resetWall(); }
      T.t0 = T.last = Date.now(); T.run = true; lastPhase = -1;
    }
    tick();
  };
  $('#tReset').onclick = () => { account(); T.day = d.id; T.acc = 0; T.run = false; resetWall(); open(0); tick(); };
  $('#tSkip').onclick = () => {
    const cur = timing() ? phaseAt(elapsed()) : sel;
    if (cur >= P.length - 1) { if (timing()) { T.acc = TOTAL; tick(); } return; }
    goTo(cur + 1, false);
  };
  $('#nextPanel').onclick = () => goTo(Math.min(P.length - 1, sel + 1), true);
  tabs.forEach(el => {
    const f = () => goTo(+el.dataset.j, false);
    el.onclick = f;
    el.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } };
  });

  open(T.day === d.id && T.acc > 0 ? phaseAt(elapsed()) : 0);
  tick();
  const iv = setInterval(tick, 1000);
  onLeave(() => { account(); clearInterval(iv); stopPanel(); });
}
