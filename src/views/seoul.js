// "Một năm ở Seoul" (#seoul: khu phố đi lại được; #seoul-ten: đặt tên, chọn nhân vật).
// Logic ở src/lib/world.js (cảnh, tiến độ) và src/lib/town.js (bản đồ, đồng hồ, ví); hình ở src/ui/seoul-art.js;
// hội thoại ở src/ui/talk.js; cảnh và hàng ở content/the-gioi/*.md (tải riêng ở lần đầu).
import { esc } from '../lib/util.js';
import {
  parseScenes, sceneOpen, sceneLock, finishScene, modeFor, relChange, scenePoints, fillScene, fillText, nameFills,
  startDay, replayDay, endMorning, bumpRel, upcomingScenes, pickScene, dayTasks, talkScene, onDay, markSeen, parseGreets, greetFor, weekday, SLOTS, isWeekend, dayName, seasonOf, SEASON_NAMES, cleanName, cleanViName, NAMES,
} from '../lib/world.js';
import {
  MAP, blocked, findPath, slide, stepTo, spotNear, spotAt, thingAt, cameraAt, dirOf, clockText, START, WORK, LUNCH, OFF, MIDNIGHT, COST, WALK, slotAt, present, workUntil,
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

let scenes = null, goods = null, greets = {};
async function load() {
  if (scenes) return;
  const md = await worldMarkdown();
  scenes = parseScenes(md);
  goods = parseGoods(md);
  greets = parseGreets(md);
}
// Bộ vẽ 3D (three.js) tải riêng, chỉ khi mở Seoul. Không tải được (mất mạng lần đầu) hoặc quá lâu thì chơi bằng hình SVG.
let art3d = null;
const load3d = () => Promise.race([
  import('../ui/seoul-3d.js').then(m => { art3d = m; }).catch(() => {}),
  new Promise(r => { setTimeout(r, 6000); }),
]);
let gen = 0;

/** Mở #seoul hoặc #seoul-ten. */
export async function showSeoul(arg = '') {
  enter('practice');
  const my = ++gen;
  view().innerHTML = '<section class="band"><div class="wrap narrow"><p class="hint">Đang mở Seoul…</p></div></section>';
  try { await Promise.all([load(), load3d()]); } catch {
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
// Việc tìm biển hiệu cho người học Nhập môn: mở sau buổi patchim (11), mỗi sáng tìm 2 biển.
const SIGN_AFTER = 11, SIGN_N = 2;
const LATE_LINES = {
  ok: ['{tên} 씨, 좋은 아침이에요!', 'Chào buổi sáng, {tên-vi}!'],
  late: ['{tên} 씨, 내일은 일찍 오세요.', '{tên-vi}, mai nhớ đến sớm nhé.'],
};

const blockedAt = (loc, x, y) => !Number.isFinite(x) || !Number.isFinite(y) || blocked(MAP[loc], x, y);

function town() {
  const date = today0(), weekend = isWeekend(date), ctx = worldCtx();
  const season = seasonOf(date), seasonName = SEASON_NAMES[season];
  // Người học Nhập môn gặp bản rút gọn của cảnh (nếu có), mua món tên từ mượn và có thêm việc tìm biển hiệu.
  const level = Number(String(ctx.level).replace('cap-', '')) || 0;
  const sceneOf = id => pickScene(scenes, id, ctx);
  const sceneToday = s => s && onDay(s, weekend);
  const open = id => { const s = sceneOf(id); return !!s && sceneToday(s) && sceneOpen(s, ctx); };
  const shop = goods['tien-loi'] || [], menu = goods['ca-phe'] || [];
  const listFrom = level < 1 ? shop.filter(g => g.loan) : shop;
  const signs = MAP.pho.spots.filter(s => s.kind === 'sign');
  const signOn = level < 1 && ctx.isDone(`cap-0:${SIGN_AFTER}`);
  const signList = shoppingList(signs, `${date}-bien`, SIGN_N);
  const signNext = () => signList.findIndex((_, i) => !T.did[`bien-${i}`]);
  const goodVi = Object.fromEntries([...shop, ...menu].map(g => [g.ko, g.vi]));
  const won = n => `${n.toLocaleString('de-DE')}원`;

  let fresh = false;
  if (state.world.today?.date !== date) {
    fresh = state.world.date !== date;
    saveWorld(startDay(state.world, date, shoppingList(listFrom, date)));
  }
  // Buổi sáng đang chơi: sửa tại chỗ rồi ghi bằng save().
  const T = { ...state.world.today, did: { ...state.world.today.did } };
  if (!MAP[T.loc]) T.loc = 'pho';
  if (blockedAt(T.loc, T.x, T.y)) [T.x, T.y] = MAP[T.loc].start;
  const save = (w = state.world) => saveWorld({ ...w, today: { ...T, bag: [...T.bag], did: { ...T.did } } });
  const fills = (extra = {}) => ({ ...nameFills(state.world.name, state.world.vi), ...extra });
  const me = playerDef(state.world.look);
  // Cảnh có chỗ trên bản đồ hôm nay (cuối tuần không tới khu công ty), theo thứ tự bản đồ.
  const idsOf = m => m.spots.flatMap(s => [s.scene, ...(s.scenes || [])]).filter(Boolean);
  const dayMaps = weekend ? ['pho', 'tien-loi', 'ca-phe', 'ga', 'cong-vien'] : Object.keys(MAP).filter(id => id !== 'cong-vien');
  const placedIds = [...new Set(dayMaps.flatMap(id => idsOf(MAP[id])))];
  const tasks = () => dayTasks(T, {
    bien: signOn ? signList.length : 0,
    // Cảnh một lần vừa chơi hôm nay vẫn hiện (đã xong) dù từ giờ đã đóng.
    scenes: placedIds.map(sceneOf).filter(s => s && sceneToday(s) && (sceneOpen(s, ctx) || T.did[s.alt || s.id]))
      .map(s => ({ id: s.alt || s.id, task: s.task, slot: s.slot, kind: s.kind, opt: s.opt, errand: s.steps.some(st => st.act === 'in') })),
  }, weekend, goodVi);

  view().innerHTML = `<div class="sw-game" id="swGame">
    <canvas class="sw-3d" id="sw3d" aria-hidden="true" hidden></canvas>
    <svg class="sw-svg" id="swSvg" role="img" aria-label="Khu phố ở Seoul">
      <g id="swCam"><g id="swFloor"></g><g id="swBack"></g><g id="swMe"></g><g id="swFront"></g><g id="swMark"></g></g>
      <rect id="swNight" width="100%" height="100%" fill="#0b1a3a" opacity="0" pointer-events="none"/>
    </svg>
    <div class="sw-bubs" id="swBubs" aria-live="polite"></div>
    <div class="sw-hud" id="swHud">
      <a class="sw-hb" href="#practice" aria-label="Thoát, về Luyện tập">‹</a>
      <span class="sw-clock" id="swClock"></span>
      <span class="sw-cash" id="swCash"></span>
      <button class="sw-hb" type="button" id="swTasksBtn" aria-label="Việc hôm nay">📋<b class="sw-badge" id="swBadge"></b></button>
      <a class="sw-hb" href="#seoul-ten" aria-label="Đổi tên, nhân vật">⚙️</a>
    </div>
    <div class="sw-season" id="swSeason" aria-label="Mùa hiện tại"></div>
    <button class="sw-quest" type="button" id="swQuest" hidden></button>
    <div class="sw-ctl" id="swCtl">
      <button class="sw-a" type="button" id="swAct"></button>
    </div>
    <div class="sw-sheet" id="swSheet" hidden></div>
    <div class="sw-shade" id="swShade" hidden></div>
    <aside class="sw-drawer" id="swDrawer" aria-label="Việc hôm nay" hidden></aside>
  </div>`;
  const $ = s => view().querySelector(s);
  const game = $('#swGame'), svg = $('#swSvg'), cam = $('#swCam'), sheet = $('#swSheet'), drawer = $('#swDrawer'), bubs = $('#swBubs');
  document.body.classList.add('sw-lock');

  // ---- Bộ vẽ 3D: nơi đã dựng 3D thì vẽ bằng `stage`, còn lại (hoặc máy không có WebGL) vẽ SVG.
  let stage = null;
  try { stage = art3d?.openStage($('#sw3d'), () => { stage = null; drawPlace(); drawMe(); }) || null; } catch { /* máy không vẽ được 3D */ }
  const in3d = () => !!stage && art3d.has3d(T.loc);
  // Khoảng từ chân lên dấu 💬 trên đầu (người trong cảnh 3D nhỏ hơn bản SVG).
  const headY = () => (in3d() ? 62 : 82);

  // ---- Trạng thái chơi
  let x = T.x, y = T.y, dir = 'down', frame = 0, path = [], pending = null, raf = 0, last = 0;
  const keys = new Set();
  let locked = T.end, stopTalk = null, near = null, buzzed = true, sheetMode = '';
  // Khung nhìn (đơn vị bản đồ), tỉ lệ đơn vị/px, phần bị thanh trên và nút/hộp dưới che.
  const vw = { w: 360, h: 640, top: 0, bottom: 0 };
  let scale = 1;
  const t0 = Date.now();
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); };

  const map = () => MAP[T.loc];
  // Người chỉ có mặt theo giờ (`hours`); người trên phố, ở ga chỉ xuất hiện khi có cảnh đã mở hoặc đã từng nói chuyện (met). Vùng chạm = quanh hình người.
  const met = id => { const sc = sceneOf(id); return !!sc && !!ctx.seen[sc.id]; };
  const indoorsWork = () => T.loc === 'cong-ty' || T.loc === 'quan-an';
  const spots = () => map().spots.filter(s => s.kind !== 'npc' || (present(s, T.t) && (s.staff || indoorsWork() || (s.scenes || []).some(id => open(id) || met(id)))))
    .map(s => (s.hit || !s.pos ? s : { ...s, hit: [s.pos[0] - 22, s.pos[1] - 80, 44, 84] }));
  const whoOf = s => s.who || s.id;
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
    stage?.resize(W, H);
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
    stage?.close(); stage = null;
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
    c.classList.toggle('late', !weekend && !T.did.vao && T.t > WORK);
    $('#swCash').textContent = `💰 ${won(cashTotal(state.world.cash))}`;
    $('#swSeason').textContent = `${{ spring: '🌸', summer: '☀️', autumn: '🍂', winter: '❄️' }[season] || '🌿'} ${seasonName}`;
    game.dataset.season = season;
    const part = slotAt(T.t);
    const left = tasks().filter(t => !t.done && !t.opt && t.slot === part).length;
    $('#swBadge').textContent = left || '';
    // Ánh sáng môi trường đổi theo giờ ở các cảnh ngoài trời.
    const outdoors = ['pho', 'pho-cty', 'cong-vien'].includes(T.loc);
    const shade = $('#swNight');
    if (in3d()) stage.light(T.t);
    const dusk = T.t >= 16 * 60 && T.t < OFF;
    const dawn = T.t < 8 * 60;
    shade.setAttribute('fill', dusk ? '#e98a55' : dawn ? '#e8ba78' : '#0b1a3a');
    shade.setAttribute('opacity', !outdoors || in3d() ? 0 : dusk ? 0.12 : dawn ? 0.07 : T.t < OFF ? 0 : T.t < OFF + 120 ? 0.2 : 0.36);
    // Việc tìm biển: nút nghe lại từ cần tìm, nằm ngay dưới thanh trên.
    const q = $('#swQuest'), i = signOn && !T.end ? signNext() : -1;
    q.hidden = i < 0;
    if (i >= 0) { q.dataset.ko = signList[i]; q.textContent = `🔍 Tìm biển ${i + 1}/${signList.length} · 🔊 Nghe`; }
  };
  // Người đến/đi theo giờ: vẽ lại khi danh sách người có mặt đổi. Quá nửa đêm thì tự về ngủ.
  let npcKey = '';
  const addTime = (n, walking = false) => {
    const was = Math.floor(T.t);
    T.t += n;
    // Đang đi thì hàm này chạy mỗi khung hình: đồng hồ chưa sang phút mới thì không có gì để vẽ lại.
    if (walking && Math.floor(T.t) === was) return;
    drawHud();
    const k = spots().filter(s => s.kind === 'npc').map(s => s.id).join();
    if (k !== npcKey) drawNpcs();
    if (T.t >= MIDNIGHT && !T.end && !locked) finishDay('Đã quá nửa đêm, bạn mệt quá nên về nhà ngủ.');
  };

  // ---- Vẽ khung cảnh. Đồ vật và người khác xếp theo y; chia hai lớp trước/sau nhân vật, chỉ vẽ lại khi nhân vật
  // đi qua mép một vật.
  let props = [], items = [], split = -1;
  const drawPlace = (mood = {}) => {
    const opts = { closed: closed(), cup: T.cup, season };
    if (in3d()) {
      // Dựng cảnh lỗi (trình duyệt cũ thiếu hàm vẽ) thì bỏ hẳn 3D, chơi tiếp bằng SVG.
      try { stage.place(T.loc, map(), opts); $('#swMe').innerHTML = ''; } catch { stage.close(); stage = null; }
    }
    const art = in3d() ? { floor: '', props: [] } : mapArt(T.loc, map(), opts);
    $('#sw3d').hidden = !in3d();
    $('#swFloor').innerHTML = art.floor;
    game.dataset.loc = T.loc;
    props = art.props;
    drawNpcs(mood);
    drawHud();
    if (in3d()) {
      const next = spots().filter(s => s.kind === 'door').map(s => (s.to === 'tau-ve' ? 'ga' : s.to));
      stage.warm(next.filter(to => MAP[to] && art3d.has3d(to)).map(to => [to, MAP[to]]), opts);
    }
  };
  const drawNpcs = (mood = {}) => {
    const all = spots(), npcs = all.filter(s => s.kind === 'npc');
    npcKey = npcs.map(s => s.id).join();
    if (in3d()) stage.people(npcs.map(s => ({ id: s.id, who: whoOf(s), x: s.pos[0], y: s.pos[1], mood: mood[whoOf(s)] || 'bt' })));
    items = in3d() ? [] : [...props, ...npcs.map(s => ({ y: s.pos[1], svg: walker(whoOf(s), s.pos[0], s.pos[1], { mood: mood[whoOf(s)] || 'bt' }) }))].sort((a, b) => a.y - b.y);
    split = -1;
    // 💬 trên đầu người còn chuyện để nói lúc này, 📧 ở bàn có việc mới, 📄 khi có tài liệu chờ lấy/đưa, 🔔 khi có đồ chờ lấy.
    const part = slotAt(T.t);
    const marks = npcs.filter(s => !s.staff && talkScene(scenes, s.scenes, { ...ctx, weekend }, T.did, part)).map(s => [s.pos[0], s.pos[1] - headY(), '💬']);
    for (const s of all) {
      if (s.kind === 'train' && weekend && s.to) marks.push([s.at[0], s.at[1] - 24, '🚇']);
      if (s.kind === 'desk' && deskItems(s).length) marks.push([s.at[0], s.hit[1] - 4, '📧']);
      if (s.kind === 'printer' && T.did['in-cho'] && !T.did['in-cam']) marks.push([s.at[0], s.hit[1] - 4, '📄']);
      if (s.id === 'truong-phong' && T.did['in-cam'] && !T.did.in) marks.push([s.pos[0], s.pos[1] - headY(), '📄']);
    }
    if (T.loc === 'ca-phe' && T.cup === 1) marks.push([318, 40, '🔔']);
    $('#swMark').innerHTML = marks.map(([mx, my, ic]) => `<text class="sw-bob" x="${mx}" y="${my}" font-size="18" text-anchor="middle">${ic}</text>`).join('');
    layers();
    if (in3d() && !raf) drawMe();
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
    camXY = cameraAt(x, y, map(), vw);
    if (in3d()) { stage.hero(me, x, y, { frame, dir }); stage.view(camXY, vw, T.t); game.dataset.at = `${x.toFixed(1)},${y.toFixed(1)}`; } else $('#swMe').innerHTML = walker(me, x, y, { frame, dir });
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
  const npcSay = (who, ko, vi = '') => {
    const s = spots().find(p => whoOf(p) === who);
    if (s?.pos) bubble(who, s.pos[0], s.pos[1] - headY() + 6, `<span class="gm-ko">${esc(ko)}</span>${vi ? `<small class="sw-bvi">${esc(vi)}</small>` : ''}`, { ms: vi ? 4200 : 3200 });
    say(ko);
  };
  const meSay = (ko, bad) => bubble('me', x, y - headY() + 6, `<span class="gm-ko">${esc(ko)}</span>`, { cls: bad ? 'me bad' : 'me', ms: bad ? 2000 : 1600 });

  // ---- Nút hành động theo chỗ đang đứng
  const actName = s => {
    if (!s) return '';
    if (s.kind === 'door') {
      if (s.to === 'pho') return T.loc === 'ga' ? 'Lên phố' : 'Ra phố';
      if (s.to === 'ga' || s.to === 'tau-ve') return 'Xuống ga';
      if (s.to === 'nha') return 'Về nhà';
      if (s.to === 'pho-cty') return T.loc === 'cong-ty' ? 'Xuống thang máy' : 'Ra phố';
      return `Vào ${s.vi.toLowerCase()}`;
    }
    if (s.kind === 'npc') return T.loc === 'tien-loi' ? 'Tính tiền' : T.loc === 'quan-an' && s.staff ? 'Gọi món' : 'Nói chuyện';
    if (s.kind === 'train') return 'Lên tàu';
    if (s.kind === 'desk') return 'Làm việc';
    if (s.kind === 'printer') return 'Máy in';
    if (s.kind === 'shelf') return `Xem ${s.vi.toLowerCase()}`;
    if (s.kind === 'look') return 'Đọc menu';
    if (s.kind === 'sign') return 'Đọc biển';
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

  // ---- Đi lại: giữ phím thì đi theo hướng (trượt theo tường), chạm khung cảnh thì tự tìm đường.
  const heldDir = () => {
    let dx = 0, dy = 0;
    for (const d of keys) { const [a, b] = d.split(',').map(Number); dx += a; dy += b; }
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
    if (moved) { frame += dt * 14; addTime(moved / WALK, true); }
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

  const named = new Set();
  const nameThing = (t, wx, wy) => {
    named.add(t.kind);
    // Hiện ngay trên chỗ chạm, không chui dưới thanh trên.
    bubble('vat', wx, Math.max(wy - 12, camXY[1] + vw.top + 72 * scale), `<span class="gm-ko">${esc(t.ko)}</span><small class="sw-bvi">${esc(t.vi)}</small>`, { cls: 'thing', ms: 3200 });
    say(t.ko);
  };
  svg.addEventListener('click', e => {
    if (locked) return;
    const r = svg.getBoundingClientRect();
    const wx = camXY[0] + (e.clientX - r.left) * scale, wy = camXY[1] + (e.clientY - r.top) * scale;
    // Chạm vào cửa, người, kệ thì đi tới chỗ đứng trước nó rồi làm luôn; chạm chỗ khác thì đi tới đó.
    // Chạm vào đồ vật thì hiện tên tiếng Hàn và nghĩa của nó; vật không có việc gì để làm thì đứng yên.
    const s = spotAt(spots(), wx, wy);
    // Người và biển hiệu luôn được ưu tiên (biển ga nằm chồng lên xe đỗ phía sau).
    // Vùng chạm của nhân viên trùm cả quầy: chỉ chạm đúng thân người mới tính là người.
    const body = s?.kind === 'npc' && Math.abs(wx - s.pos[0]) < 20 && wy < s.pos[1] && wy > s.pos[1] - headY();
    const t = s?.kind === 'sign' || body ? null : thingAt(T.loc, wx, wy, in3d());
    if (t?.solo || (t && !s && !t.walk)) { nameThing(t, wx, wy); return; }
    // Vạch qua đường là chỗ đi lại: chỉ nêu tên lần chạm đầu.
    if (t && (s || !named.has(t.kind))) nameThing(t, wx, wy);
    if (s) {
      if (Math.hypot(s.at[0] - x, s.at[1] - y) <= 30) { startWalk(); doSpot(s); } else walkTo(s.at, s);
    } else walkTo([wx, wy]);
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
  // Rời cửa sổ khi đang giữ phím thì không nhận được keyup: thả hết để nhân vật không tự đi mãi.
  const release = () => { keys.clear(); };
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
  // Nơi và người còn khoá trên bản đồ: báo rõ học tới đâu thì mở (người học Nhập môn chưa mở được gì).
  const mapScenes = [...new Set(Object.values(MAP).flatMap(idsOf))];
  const soon = [
    ...(level < 1 && !signOn ? [{ lv: 0, after: SIGN_AFTER, task: 'Nghe rồi tìm biển hiệu trên phố' }] : []),
    ...upcomingScenes(scenes, mapScenes, ctx),
  ];
  const when = s => (!s.after ? (s.lv === 0 ? 'Nhập môn' : 'Khi lên Sơ cấp 1') : `Buổi ${s.after} ${s.lv === 0 ? 'Nhập môn' : 'Sơ cấp 1'}`);
  const soonHtml = () => {
    const intro = level < 1
      ? '<p class="sw-tip warn">🔤 Bạn đang học <b>Nhập môn</b>: khu phố dùng bản dễ, chỉ cần đọc chữ Hàn và vài câu chào đã học. Chạm vào biển hiệu để nghe đọc. Lên Sơ cấp 1 bạn sẽ nói chuyện đầy đủ hơn.</p>'
      : soon.length === mapScenes.length ? '<p class="sw-tip warn">Khu phố chưa có ai để nói chuyện: học thêm vài buổi Sơ cấp 1 để mở người và nơi đầu tiên.</p>' : '';
    if (!soon.length) return intro;
    return `${intro}<h3 class="sw-dh">🔒 Sắp mở</h3><ul class="sw-tasks sw-soon">${soon.slice(0, 3).map(s => `<li>${when(s)}: ${esc(s.task)}</li>`).join('')}</ul>`;
  };

  // Danh sách việc chia theo khung giờ; việc chính của khung đã qua mà chưa làm thì đánh dấu lỡ, việc tùy chọn (☆) bỏ qua cũng không sao.
  const tasksHtml = () => {
    const all = tasks(), now = SLOTS.findIndex(s => s.id === slotAt(T.t));
    return SLOTS.map((sl, i) => {
      const list = all.filter(t => t.slot === sl.id);
      if (!list.length) return '';
      return `<h3 class="sw-dh${i === now ? ' now' : ''}">${sl.icon} ${sl.name}${i === now ? ' · bây giờ' : ''}</h3>
        <ul class="sw-tasks">${list.map(t => `<li class="${[t.done ? 'done' : !t.opt && i < now && !T.end ? 'miss' : '', t.opt ? 'opt' : ''].join(' ').trim()}">${t.done ? '✅' : t.opt ? '☆' : i < now ? '⏭️' : '⬜'} ${esc(t.vi)}${t.opt ? ' <small>(tùy chọn)</small>' : ''}</li>`).join('')}</ul>`;
    }).join('');
  };
  function drawDrawer() {
    drawer.innerHTML = `<div class="sw-dhead"><h2>📋 Việc hôm nay</h2><button class="sw-x" type="button" id="swDClose" aria-label="Đóng">✕</button></div>
      <p class="sw-dsub">${esc(dayName(date))} · ngày ${state.world.day} ở Seoul · ${seasonName}</p>
      ${fresh && T.t === START ? `<p class="sw-tip ok">💰 Ngày mới ở Seoul: ví được nạp ${won(cashTotal(DAILY_CASH))}.</p>` : ''}
      ${T.t === START && !T.end ? `<p class="sw-tip ok">${weekend ? `Cuối tuần rồi! Ghé ga 강남, chọn tàu 공원 방면 để tới công viên.${open('di-dao-minji') ? ' Buổi sáng Minji thường đi dạo ở đó.' : ''}` : `Chào buổi sáng, ${esc(state.world.vi)}! 9:00 phải có mặt ở công ty: xuống ga 강남 bên kia đường, đi tàu 1 ga tới 역삼.`}</p>` : ''}
      ${tasksHtml()}
      ${bagHtml()}
      ${soonHtml()}
      <p class="hint">Chạm vào cửa, người hay kệ hàng để tự đi tới đó (máy tính: dùng thêm được phím mũi tên). Đứng gần chỗ nào thì nút tròn hiện việc làm được. Chạm vào đồ vật (cây, đèn, xe, bàn…) để biết tên tiếng Hàn. Mỗi việc tốn vài phút trong game.</p>`;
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
    const list = goods[T.loc] || [];
    openSheet('menu', `<div class="sw-shead"><h2 class="sw-h">메뉴 · Menu</h2>${closeBtn}</div>
      <ul class="sw-menu">${list.map(g => `<li><button class="ko" type="button" data-say="${esc(g.ko)}">${esc(g.ko)}</button><span>${won(g.price)}</span></li>`).join('')}</ul>
      <p class="hint">Chạm tên món để nghe. ${T.loc === 'quan-an' ? 'Giờ trưa (12:00–13:00) gọi món với cô chủ ở quầy 계산.' : 'Gọi món ở quầy 주문하는 곳.'}</p>`);
  }

  // ---- Bàn làm việc: việc trong hộp thư theo nửa ngày, rồi làm việc tua tới mốc giờ tiếp theo.
  function deskItems(s) {
    const part = slotAt(T.t);
    return (s.scenes || []).map(sceneOf).filter(x => x && sceneOpen(x, ctx) && x.slot === part && !T.did[x.alt || x.id]);
  }
  function deskPanel(s) {
    if (weekend) return toast('Cuối tuần công ty nghỉ.');
    const items = deskItems(s), part = slotAt(T.t), until = workUntil(T.t);
    openSheet('desk', `<div class="sw-shead"><h2 class="sw-h">💻 Bàn làm việc</h2>${closeBtn}</div>
      ${items.length ? `<div class="sw-inbox">${items.map((x, i) => `<button class="sw-mail" type="button" data-i="${i}">${x.kind === 'email' ? '📧' : '💬'} <b>${esc(PEOPLE[x.npc].name)}</b><small>${esc(x.task)}</small></button>`).join('')}</div>`
        : '<p class="hint">Không có email hay tin nhắn mới.</p>'}
      ${part === 'trua' ? '<p class="sw-tip ok">🍚 Đang giờ nghỉ trưa (12:00–13:00). Minji ăn ở quán 엄마손 식당 ngay cạnh công ty.</p>' : ''}
      ${until ? `<button class="btn pri" type="button" id="swWork">⏩ ${part === 'trua' ? 'Nghỉ ở bàn' : 'Làm việc'} tới ${clockText(until)}</button>
        <p class="hint">${items.length ? 'Đọc và trả lời hộp thư trước: tua giờ rồi thì việc của buổi này sẽ lỡ.' : 'Thời gian trôi nhanh tới mốc giờ tiếp theo.'}</p>`
        : '<p class="sw-tip ok">Hết giờ làm rồi! Tan làm, đi tàu về nhà thôi.</p>'}`);
    sheet.querySelectorAll('.sw-mail').forEach(b => (b.onclick = () => startTalk(items[+b.dataset.i], {}, 0, null)));
    $('#swWork')?.addEventListener('click', () => work(until, part));
  }
  function work(until, part) {
    // Làm hết một buổi (sáng/chiều) được 10 điểm, mỗi buổi một lần.
    const key = `lam-${part}`;
    if (part !== 'trua' && !T.did[key] && T.did.vao) { T.did[key] = true; points(10); }
    addTime(until - T.t);
    closeSheet();
    save();
    drawNpcs();
    refresh();
    if (until === OFF && overtimeDay && T.did.vao && !T.did['tang-ca-hoi']) return askOvertime();
    toast(until === LUNCH ? '🍚 12:00 rồi! Giờ nghỉ trưa: ra quán 엄마손 식당 ăn với Minji.' : until === OFF ? '🌆 18:00, tan làm! Đi tàu về nhà thôi.' : '⏰ 13:00, vào làm buổi chiều.');
  }
  // Thứ 3, thứ 5: lúc tan làm trưởng nhóm nhờ ở lại 30 phút. Ở lại thì thân hơn với trưởng nhóm, về đúng giờ thì kịp gặp bà Kim.
  const overtimeDay = !weekend && [2, 4].includes(weekday(date));
  const OVERTIME = 30;
  const KIM_IN = MAP.pho.spots.find(s => s.id === 'ba-kim').hours.at(-1)[1];
  function askOvertime() {
    T.did['tang-ca-hoi'] = true;
    save();
    const ko = '오늘 일이 좀 많아요. 30분만 도와줄 수 있어요?';
    npcSay('truong-phong', ko);
    openSheet('confirm', `<p><b>박 팀장님:</b> <button class="ko" type="button" data-say="${esc(ko)}">${esc(ko)}</button><br><small>Hôm nay việc hơi nhiều. Bạn giúp thêm 30 phút được không?</small></p>
      <p class="hint">Ở lại: trưởng nhóm thân hơn (❤️ +1), +10 điểm, về nhà muộn hơn. Về đúng giờ: không bị trừ gì, kịp gặp bà Kim trước cửa nhà (bà vào nhà lúc ${clockText(KIM_IN)}).</p>
      <div class="acts"><button class="btn pri" type="button" id="swStay">💪 Ở lại giúp (tới ${clockText(OFF + OVERTIME)})</button><button class="btn" type="button" id="swLeave">🏠 Về đúng giờ</button></div>`);
    $('#swStay').onclick = () => {
      T.did['tang-ca'] = true;
      closeSheet();
      addTime(OVERTIME);
      points(10);
      // Chơi lại cùng ngày thì không cộng độ thân lần nữa.
      const again = state.world.seen?.['giup-nhom'] === date;
      save(markSeen(again ? state.world : bumpRel(state.world, { 'truong-phong': 1 }), 'giup-nhom', date));
      drawNpcs({ 'truong-phong': 'vui' });
      refresh();
      npcSay('truong-phong', fillText('{tên} 씨, 정말 고마워요!', fills()), 'Cảm ơn bạn nhiều nhé!');
    };
    $('#swLeave').onclick = () => {
      closeSheet();
      npcSay('truong-phong', '괜찮아요. 내일 봐요!', 'Không sao. Mai gặp nhé!');
      toast('🌆 Tan làm đúng giờ! Đi tàu về nhà thôi.');
    };
  }
  function printer() {
    if (!T.did['in-cho'] || T.did['in-cam']) return toast('Máy in 프린터 không có tài liệu nào.');
    T.did['in-cam'] = true;
    addTime(COST.pick);
    save();
    drawNpcs();
    refresh();
    toast('📄 Đã lấy tài liệu. Mang đưa trưởng nhóm Park.');
  }

  // ---- Làm việc ở một điểm
  function doSpot(s) {
    if (locked) return;
    path = []; pending = null; keys.clear();
    if (s.kind !== 'door') dir = 'up';
    drawMe();
    if (s.kind === 'door') return door(s);
    if (s.kind === 'shelf') return shelfPanel(s);
    if (s.kind === 'look') return menuPanel();
    if (s.kind === 'sign') return readSign(s);
    if (s.kind === 'pickup') return pickup();
    if (s.kind === 'npc') return npc(s);
    if (s.kind === 'train') return train(s);
    if (s.kind === 'desk') return deskPanel(s);
    if (s.kind === 'printer') return printer();
  }

  // Sang nơi khác: đứng ở cửa dẫn về nơi vừa rời (vd. ra phố thì đứng trước cửa hàng vừa ra).
  function goTo(to, note = '', at = null) {
    const from = T.loc;
    T.loc = to;
    [x, y] = at || MAP[to].spots.find(d => d.to === from)?.at || MAP[to].start;
    T.x = x; T.y = y;
    dir = to === 'pho' || to === 'pho-cty' ? 'down' : 'up';
    addTime(0.5);
    save();
    clearBubbles();
    drawPlace();
    drawMe();
    near = null;
    updateNear();
    drawAct();
    refresh();
    if (note) toast(note);
  }

  // Ngày thường tàu đưa tới khu công ty; cuối tuần mở thêm chuyến đi dạo ở công viên.
  function train(s) {
    if (s.to) {
      if (!weekend) return toast('🚇 Chuyến 공원 방면 chỉ chạy cuối tuần.');
      if (!MAP[s.to]) return toast('Tàu này không có chuyến đi chơi hôm nay.');
      addTime(COST.ride);
      return goTo(s.to, `🚇 Tới ${MAP[s.to].vi.toLowerCase()}. Cuối tuần này mình đi dạo một vòng nhé!`);
    }
    // Cuối tuần công ty nghỉ: tàu đi 역삼 không đưa tới khu công ty.
    if (weekend) return toast('Cuối tuần công ty nghỉ. Muốn đi chơi thì lên tàu 공원 방면 ở giữa sân ga.');
    if (!s.ok) {
      addTime(COST.ride + COST.lost);
      save();
      return toast(`🚇 Tàu này đi ${s.text}, ngược chiều công ty! Bạn xuống ga sau rồi quay lại: mất thêm ${COST.ride + COST.lost} phút.`);
    }
    addTime(COST.ride);
    goTo('pho-cty', '🚇 Tới ga 역삼. Công ty 서울무역 ở toà nhà bên trái.');
  }

  // Về từ ga 역삼: chọn đúng chiều tàu về 강남 (đọc biển chữ Hàn).
  function trainHome() {
    if (!weekend && T.did.vao && T.t < OFF && !T.did['ve-som']) {
      openSheet('confirm', `<p class="sw-tip warn">Chưa tới giờ tan làm (18:00). Về sớm thì trưởng nhóm Park sẽ không vui.</p>
        <div class="acts"><button class="btn" type="button" id="swGo">Vẫn về</button><button class="btn pri" type="button" data-close>Ở lại làm tiếp</button></div>`);
      $('#swGo').onclick = () => { T.did['ve-som'] = true; save(bumpRel(state.world, { 'truong-phong': -1 })); trainHome(); };
      return;
    }
    const opts = [['ok', '강남·교대 방면'], ['sai', '선릉·삼성 방면']];
    if (state.world.day % 2) opts.reverse();
    openSheet('confirm', `<p>🚇 Ga 역삼. Về ga 강남 (gần nhà) thì lên tàu chiều nào?</p>
      <div class="acts">${opts.map(([k, t]) => `<button class="btn" type="button" data-dir="${k}"><span class="gm-ko">${t}</span></button>`).join('')}<button class="btn" type="button" data-close>Ở lại</button></div>`);
    sheet.querySelectorAll('[data-dir]').forEach(b => (b.onclick = () => {
      const ok = b.dataset.dir === 'ok';
      closeSheet();
      addTime(COST.ride + (ok ? 0 : COST.lost));
      goTo('pho', ok ? '🚇 Về tới ga 강남, khu phố nhà bạn.' : `🚇 Nhầm chiều! Bạn đi tới 선릉 rồi mới quay lại: mất thêm ${COST.lost} phút.`, MAP.pho.spots.find(d => d.to === 'ga').at);
    }));
  }

  // Tới công ty lần đầu trong ngày: muộn hơn 9:00 là đi làm muộn.
  function arrive() {
    if (weekend || T.did.vao) return;
    T.did.vao = true;
    const late = Math.max(0, Math.round(T.t - WORK));
    T.did.den = !late;
    if (!late) points(20);
    save(endMorning(state.world, late > 0));
    const [ko] = (late ? LATE_LINES.late : LATE_LINES.ok).map(t => fillText(t, fills()));
    later(() => npcSay('truong-phong', ko), 400);
    // Thông báo hiện sau khi lời chào của trưởng nhóm tắt, để không che bong bóng.
    later(() => toast(late ? `⏰ Bạn tới công ty muộn ${late} phút. Trưởng nhóm Park không vui.` : '✅ Tới công ty đúng giờ! +20 điểm'), 3700);
    refresh();
  }

  function door(s) {
    if (s.to === 'nha') {
      // Ngày thường: đi làm về (hoặc đã quá giờ tan làm) mới được đi ngủ.
      if (!weekend && !T.did.vao && T.t < OFF) return toast('Sáng nay phải đi làm! Lối xuống ga 강남 ở bên kia đường.');
      openSheet('confirm', `<p>🏠 Về nhà đi ngủ? Ngày hôm nay sẽ kết thúc, mai (ngày thật) bạn sống tiếp ngày ${state.world.day + 1} ở Seoul.</p>
        <div class="acts"><button class="btn pri" type="button" id="swGo">😴 Đi ngủ</button><button class="btn" type="button" data-close>Chơi tiếp</button></div>`);
      $('#swGo').onclick = () => { closeSheet(); finishDay(); };
      return;
    }
    if (s.to === 'tau-ve') return trainHome();
    if (s.scene && !open(s.scene)) return toast(`${s.vi}: ${sceneLock(sceneOf(s.scene), ctx)}`);
    goTo(s.to);
    if (s.to === 'tien-loi') npcSay('nv-tien-loi', '어서 오세요!');
    else if (s.to === 'ca-phe') npcSay('nv-cafe', '어서 오세요. 카페 봄입니다!');
    else if (s.to === 'quan-an') npcSay('nv-quan-an', '어서 오세요!');
    else if (s.to === 'cong-ty') arrive();
  }

  // Đọc biển: ai cũng nghe được; đang có việc tìm biển (Nhập môn) thì kiểm tra có đúng biển cần tìm không.
  function readSign(s) {
    const [hx, hy, hw] = s.hit;
    bubble('sign', hx + hw / 2, hy, `<span class="gm-ko">${esc(s.text)}</span>`, { ms: 2400 });
    say(s.ko);
    const i = signOn && !T.end ? signNext() : -1;
    if (i < 0) return;
    if (signList[i] !== s.ko) { addTime(COST.retry); return toast(`Đây là biển ${s.ko}, chưa phải biển cần tìm. Bấm 🔊 Nghe để nghe lại.`); }
    T.did[`bien-${i}`] = true;
    addTime(COST.pick);
    points(5);
    if (signNext() < 0) { T.did.bien = true; toast('🔍 Tìm đúng hết biển hiệu! +5 điểm'); }
    else { toast(`✓ Đúng rồi, ${s.ko}! +5 điểm. Nghe biển tiếp theo.`); later(() => say(signList[signNext()]), 1200); }
    save();
    refresh();
  }

  // Câu chào khi không còn chuyện gì để nói: lấy từ `## Lời chào:` (nhắc lại chuyện vừa xảy ra trong 3 ngày), dự phòng IDLE.
  const IDLE = { 'ba-kim': '좋은 하루 보내요!', minji: '화이팅!', 'truong-phong': '수고해요.', 'nv-quan-an': '어서 오세요!', 'nguoi-ga': '좋은 하루 보내세요!' };
  const greet = who => {
    const g = greetFor(greets[who], ctx.seen, date, who + slotAt(T.t));
    return g ? npcSay(who, fillText(g.ko, fills()), fillText(g.vi, fills())) : npcSay(who, IDLE[who] || '안녕하세요!');
  };
  function npc(s) {
    const who = whoOf(s);
    if (T.loc === 'tien-loi') {
      const sc = sceneOf('tien-loi');
      if (!T.bag.length) return npcSay(s.id, '천천히 보세요.');
      const total = T.bag.reduce((n, k) => n + (shop.find(g => g.ko === k)?.price || 0), 0);
      return startTalk(sc, { 'hàng': listKo(T.bag), 'hàng-vi': T.bag.map(k => goodVi[k] || k).join(', '), 'giá': sino(total), 'giá-số': total.toLocaleString('de-DE') }, total, checkoutDone);
    }
    if (T.loc === 'ca-phe') {
      const sc = sceneOf('ca-phe');
      if (T.cup) return T.cup === 1 ? npcSay(s.id, '진동벨이 울리면 픽업대로 오세요.') : npcSay(s.id, '맛있게 드세요!');
      const total = menu.find(g => g.ko === '아이스 아메리카노')?.price || 4500;
      return startTalk(sc, { 'giá': sino(total), 'giá-số': total.toLocaleString('de-DE') }, total, cafeDone);
    }
    // Mang tài liệu in cho trưởng nhóm.
    if (who === 'truong-phong' && T.did['in-cam'] && !T.did.in) {
      T.did.in = true;
      addTime(COST.talk);
      points(5);
      save();
      drawNpcs({ [who]: 'vui' });
      refresh();
      return npcSay(who, fillText('{tên} 씨, 고마워요!', fills()));
    }
    const part = slotAt(T.t);
    const sc = talkScene(scenes, s.scenes, { ...ctx, weekend }, T.did, part);
    if (sc) {
      if (sc.steps.some(st => st.act === 'tra-tien')) {
        const total = (goods[T.loc] || [])[0]?.price || 9000;
        return startTalk(sc, { 'giá': sino(total), 'giá-số': total.toLocaleString('de-DE') }, total, null);
      }
      return startTalk(sc, {}, 0, null);
    }
    // Chưa học tới cảnh của khung giờ này thì nói rõ; không thì chỉ chào lại.
    // Cảnh sự kiện (Cần cờ, Một lần) khoá thì không báo, để giữ bất ngờ.
    const lockedSc = (s.scenes || []).map(sceneOf).find(x => x && !x.req && !x.once && onDay(x, weekend) && !sceneOpen(x, ctx) && x.slot === part && !T.did[x.alt || x.id]);
    if (lockedSc) toast(sceneLock(lockedSc, ctx));
    greet(who);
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
    locked = true; path = []; keys.clear();
    closeDrawer();
    clearBubbles();
    drawAct();
    const filled = fillScene(sc, fills(extra));
    const npcId = sc.npc;
    addTime(COST.talk);
    openSheet('talk', '<div class="sw-talkbox"></div>');
    stopTalk = talk(sheet.firstElementChild, filled, {
      // Nhập môn: chỉ chọn hoặc ghép câu (chưa học gõ và nói câu).
      mode: modeFor(Math.min(state.world.m[sc.id] || 0, level < 1 ? 1 : 3), canListen()),
      onMood: m => drawNpcs({ [npcId]: m }),
      onTime: addTime,
      onReply: meSay,
      // Trả xong thì ghi ngay (xoá giỏ, chờ cà phê…), để rời màn hình giữa chừng không bị tính tiền lần nữa.
      onAct: (act, el, done) => {
        if (act !== 'in') return payBox(el, total, npcId, r => { after?.(r); save(); refresh(); }, done, cancelTalk);
        T.did['in-cho'] = true;
        save();
        refresh();
        toast('🖨️ Đang in… Ra máy in 프린터 ở góc phòng lấy tài liệu.');
        done();
      },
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
    T.did[sc.alt || sc.id] = true;
    after();
    save(finishScene(state.world, sc, { first: res.first, total: res.total, rel: { [sc.npc]: d }, easy: res.easy, date }));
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
        <p class="sw-want">💵 ${level < 1 ? `Giá: <b>${won(total)}</b>. Tự đếm tiền đưa cho nhân viên.` : 'Tự đếm tiền đưa cho nhân viên (bấm câu ở trên để nghe lại giá).'}</p>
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

  // ---- Hết ngày: đi ngủ (hoặc quá nửa đêm)
  function finishDay(note = '') {
    if (T.end) return;
    T.end = true;
    locked = true;
    path = []; keys.clear();
    // Ngày thường không tới công ty: trưởng nhóm không vui (như đi muộn, chỉ tính lần đầu trong ngày).
    save(!weekend && !T.did.vao ? endMorning(state.world, true) : state.world);
    showEnd(note);
  }
  function showEnd(note = '') {
    locked = true;
    closeDrawer();
    drawAct();
    drawHud();
    const all = tasks(), main = all.filter(t => !t.opt), extra = all.filter(t => t.opt && t.done).length;
    const done = main.filter(t => t.done).length;
    const work = weekend ? '' : !T.did.vao ? '❌ Hôm nay bạn không tới công ty: trưởng nhóm Park không vui.' : T.did.den ? '✅ Đi làm đúng giờ.' : '⏰ Hôm nay đi làm muộn.';
    openSheet('end', `<div class="sw-end">
      <h2 class="sw-h">🌙 Hết ngày ${state.world.day} ở Seoul</h2>
      ${note ? `<p class="sw-tip warn">${esc(note)}</p>` : ''}
      <p>${done}/${main.length} việc chính${extra ? ` · ${extra} việc thêm` : ''} · ngủ lúc ${clockText(T.t)} · +${T.pts} điểm hôm nay · ví còn ${won(cashTotal(state.world.cash))}</p>
      ${work ? `<p>${work}</p>` : ''}
      ${tasksHtml()}
      <p class="hint">Mai (ngày thật) quay lại để sống tiếp ngày ${state.world.day + 1} ở Seoul.</p>
      <div class="acts"><button class="btn" type="button" id="swAgain">Chơi lại hôm nay</button><a class="btn pri" href="#practice">Về Luyện tập</a></div>
    </div>`);
    $('#swAgain').onclick = () => {
      saveWorld(replayDay(state.world, shoppingList(listFrom, date)));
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
  $('#swQuest').onclick = e => say(e.currentTarget.dataset.ko);
  if (T.end) showEnd();
  else if (T.t === START) openDrawer();
}
