// "Một năm ở Seoul" (#seoul: khu phố đi lại được; #seoul-ten: đặt tên, chọn nhân vật).
// Logic ở src/lib/world.js (cảnh, tiến độ) và src/lib/town.js (bản đồ, đồng hồ, ví); hình ở src/ui/seoul-art.js;
// hội thoại ở src/ui/talk.js; cảnh và hàng ở content/the-gioi/*.md (tải riêng ở lần đầu).
import { esc } from '../lib/util.js';
import {
  parseScenes, sceneOpen, sceneLock, finishScene, modeFor, relChange, scenePoints, fillScene, fillText, nameFills,
  startDay, replayDay, bumpRel, morningTasks, isWeekend, dayName, cleanName, cleanViName, NAMES,
} from '../lib/world.js';
import {
  MAP, blocked, findPath, slide, stepTo, spotNear, spotAt, cameraAt, dirOf, clockText, START, TRAIN, COST, WALK,
  DENOMS, BILL, DAILY_CASH, cashTotal, pay, parseGoods, shoppingList, listKo, checkBag,
} from '../lib/town.js';
import { sino } from '../lib/games.js';
import { worldMarkdown } from '../content.js';
import { state, today0, saveWorld, worldCtx, gainPoints, logPlay, reviewWrong } from '../state.js';
import { PEOPLE, person, playerDef, walker, mapArt } from '../ui/seoul-art.js';
import { canListen } from '../ui/listen.js';
import { talk } from '../ui/talk.js';
import { say } from '../ui/speech.js';
import { enter, onLeave, view } from '../ui/shell.js';
import { toast } from '../ui/dom.js';

let scenes = null, goods = null;
async function load() {
  if (scenes) return;
  const md = await worldMarkdown();
  scenes = parseScenes(md);
  goods = parseGoods(md);
}
let gen = 0;

/** Mở #seoul hoặc #seoul-ten. */
export async function showSeoul(arg = '') {
  enter('practice');
  const my = ++gen;
  view().innerHTML = '<section class="band"><div class="wrap narrow"><p class="hint">Đang mở Seoul…</p></div></section>';
  try { await load(); } catch {
    if (my === gen) view().innerHTML = '<section class="band"><div class="wrap narrow"><p>Chưa tải được Seoul. Kiểm tra mạng rồi thử lại.</p></div></section>';
    return;
  }
  if (my !== gen) return;
  if (arg && arg !== 'ten') { location.hash = '#seoul'; return; }
  // Lần đầu: đặt tên trước khi sang Seoul.
  if (arg === 'ten' || (!state.world.day && !state.world.today)) return nameForm(!arg);
  town();
}

// ---- Đặt tên, chọn nhân vật

function nameForm(first) {
  const w = state.world;
  const look = l => `<label class="sw-look"><input type="radio" name="look" value="${l}"${w.look === l ? ' checked' : ''}>
    <svg viewBox="0 0 100 150" aria-hidden="true">${person(playerDef(l), 'vui')}</svg><span>${l === 'nu' ? 'Nữ' : 'Nam'}</span></label>`;
  view().innerHTML = `<section class="band"><div class="wrap narrow">
    <a class="back" href="${first ? '#practice' : '#seoul'}">‹ ${first ? 'Luyện tập' : 'Một năm ở Seoul'}</a>
    <h1>🏙️ ${first ? 'Sang Seoul làm việc' : 'Nhân vật của bạn'}</h1>
    ${first ? `<p class="lead">Bạn vừa nhận việc ở một công ty tại Seoul. Mỗi ngày thật là một ngày ở đây: tự đi lại trên phố, vào cửa hàng, gọi món, trả tiền, chào hỏi hàng xóm, tất cả bằng tiếng Hàn.</p>` : ''}
    <form class="sw-name" id="swName">
      <label>Tên của bạn (tiếng Việt)<input id="swVi" maxlength="20" autocomplete="off" value="${esc(w.vi)}"></label>
      <label>Tên viết bằng chữ Hàn (mọi người sẽ gọi bạn bằng tên này)<input id="swKo" lang="ko" maxlength="4" autocomplete="off" value="${esc(w.name)}"></label>
      <p class="hint">Gợi ý: ${NAMES.map(([vi, ko]) => `<button class="sw-pick" type="button" data-vi="${esc(vi)}" data-ko="${esc(ko)}">${esc(vi)} ${esc(ko)}</button>`).join(' ')}</p>
      <fieldset class="sw-looks"><legend>Nhân vật</legend>${look('nu')}${look('nam')}</fieldset>
      <p class="sw-err" id="swErr" role="alert"></p>
      <div class="acts"><button class="btn pri" type="submit">${first ? 'Sang Seoul ›' : 'Lưu'}</button></div>
    </form>
  </div></section>`;
  const $ = s => view().querySelector(s);
  view().querySelectorAll('.sw-pick').forEach(b => (b.onclick = () => { $('#swVi').value = b.dataset.vi; $('#swKo').value = b.dataset.ko; }));
  $('#swName').onsubmit = e => {
    e.preventDefault();
    const ko = cleanName($('#swKo').value), vi = cleanViName($('#swVi').value);
    if (!vi) { $('#swErr').textContent = 'Hãy nhập tên tiếng Việt.'; return; }
    if (!ko) { $('#swErr').textContent = 'Tên chữ Hàn gồm 1–4 chữ Hangul, vd. 란 (Lan), 민 (Minh). Chọn một gợi ý nếu chưa gõ được chữ Hàn.'; return; }
    saveWorld({ ...state.world, name: ko, vi, look: view().querySelector('input[name=look]:checked')?.value === 'nam' ? 'nam' : 'nu' });
    if (location.hash === '#seoul') town(); else location.hash = '#seoul';
  };
}

// ---- Khu phố (màn game toàn màn hình)

const SPEED = 150; // đơn vị bản đồ mỗi giây thật
const LATE_LINES = {
  ok: ['{tên} 씨, 좋은 아침이에요!', 'Chào buổi sáng, {tên-vi}!'],
  late: ['{tên} 씨, 내일은 일찍 오세요.', '{tên-vi}, mai nhớ đến sớm nhé.'],
};

const blockedAt = (loc, x, y) => !Number.isFinite(x) || !Number.isFinite(y) || blocked(MAP[loc], x, y);

function town() {
  const date = today0(), weekend = isWeekend(date), ctx = worldCtx();
  const sceneOf = id => scenes.find(s => s.id === id);
  const open = id => { const s = sceneOf(id); return !!s && sceneOpen(s, ctx); };
  const shop = goods['tien-loi'] || [], menu = goods['ca-phe'] || [];
  const goodVi = Object.fromEntries([...shop, ...menu].map(g => [g.ko, g.vi]));
  const won = n => `${n.toLocaleString('de-DE')}원`;

  let fresh = false;
  if (state.world.today?.date !== date) {
    fresh = state.world.date !== date;
    saveWorld(startDay(state.world, date, shoppingList(shop, date)));
  }
  // Buổi sáng đang chơi: sửa tại chỗ rồi ghi bằng save().
  const T = { ...state.world.today, did: { ...state.world.today.did } };
  if (!MAP[T.loc]) T.loc = 'pho';
  if (blockedAt(T.loc, T.x, T.y)) [T.x, T.y] = MAP[T.loc].start;
  const save = (w = state.world) => saveWorld({ ...w, today: { ...T, bag: [...T.bag], did: { ...T.did } } });
  const fills = (extra = {}) => ({ ...nameFills(state.world.name, state.world.vi), ...extra });
  const me = playerDef(state.world.look);
  const tasks = () => morningTasks(T, { chao: open('thang-may'), mua: open('tien-loi'), cafe: open('ca-phe') }, weekend, goodVi);

  view().innerHTML = `<div class="sw-game" id="swGame">
    <svg class="sw-svg" id="swSvg" role="img" aria-label="Khu phố ở Seoul">
      <g id="swCam"><g id="swFloor"></g><g id="swBack"></g><g id="swMe"></g><g id="swFront"></g><g id="swMark"></g></g>
    </svg>
    <div class="sw-bubs" id="swBubs" aria-live="polite"></div>
    <div class="sw-hud" id="swHud">
      <a class="sw-hb" href="#practice" aria-label="Thoát, về Luyện tập">‹</a>
      <span class="sw-clock" id="swClock"></span>
      <span class="sw-cash" id="swCash"></span>
      <button class="sw-hb" type="button" id="swTasksBtn" aria-label="Việc sáng nay">📋<b class="sw-badge" id="swBadge"></b></button>
      <a class="sw-hb" href="#seoul-ten" aria-label="Đổi tên, nhân vật">⚙️</a>
    </div>
    <div class="sw-ctl" id="swCtl">
      <div class="sw-pad">
        <button class="sw-arrow up" type="button" data-d="0,-1" aria-label="Đi lên">▲</button>
        <button class="sw-arrow left" type="button" data-d="-1,0" aria-label="Đi sang trái">◀</button>
        <button class="sw-arrow down" type="button" data-d="0,1" aria-label="Đi xuống">▼</button>
        <button class="sw-arrow right" type="button" data-d="1,0" aria-label="Đi sang phải">▶</button>
      </div>
      <button class="sw-a" type="button" id="swAct"></button>
    </div>
    <div class="sw-sheet" id="swSheet" hidden></div>
    <div class="sw-shade" id="swShade" hidden></div>
    <aside class="sw-drawer" id="swDrawer" aria-label="Việc sáng nay" hidden></aside>
  </div>`;
  const $ = s => view().querySelector(s);
  const game = $('#swGame'), svg = $('#swSvg'), cam = $('#swCam'), sheet = $('#swSheet'), drawer = $('#swDrawer'), bubs = $('#swBubs');
  document.body.classList.add('sw-lock');

  // ---- Trạng thái chơi
  let x = T.x, y = T.y, dir = 'down', frame = 0, path = [], pending = null, raf = 0, last = 0;
  const keys = new Set(), pads = new Set();
  let locked = T.end, stopTalk = null, near = null, buzzed = true, sheetMode = '';
  // Khung nhìn (đơn vị bản đồ), tỉ lệ đơn vị/px, phần bị thanh trên và nút/hộp dưới che.
  const vw = { w: 360, h: 640, top: 0, bottom: 0 };
  let scale = 1;
  const t0 = Date.now();
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };

  const map = () => MAP[T.loc];
  // Người trên phố chỉ xuất hiện khi cảnh của họ đã mở; vùng chạm của người = quanh hình người.
  const spots = () => map().spots.filter(s => s.kind !== 'npc' || T.loc !== 'pho' || open(s.scene))
    .map(s => (s.hit || !s.pos ? s : { ...s, hit: [s.pos[0] - 22, s.pos[1] - 80, 44, 84] }));
  const closed = () => new Set(['tien-loi', 'ca-phe'].filter(id => !open(id)));

  // ---- Cỡ khung nhìn: rộng 360 đơn vị (màn rộng thì cao ít nhất 320), theo cỡ màn hình thật.
  const fit = () => {
    const vv = window.visualViewport;
    // Bàn phím ảo trên điện thoại thu nhỏ phần nhìn thấy: game co theo để ô gõ không bị che.
    if (vv) { game.style.height = `${vv.height}px`; game.style.top = `${vv.offsetTop}px`; }
    const W = game.clientWidth || 360, H = game.clientHeight || 640;
    vw.w = 360; vw.h = (360 * H) / W;
    if (vw.h < 320) { vw.h = 320; vw.w = (320 * W) / H; }
    scale = vw.w / W;
    svg.setAttribute('viewBox', `0 0 ${vw.w.toFixed(1)} ${vw.h.toFixed(1)}`);
    vw.top = $('#swHud').offsetHeight * scale;
    const low = sheet.hidden ? $('#swCtl') : sheet;
    vw.bottom = (H - low.getBoundingClientRect().top + game.getBoundingClientRect().top) * scale;
    if (raf === 0) drawMe();
  };
  const ro = new ResizeObserver(fit);
  ro.observe(game);
  ro.observe(sheet);
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);

  onLeave(() => {
    cancelAnimationFrame(raf); stopTalk?.(); for (const t of timers) clearTimeout(t);
    ro.disconnect();
    window.visualViewport?.removeEventListener('resize', fit);
    window.visualViewport?.removeEventListener('scroll', fit);
    document.removeEventListener('keydown', keyDown); document.removeEventListener('keyup', keyUp); window.removeEventListener('blur', release);
    document.body.classList.remove('sw-lock');
    T.x = x; T.y = y; save();
    logPlay((Date.now() - t0) / 1000);
  });

  // ---- Thanh trên
  const drawHud = () => {
    const c = $('#swClock');
    c.textContent = `🕗 ${clockText(T.t)}`;
    c.classList.toggle('late', !weekend && T.t > TRAIN);
    $('#swCash').textContent = `💰 ${won(cashTotal(state.world.cash))}`;
    const left = tasks().filter(t => !t.done).length;
    $('#swBadge').textContent = left || '';
  };
  const addTime = n => { T.t += n; drawHud(); };

  // ---- Vẽ khung cảnh. Đồ vật và người khác xếp theo y; chia hai lớp trước/sau nhân vật, chỉ vẽ lại khi nhân vật
  // đi qua mép một vật.
  let props = [], items = [], split = -1;
  const drawPlace = (mood = {}) => {
    const art = mapArt(T.loc, map(), { closed: closed(), cup: T.cup });
    $('#swFloor').innerHTML = art.floor;
    game.dataset.loc = T.loc;
    props = art.props;
    drawNpcs(mood);
  };
  const drawNpcs = (mood = {}) => {
    const npcs = spots().filter(s => s.kind === 'npc');
    items = [...props, ...npcs.map(s => ({ y: s.pos[1], svg: walker(s.id, s.pos[0], s.pos[1], { mood: mood[s.id] || 'bt' }) }))].sort((a, b) => a.y - b.y);
    split = -1;
    // 💬 trên đầu người chưa nói chuyện hôm nay, 🔔 khi có đồ chờ lấy.
    const marks = npcs.filter(s => !T.did[s.scene]).map(s => [s.pos[0], s.pos[1] - 82, '💬']);
    if (T.loc === 'ca-phe' && T.cup === 1) marks.push([318, 40, '🔔']);
    $('#swMark').innerHTML = marks.map(([mx, my, ic]) => `<text class="sw-bob" x="${mx}" y="${my}" font-size="18" text-anchor="middle">${ic}</text>`).join('');
    layers();
  };
  const layers = () => {
    let k = items.findIndex(it => it.y > y);
    if (k < 0) k = items.length;
    if (k === split) return;
    split = k;
    $('#swBack').innerHTML = items.slice(0, k).map(it => it.svg).join('');
    $('#swFront').innerHTML = items.slice(k).map(it => it.svg).join('');
  };
  let camXY = [0, 0];
  const drawMe = () => {
    $('#swMe').innerHTML = walker(me, x, y, { frame, dir });
    camXY = cameraAt(x, y, map(), vw);
    cam.setAttribute('transform', `translate(${(-camXY[0]).toFixed(1)} ${(-camXY[1]).toFixed(1)})`);
    layers();
    placeBubbles();
  };

  // ---- Bong bóng lời nói trong khung cảnh (gắn với một điểm trên bản đồ)
  const bubbles = new Set();
  const placeBubbles = () => {
    for (const b of bubbles) {
      const sx = (b.wx - camXY[0]) / scale, sy = (b.wy - camXY[1]) / scale;
      const half = b.el.offsetWidth / 2, W = game.clientWidth;
      const left = Math.max(8 + half, Math.min(W - 8 - half, sx));
      b.el.style.left = `${left}px`;
      b.el.style.top = `${sy}px`;
      b.el.style.setProperty('--tail', `${sx - left}px`);
    }
  };
  // Mỗi người chỉ một bong bóng: câu mới thay câu cũ.
  const bubble = (who, wx, wy, html, { cls = '', ms = 2600 } = {}) => {
    for (const b of bubbles) if (b.who === who) { bubbles.delete(b); b.el.remove(); }
    const el = document.createElement('div');
    el.className = `sw-bub ${cls}`;
    el.innerHTML = html;
    bubs.append(el);
    const b = { who, el, wx, wy };
    bubbles.add(b);
    placeBubbles();
    later(() => { if (bubbles.delete(b)) el.remove(); }, ms);
  };
  const clearBubbles = () => { for (const b of bubbles) b.el.remove(); bubbles.clear(); };
  const npcSay = (who, ko) => {
    const s = spots().find(p => p.id === who);
    if (s?.pos) bubble(who, s.pos[0], s.pos[1] - 76, `<span class="gm-ko">${esc(ko)}</span>`, { ms: 3200 });
    say(ko);
  };
  const meSay = (ko, bad) => bubble('me', x, y - 76, `<span class="gm-ko">${esc(ko)}</span>`, { cls: bad ? 'me bad' : 'me', ms: bad ? 2000 : 1600 });

  // ---- Nút hành động theo chỗ đang đứng
  const actName = s => {
    if (!s) return '';
    if (s.kind === 'door') return s.to === 'pho' ? 'Ra phố' : s.to === 'ga' ? 'Xuống ga' : s.to === 'nha' ? 'Về nhà' : `Vào ${s.vi.toLowerCase()}`;
    if (s.kind === 'npc') return T.loc === 'tien-loi' ? 'Tính tiền' : 'Nói chuyện';
    if (s.kind === 'shelf') return `Xem ${s.vi.toLowerCase()}`;
    if (s.kind === 'look') return 'Đọc menu';
    return 'Lấy đồ';
  };
  const drawAct = () => {
    const b = $('#swAct'), name = actName(near);
    b.textContent = T.end ? 'Hết buổi' : name || '•';
    b.disabled = locked || !near;
    b.setAttribute('aria-label', name || 'Chưa đứng gần chỗ nào');
  };
  const updateNear = () => {
    const n = locked ? null : spotNear(spots(), x, y);
    if (n?.id !== near?.id) { near = n; drawAct(); } else near = n;
  };

  // ---- Đi lại: giữ nút/phím thì đi theo hướng (trượt theo tường), chạm khung cảnh thì tự tìm đường.
  const heldDir = () => {
    let dx = 0, dy = 0;
    for (const d of [...keys, ...pads]) { const [a, b] = d.split(',').map(Number); dx += a; dy += b; }
    return [Math.sign(dx), Math.sign(dy)];
  };
  const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
  function tick(ts) {
    raf = 0;
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0;
    last = ts;
    const [hx, hy] = locked ? [0, 0] : heldDir();
    const step = SPEED * dt;
    let moved = 0;
    if (hx || hy) {
      path = []; pending = null;
      const k = hx && hy ? Math.SQRT1_2 : 1;
      const [nx, ny] = slide(map(), x, y, hx * step * k, hy * step * k);
      dir = dirOf(hx, hy);
      moved = Math.hypot(nx - x, ny - y);
      x = nx; y = ny;
    } else if (path.length && !locked && dt) {
      const [nx, ny, arrived] = stepTo([x, y], path[0], step);
      if (nx !== x || ny !== y) dir = dirOf(nx - x, ny - y);
      moved = Math.hypot(nx - x, ny - y);
      x = nx; y = ny;
      if (arrived) path.shift();
    }
    if (moved) { frame += dt * 14; addTime(moved / WALK); }
    const moving = !locked && (hx || hy || path.length > 0);
    if (!moving) frame = 0;
    drawMe();
    updateNear();
    if (moving) raf = requestAnimationFrame(tick);
    else {
      T.x = x; T.y = y;
      if (pending) { const s = pending; pending = null; if (Math.hypot(s.at[0] - x, s.at[1] - y) <= 34) doSpot(s); }
    }
  }
  const startWalk = () => { if (sheetMode && sheetMode !== 'talk' && sheetMode !== 'end') closeSheet(); closeDrawer(); };
  const walkTo = (to, spot = null) => {
    if (locked) return;
    startWalk();
    path = findPath(map(), [x, y], to);
    pending = spot;
    if (!path.length && spot) { pending = null; doSpot(spot); return; }
    wake();
  };

  svg.addEventListener('click', e => {
    if (locked) return;
    const r = svg.getBoundingClientRect();
    const wx = camXY[0] + (e.clientX - r.left) * scale, wy = camXY[1] + (e.clientY - r.top) * scale;
    // Chạm vào cửa, người, kệ thì đi tới chỗ đứng trước nó rồi làm luôn; chạm chỗ khác thì đi tới đó.
    const s = spotAt(spots(), wx, wy);
    if (s) {
      if (Math.hypot(s.at[0] - x, s.at[1] - y) <= 30) { startWalk(); doSpot(s); } else walkTo(s.at, s);
    } else walkTo([wx, wy]);
  });
  view().querySelectorAll('.sw-arrow').forEach(el => {
    const d = el.dataset.d;
    const on = e => { e.preventDefault(); if (locked) return; startWalk(); pads.add(d); wake(); };
    const off = () => pads.delete(d);
    el.addEventListener('pointerdown', on);
    for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) el.addEventListener(ev, off);
    el.addEventListener('contextmenu', e => e.preventDefault());
  });
  $('#swAct').onclick = () => { if (near && !locked) doSpot(near); };
  const KEYS = { ArrowUp: '0,-1', ArrowDown: '0,1', ArrowLeft: '-1,0', ArrowRight: '1,0', w: '0,-1', s: '0,1', a: '-1,0', d: '1,0' };
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  function keyDown(e) {
    // Esc đóng menu việc, hoặc hộp kệ/menu/xác nhận (hội thoại và tổng kết phải bấm nút trong hộp).
    if (e.key === 'Escape') {
      if (!drawer.hidden) closeDrawer();
      else if (['shelf', 'menu', 'confirm'].includes(sheetMode)) closeSheet();
      return;
    }
    if (typing(e) || locked) return;
    const d = KEYS[e.key];
    if (d) { e.preventDefault(); startWalk(); keys.add(d); wake(); }
    else if ((e.key === 'Enter' || e.key === ' ') && near && e.target === document.body) { e.preventDefault(); doSpot(near); }
  }
  function keyUp(e) { const d = KEYS[e.key]; if (d) keys.delete(d); }
  // Rời cửa sổ khi đang giữ phím/nút thì không nhận được keyup: thả hết để nhân vật không tự đi mãi.
  const release = () => { keys.clear(); pads.clear(); };
  document.addEventListener('keydown', keyDown);
  document.addEventListener('keyup', keyUp);
  window.addEventListener('blur', release);

  // ---- Hộp nổi dưới khung cảnh (hội thoại, kệ hàng, menu, trả tiền, tổng kết) và menu việc bên phải
  sheet.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) say(b.dataset.say); });
  function openSheet(mode, html) {
    sheetMode = mode;
    sheet.hidden = false;
    sheet.innerHTML = html;
    sheet.scrollTop = 0;
    $('#swCtl').hidden = true;
    fit();
    return sheet;
  }
  function closeSheet() {
    sheetMode = '';
    sheet.hidden = true;
    sheet.innerHTML = '';
    $('#swCtl').hidden = false;
    fit();
  }
  const closeBtn = '<button class="sw-x" type="button" data-close aria-label="Đóng">✕</button>';
  sheet.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });

  const bagHtml = () => (T.loc === 'tien-loi' ? `<p class="sw-bag">🧺 Giỏ: ${T.bag.length ? T.bag.map(k => `<b class="gm-ko">${esc(k)}</b>`).join(', ') : 'trống'}</p>` : '');
  function drawDrawer() {
    drawer.innerHTML = `<div class="sw-dhead"><h2>📋 Việc sáng nay</h2><button class="sw-x" type="button" id="swDClose" aria-label="Đóng">✕</button></div>
      <p class="sw-dsub">${esc(dayName(date))} · ngày ${state.world.day} ở Seoul</p>
      ${fresh && T.t === START ? `<p class="sw-tip ok">💰 Ngày mới ở Seoul: ví được nạp ${won(cashTotal(DAILY_CASH))}.</p>` : ''}
      ${T.t === START && !T.end ? `<p class="sw-tip ok">${weekend ? 'Cuối tuần rồi! Đi dạo phố, mua đồ, uống cà phê rồi về nhà.' : `Chào buổi sáng, ${esc(state.world.vi)}! Làm các việc dưới đây rồi xuống ga trước ${clockText(TRAIN)}.`}</p>` : ''}
      <ul class="sw-tasks">${tasks().map(t => `<li class="${t.done ? 'done' : ''}">${t.done ? '✅' : '⬜'} ${esc(t.vi)}</li>`).join('')}</ul>
      ${bagHtml()}
      <p class="hint">Chạm vào cửa, người hay kệ hàng để tự đi tới đó, hoặc giữ ▲▼◀▶ (máy tính: phím mũi tên). Đứng gần chỗ nào thì nút tròn hiện việc làm được. Mỗi việc tốn vài phút trong game.</p>`;
    $('#swDClose').onclick = closeDrawer;
  }
  function openDrawer() { drawDrawer(); drawer.hidden = false; $('#swShade').hidden = false; }
  function closeDrawer() { drawer.hidden = true; $('#swShade').hidden = true; }
  $('#swTasksBtn').onclick = () => (drawer.hidden ? openDrawer() : closeDrawer());
  $('#swShade').onclick = closeDrawer;
  const refresh = () => { drawHud(); if (!drawer.hidden) drawDrawer(); };

  function shelfPanel(s) {
    const items = shop.filter(g => g.shelf === s.shelf);
    openSheet('shelf', `<div class="sw-shead"><h2 class="sw-h">${esc(s.vi)}</h2>${closeBtn}</div>
      <div class="sw-goods">${items.map(g => `<button class="sw-good${T.bag.includes(g.ko) ? ' on' : ''}" type="button" data-ko="${esc(g.ko)}" aria-pressed="${T.bag.includes(g.ko)}">
        <span class="gm-ko">${esc(g.ko)}</span><small>${won(g.price)}</small></button>`).join('')}</div>
      ${bagHtml()}
      <p class="hint">Chạm để bỏ vào giỏ hoặc lấy ra. Đọc nhãn chữ Hàn để tìm đúng món trong danh sách 📋, rồi ra quầy 계산대 tính tiền.</p>`);
    sheet.querySelectorAll('.sw-good').forEach(b => (b.onclick = () => {
      const k = b.dataset.ko;
      T.bag = T.bag.includes(k) ? T.bag.filter(v => v !== k) : [...T.bag, k];
      if (T.bag.includes(k)) { say(k); addTime(COST.pick); }
      save();
      shelfPanel(s);
    }));
  }

  function menuPanel() {
    openSheet('menu', `<div class="sw-shead"><h2 class="sw-h">메뉴 · Menu</h2>${closeBtn}</div>
      <ul class="sw-menu">${menu.map(g => `<li><button class="ko" type="button" data-say="${esc(g.ko)}">${esc(g.ko)}</button><span>${won(g.price)}</span></li>`).join('')}</ul>
      <p class="hint">Chạm tên món để nghe. Gọi món ở quầy 주문하는 곳.</p>`);
  }

  // ---- Làm việc ở một điểm
  function doSpot(s) {
    if (locked) return;
    path = []; pending = null; keys.clear(); pads.clear();
    if (s.kind !== 'door') dir = 'up';
    drawMe();
    if (s.kind === 'door') return door(s);
    if (s.kind === 'shelf') return shelfPanel(s);
    if (s.kind === 'look') return menuPanel();
    if (s.kind === 'pickup') return pickup();
    if (s.kind === 'npc') return npc(s);
  }

  function door(s) {
    if (s.to === 'nha') {
      if (weekend) return finishDay();
      return toast('Sáng nay phải đi làm! Lối xuống ga ở bên kia đường.');
    }
    if (s.to === 'ga') {
      if (weekend) return toast('Cuối tuần không đi làm. Đi chơi bằng tàu sẽ có ở bản sau.');
      const left = tasks().filter(t => !t.done && t.id !== 'ga');
      if (left.length) {
        openSheet('confirm', `<p class="sw-tip warn">Còn ${left.length} việc chưa làm: ${left.map(t => esc(t.vi.toLowerCase())).join('; ')}. Vẫn xuống ga đi làm?</p>
          <div class="acts"><button class="btn pri" type="button" id="swGo">Xuống ga</button><button class="btn" type="button" data-close>Ở lại</button></div>`);
        $('#swGo').onclick = () => { closeSheet(); finishDay(); };
        return;
      }
      return finishDay();
    }
    if (s.scene && !open(s.scene)) return toast(`${s.vi}: ${sceneLock(sceneOf(s.scene), ctx)}`);
    const from = T.loc;
    T.loc = s.to;
    // Vào trong: đứng ở cửa; ra phố: đứng trước cửa của nơi vừa ra.
    [x, y] = s.to === 'pho' ? MAP.pho.spots.find(d => d.to === from).at : MAP[s.to].start;
    T.x = x; T.y = y;
    dir = s.to === 'pho' ? 'down' : 'up';
    addTime(0.5);
    save();
    clearBubbles();
    drawPlace();
    drawMe();
    near = null;
    updateNear();
    drawAct();
    if (s.to === 'tien-loi') npcSay('nv-tien-loi', '어서 오세요!');
    else if (s.to === 'ca-phe') npcSay('nv-cafe', '어서 오세요. 카페 봄입니다!');
  }

  function npc(s) {
    const sc = sceneOf(s.scene);
    if (T.loc === 'tien-loi') {
      if (!T.bag.length) return npcSay(s.id, '천천히 보세요.');
      const total = T.bag.reduce((n, k) => n + (shop.find(g => g.ko === k)?.price || 0), 0);
      return startTalk(sc, { 'hàng': listKo(T.bag), 'hàng-vi': T.bag.map(k => goodVi[k] || k).join(', '), 'giá': sino(total), 'giá-số': total.toLocaleString('de-DE') }, total, checkoutDone);
    }
    if (T.loc === 'ca-phe') {
      if (T.cup) return T.cup === 1 ? npcSay(s.id, '진동벨이 울리면 픽업대로 오세요.') : npcSay(s.id, '맛있게 드세요!');
      const total = menu.find(g => g.ko === '아이스 아메리카노')?.price || 4500;
      return startTalk(sc, { 'giá': sino(total), 'giá-số': total.toLocaleString('de-DE') }, total, cafeDone);
    }
    // Người trên phố: nói chuyện một lần mỗi sáng, sau đó chỉ chào lại.
    if (T.did[s.scene]) return npcSay(s.id, fillScene(sc, fills()).steps.filter(st => st.type === 'say').at(-1).ko);
    startTalk(sc, {}, 0, () => { if (s.scene === 'thang-may') T.did.chao = true; });
  }

  function pickup() {
    if (T.cup === 0) return toast('Chưa gọi món. Gọi ở quầy 주문하는 곳 trước.');
    if (T.cup === 2) return toast('Bạn đã lấy cà phê rồi.');
    if (!buzzed) return toast('Chuông chưa rung, chờ một chút.');
    T.cup = 2;
    T.did.cafe = true;
    addTime(COST.talk);
    points(5);
    save();
    drawPlace();
    refresh();
    npcSay('nv-cafe', '주문하신 아이스 아메리카노 나왔습니다!');
    toast('☕ Đã lấy americano đá! +5 điểm');
  }

  const points = n => { if (n > 0) { T.pts += n; const up = gainPoints(n); if (up) toast(`🎉 Lên hạng: ${up.icon} ${up.name}`); } };

  // ---- Hội thoại
  function startTalk(sc, extra, total, after) {
    locked = true; path = []; keys.clear(); pads.clear();
    closeDrawer();
    clearBubbles();
    drawAct();
    const filled = fillScene(sc, fills(extra));
    const npcId = sc.npc;
    addTime(COST.talk);
    openSheet('talk', '<div class="sw-talkbox"></div>');
    stopTalk = talk(sheet.firstElementChild, filled, {
      mode: modeFor(state.world.m[sc.id] || 0, canListen()),
      onMood: m => drawNpcs({ [npcId]: m }),
      onTime: addTime,
      onReply: meSay,
      // Trả xong thì ghi ngay (xoá giỏ, chờ cà phê…), để rời màn hình giữa chừng không bị tính tiền lần nữa.
      onAct: (act, el, done) => payBox(el, total, npcId, r => { after?.(r); save(); refresh(); }, done, cancelTalk),
      onEnd: res => endTalk(sc, res, () => { if (!total) after?.(); }),
    });
  }
  function cancelTalk() {
    stopTalk?.(); stopTalk = null;
    locked = false;
    closeSheet();
    drawNpcs();
    updateNear();
    drawAct();
  }
  function endTalk(sc, res, after) {
    stopTalk = null;
    const d = relChange(res);
    const before = state.world.m[sc.id] || 0;
    T.did[sc.id] = true;
    after();
    save(finishScene(state.world, sc, { first: res.first, total: res.total, rel: { [sc.npc]: d }, easy: res.easy }));
    const after2 = state.world.m[sc.id] || 0;
    const pts = scenePoints(res, res.easy ? 'chon' : res.mode);
    points(pts);
    refresh();
    const missed = res.missed.filter(Boolean);
    if (missed.length) reviewWrong(missed.map(r => ({ ko: r.ko.replace(/[.!?]$/, ''), vi: r.vi })), 'Seoul');
    const p = PEOPLE[sc.npc];
    drawNpcs({ [sc.npc]: d >= 0 ? 'vui' : 'bt' });
    openSheet('summary', `<div class="sw-end">
      <p><b>${res.first}/${res.total}</b> câu đáp ngay · +${pts} điểm</p>
      <p>${esc(p.name)}: ${d > 0 ? '❤️ thân hơn' : d < 0 ? '💔 hơi phật ý vì cách nói' : 'không đổi'}${after2 > before ? ' · ⭐ Thạo hơn, lần sau khó hơn một bậc' : after2 < before ? ' · lần sau dễ hơn một bậc' : ''}</p>
      ${missed.length ? `<ul class="gm-miss">${missed.map(r => `<li><button class="ko" type="button" data-say="${esc(r.ko)}">${esc(r.ko)}</button> <span>${esc(r.vi)}</span></li>`).join('')}</ul><p class="hint">Câu nên nhớ đã vào Flashcard.</p>` : ''}
      <div class="acts"><button class="btn pri" type="button" id="swOn">Đi tiếp ›</button></div></div>`);
    $('#swOn').onclick = () => { locked = false; closeSheet(); drawNpcs(); updateNear(); drawAct(); };
  }

  function checkoutDone() {
    const { missing, extra } = checkBag(T.list, T.bag);
    const ok = T.list.length - missing.length;
    if (!missing.length) T.did.mua = true;
    points(ok * 5);
    const wrong = [...missing, ...extra].map(k => ({ ko: k, vi: goodVi[k] || '' })).filter(c => c.vi);
    if (wrong.length) reviewWrong(wrong, 'Seoul');
    if (missing.length) toast(`Còn thiếu: ${missing.map(k => goodVi[k]?.toLowerCase() || k).join(', ')}. Tìm thêm trên kệ nhé.`);
    T.bag = [];
  }
  function cafeDone() {
    T.cup = 1;
    buzzed = false;
    addTime(COST.wait);
    later(() => {
      buzzed = true;
      navigator.vibrate?.(200);
      toast('📳 진동벨이 울려요! Ra quầy 픽업 lấy cà phê.');
      if (T.loc === 'ca-phe') drawNpcs();
    }, 2500);
    drawPlace();
  }

  // ---- Trả tiền mặt
  function payBox(el, total, who, onPaid, done, cancel) {
    const given = {};
    const cash = () => state.world.cash;
    const draw = (msg = '') => {
      const sum = cashTotal(given);
      el.innerHTML = `<div class="sw-pay">
        <p class="sw-want">💵 Tự đếm tiền đưa cho nhân viên (bấm câu ở trên để nghe lại giá).</p>
        <div class="sw-wallet">${DENOMS.filter(d => cash()[d]).map(d => {
          const left = (cash()[d] || 0) - (given[d] || 0);
          return `<button class="sw-money ${BILL(d) ? 'bill' : 'coin'} m${d}" type="button" data-d="${d}"${left ? '' : ' disabled'} aria-label="Đưa ${d.toLocaleString('de-DE')} won, còn ${left}">${d.toLocaleString('de-DE')}<small>×${left}</small></button>`;
        }).join('')}</div>
        <p class="sw-tray">Đang đưa: <b>${won(sum)}</b>${sum ? ' <button class="sw-easy" type="button" id="swBack">Lấy lại</button>' : ''}</p>
        ${msg}
        <div class="acts"><button class="btn pri" type="button" id="swGive"${sum ? '' : ' disabled'}>Đưa tiền ›</button>${cashTotal(cash()) < total ? '<button class="btn" type="button" id="swQuit">Không đủ tiền, thôi không mua</button>' : ''}</div>
      </div>`;
      el.querySelectorAll('[data-d]').forEach(b => (b.onclick = () => { const d = +b.dataset.d; given[d] = (given[d] || 0) + 1; draw(); }));
      el.querySelector('#swBack')?.addEventListener('click', () => { for (const d of DENOMS) delete given[d]; draw(); });
      el.querySelector('#swQuit')?.addEventListener('click', cancel);
      el.querySelector('#swGive').onclick = give;
    };
    const give = () => {
      const r = pay(cash(), given, total);
      if (!r.ok) {
        addTime(COST.retry);
        const ko = `${sino(r.short)} 원 더 주세요.`;
        npcSay(who, ko);
        return draw(`<p class="sw-tip bad"><span class="gm-ko">${esc(ko)}</span> Còn thiếu ${won(r.short)}.</p>`);
      }
      addTime(COST.pay);
      saveWorld({ ...state.world, cash: r.cash });
      onPaid(r);
      drawHud();
      points(r.exact ? 10 : r.waste ? 0 : 5);
      const ko = r.change ? `거스름돈 ${sino(r.change)} 원이에요.` : '네, 딱 맞네요. 감사합니다.';
      const vi = r.change ? `Tiền thối ${won(r.change)}.` : 'Vâng, vừa đủ ạ. Cảm ơn.';
      npcSay(who, ko);
      el.innerHTML = `<p class="sw-tip ok"><span class="gm-ko">${esc(ko)}</span><br>${esc(vi)}</p>
        ${r.waste ? `<p class="sw-tip warn">💡 Đưa thừa tờ không cần thiết: chỉ cần ${won(total)}. Đưa vừa đủ hoặc gần đủ được nhiều điểm hơn.</p>` : r.exact ? '<p class="sw-tip ok">✓ Đưa vừa đủ tiền! +10 điểm</p>' : ''}
        <div class="acts"><button class="btn pri" type="button" id="swPaid">Tiếp ›</button></div>`;
      el.querySelector('#swPaid').onclick = done;
    };
    draw();
  }

  // ---- Hết buổi sáng
  function finishDay() {
    if (T.end) return;
    T.end = true;
    locked = true;
    path = []; keys.clear(); pads.clear();
    const late = weekend ? 0 : Math.max(0, Math.round(T.t - TRAIN));
    if (!weekend) {
      T.did.ga = !late;
      if (!late) points(20);
    } else T.did.ve = true;
    save(late ? bumpRel(state.world, { 'truong-phong': -1 }) : state.world);
    showEnd();
  }
  function showEnd() {
    locked = true;
    closeDrawer();
    drawAct();
    drawHud();
    const late = weekend ? 0 : Math.max(0, Math.round(T.t - TRAIN));
    const done = tasks().filter(t => t.done).length;
    const [ko, vi] = (late ? LATE_LINES.late : LATE_LINES.ok).map(t => fillText(t, fills()));
    openSheet('end', `<div class="sw-end">
      <h2 class="sw-h">${weekend ? '🏠 Về nhà nghỉ cuối tuần' : '🚇 Lên tàu đi làm'}</h2>
      <p>${done}/${tasks().length} việc · ${clockText(T.t)} · +${T.pts} điểm sáng nay</p>
      ${weekend ? '' : `<p>${late ? `⏰ Bạn tới công ty muộn ${late} phút.` : '✅ Bạn tới công ty đúng giờ (+20 điểm).'}</p>
        <div class="tk-line"><small>${esc(PEOPLE['truong-phong'].name)}</small> <button class="sw-ko" type="button" data-say="${esc(ko)}">${esc(ko)} <span aria-hidden="true">🔊</span></button><details><summary>Nghĩa</summary>${esc(vi)}</details></div>`}
      <ul class="sw-tasks">${tasks().map(t => `<li class="${t.done ? 'done' : ''}">${t.done ? '✅' : '⬜'} ${esc(t.vi)}</li>`).join('')}</ul>
      <p class="hint">Ở công ty, ăn trưa, buổi tối sẽ có ở bản sau. Mai (ngày thật) quay lại để sống tiếp ngày ${state.world.day + 1} ở Seoul.</p>
      <div class="acts"><button class="btn" type="button" id="swAgain">Chơi lại sáng nay</button><a class="btn pri" href="#practice">Về Luyện tập</a></div>
    </div>`);
    if (!weekend) say(ko);
    $('#swAgain').onclick = () => {
      saveWorld(replayDay(state.world, shoppingList(shop, date)));
      town();
    };
  }

  // ---- Bắt đầu
  drawHud();
  drawPlace();
  fit();
  drawMe();
  updateNear();
  drawAct();
  if (T.end) showEnd();
  else if (T.t === START) openDrawer();
}
