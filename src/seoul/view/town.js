// "Một năm ở Seoul" (#seoul): khu phố đi lại được, màn game toàn màn hình.
// Logic ở src/seoul/lib/, hình phẳng ở src/seoul/art/, hình 3D ở src/seoul/3d/; hội thoại ở talk.js cùng thư mục; cảnh và hàng ở content/the-gioi/*.md (tải riêng ở lần đầu).
import { blocked, cameraAt, slide, dirOf, stepTo, findPath, spotAt, spotNear } from '../lib/move.js';
import { MAP, WEEKEND_PLACES, PHONE, ROOMS, homeOf } from '../lib/map.js';
import { today0, worldCtx, state, saveWorld, logPlay, gainPoints, reviewWrong, addToDeck } from '../../app/state.js';
import { isWeekend, weatherOf, seasonOf, SEASON_NAMES, WEATHER, dayName, weekday } from '../lib/calendar.js';
import { pickScene, onDay, sceneOpen, upcomingScenes, SLOTS, sceneLock, isEvent, levelName } from '../lib/scenes.js';
import { scenes, goods, art3d, greets } from './data.js';
import { shoppingList, listKo, checkBag } from '../lib/goods.js';
import {
  showTimes, marketList, cartMissing, cartVi, EARLY, cartTotal, QTY_MAX, haggle, addCart, cartKo, nextShow, seatOf, timeKo, ramenOrder, RAMEN, LATE,
  wishFilm, SEAT_ROWS, SEAT_COLS, FILM_LEN, weekendStory, meetTimes,
} from '../lib/weekend.js';
import { weekPayDue, startDay, markSeen, dayTasks, talkScene, bumpRel, endMorning, relChange, finishScene, scenePoints, replayDay, keepFirst } from '../lib/progress.js';
import { nameFills, fillText, fillScene } from '../lib/names.js';
import { playerDef, PEOPLE } from '../art/people.js';
import { clockText, present, WORK, slotAt, OFF, MIDNIGHT, WALK, START, COST, LUNCH, BACK, workUntil } from '../lib/clock.js';
import { view, onLeave, enter } from '../../ui/shell.js';
import { reduceMotion, toast } from '../../ui/dom.js';
import { fall } from '../art/weather.js';
import { cashTotal, DAILY_CASH, WEEK_PAY, DENOMS, BILL, pay } from '../lib/money.js';
import { mapArt, walker } from '../art/map-art.js';
import { esc } from '../../lib/util.js';
import { say } from '../../ui/speech.js';
import { thingAt } from '../lib/objects.js';
import { sino } from '../../lib/korean/numbers.js';
import { greetFor } from '../lib/greets.js';
import { talk } from './talk.js';
import { bookCard, bookHtml, chapterAfter, chapterIntro } from './book.js';
import { chapterLabel, storyNext } from '../lib/story.js';
import { modeFor } from '../lib/reply.js';
import { canListen } from '../../ui/listen.js';

// ---- Khu phố (màn game toàn màn hình)

const EMO = { vui: '😊', ngac: '❓', buc: '💢' }; // biểu tượng cạnh đầu người vừa đổi tâm trạng
const CHAPTER_POINTS = 30;
const SPEED = 150; // đơn vị bản đồ mỗi giây thật
// Việc tìm biển hiệu cho người học Nhập môn: mở sau buổi patchim (11), mỗi sáng tìm 2 biển.
const SIGN_AFTER = 11, SIGN_N = 2;
const LATE_LINES = {
  ok: ['{tên} 씨, 좋은 아침이에요!', 'Chào buổi sáng, {tên-vi}!'],
  late: ['{tên} 씨, 내일은 일찍 오세요.', '{tên-vi}, mai nhớ đến sớm nhé.'],
};

const blockedAt = (loc, x, y) => !Number.isFinite(x) || !Number.isFinite(y) || blocked(MAP[loc], x, y);

export function town() {
  const date = today0(), weekend = isWeekend(date), ctx = Object.assign(worldCtx(), { date, weather: weatherOf(date) });
  // Chuyện tiếp theo của cốt truyện (mỗi ngày một chuyện), đọc lại mỗi lần vì `seen` đổi trong lúc chơi.
  Object.defineProperty(ctx, 'story', { enumerable: true, get: () => storyNext(scenes, ctx.seen, date) });
  const season = seasonOf(date), seasonName = SEASON_NAMES[season], weather = ctx.weather, sky = WEATHER[weather];
  // Người học Nhập môn gặp bản rút gọn của cảnh (nếu có), mua món tên từ mượn và có thêm việc tìm biển hiệu.
  const level = Number(String(ctx.level).replace('cap-', '')) || 0;
  const sceneOf = id => pickScene(scenes, id, ctx);
  const sceneToday = s => s && onDay(s, weekend);
  const open = id => { const s = sceneOf(id); return !!s && sceneToday(s) && sceneOpen(s, ctx); };
  const shop = goods['tien-loi'] || [], menu = goods['ca-phe'] || [];
  const listFrom = level < 1 ? shop.filter(g => g.loan) : shop;
  // Cuối tuần thì tìm biển ở chợ.
  const signs = MAP[weekend ? 'cho' : 'pho'].spots.filter(s => s.kind === 'sign');
  const signOn = level < 1 && ctx.isDone(`cap-0:${SIGN_AFTER}`);
  const signList = shoppingList(signs, `${date}-bien`, SIGN_N);
  const signNext = () => signList.findIndex((_, i) => !T.did[`bien-${i}`]);
  const stall = (goods.cho || []).filter(g => g.shelf !== 'an-vat'), snacks = (goods.cho || []).filter(g => g.shelf === 'an-vat' && (!g.snow || weather === 'tuyet'));
  const films = showTimes((goods['rap-phim'] || []).filter(g => g.shelf === 've'), date), popcorn = (goods['rap-phim'] || []).filter(g => g.shelf === 'bap');
  const errand = marketList(level < 1 ? stall.filter(g => g.loan) : stall, date);
  const goodVi = Object.fromEntries([...shop, ...menu, ...stall, ...snacks].map(g => [g.ko, g.vi]));
  const won = n => `${n.toLocaleString('de-DE')}원`;

  let fresh = false, paid = false;
  if (state.world.today?.date !== date) {
    fresh = state.world.date !== date;
    paid = fresh && weekPayDue(state.world, date);
    saveWorld(startDay(state.world, date, shoppingList(listFrom, date)));
  }
  if (weekend && state.world.seen?.['cuoi-tuan'] !== date) saveWorld(markSeen(state.world, 'cuoi-tuan', date));
  // Buổi sáng đang chơi: sửa tại chỗ rồi ghi bằng save().
  const T = { cho: {}, da: {}, hen: 0, ve: null, ...state.world.today, did: { ...state.world.today.did } };
  if (!MAP[T.loc]) T.loc = 'pho';
  saveWorld(keepFirst(state.world, 'noi', T.loc, date));
  if (blockedAt(T.loc, T.x, T.y)) [T.x, T.y] = MAP[T.loc].start;
  const save = (w = state.world) => saveWorld({ ...w, today: { ...T, bag: [...T.bag], did: { ...T.did } } });
  const fills = (extra = {}) => ({ ...nameFills(state.world.name, state.world.vi), ...extra });
  const me = playerDef(state.world.look);
  // Cảnh có chỗ trên bản đồ hôm nay (cuối tuần không tới khu công ty), theo thứ tự bản đồ.
  const idsOf = m => m.spots.flatMap(s => [s.scene, ...(s.scenes || [])]).filter(Boolean);
  const dayMaps = weekend ? ['pho', 'tien-loi', 'ca-phe', 'nha-dat', ...Object.keys(ROOMS), 'ga', ...WEEKEND_PLACES] : Object.keys(MAP).filter(id => !WEEKEND_PLACES.includes(id));
  const placedIds = [...new Set([...dayMaps.flatMap(id => idsOf(MAP[id])), ...(weekend ? PHONE.scenes : [])])];
  // Đi chợ: Sơ cấp 1 mua đồ bà Kim nhờ, Nhập môn thì mua cho mình.
  const kimAsked = () => !!T.did['ba-kim-nho-cho'];
  const bought = () => !Object.keys(cartMissing(errand, T.da)).length;
  const tasks = () => dayTasks(T, {
    bien: signOn ? signList.length : 0, cho: open('cho-mua') && (level < 1 || kimAsked()) ? { vi: cartVi(errand, goodVi), nho: level >= 1, du: bought() } : null,
    phim: open('mua-ve'), hen: T.hen ? clockText(T.hen) : '',
    // Cảnh một lần vừa chơi hôm nay vẫn hiện (đã xong) dù từ giờ đã đóng.
    scenes: placedIds.map(sceneOf).filter(s => s && sceneToday(s) && (sceneOpen(s, ctx) || T.did[s.alt || s.id]))
      .map(s => ({ id: s.alt || s.id, task: s.chapter ? `📖 ${s.task}` : s.task, slot: s.slot, kind: s.kind, opt: s.opt, errand: s.steps.some(st => st.act === 'in') })),
  }, weekend, goodVi);

  view().innerHTML = `<div class="sw-game" id="swGame">
    <canvas class="sw-3d" id="sw3d" aria-hidden="true" hidden></canvas>
    <svg class="sw-svg" id="swSvg" role="img" aria-label="Khu phố ở Seoul">
      <g id="swCam"><g id="swFloor"></g><g id="swBack"></g><g id="swMe"></g><g id="swFront"></g><g id="swMark"></g></g>
      <rect id="swNight" width="100%" height="100%" fill="#0b1a3a" opacity="0" pointer-events="none"/>
    </svg>
    <canvas class="sw-wx" id="swWx" aria-hidden="true" hidden></canvas>
    <div class="sw-bubs" id="swBubs" aria-live="polite"></div>
    <div class="sw-hud" id="swHud">
      <a class="sw-hb" href="#practice" aria-label="Thoát, về Luyện tập">‹</a>
      <span class="sw-clock" id="swClock"></span>
      <span class="sw-cash" id="swCash"></span>
      <button class="sw-hb" type="button" id="swTasksBtn" aria-label="Việc hôm nay">📋<b class="sw-badge" id="swBadge"></b></button>
      <a class="sw-hb" href="#seoul-ten" aria-label="Đổi tên, nhân vật">⚙️</a>
    </div>
    <button class="sw-season" type="button" id="swSeason">${{ spring: '🌸', summer: '🌻', autumn: '🍂', winter: '❄️' }[season]} ${seasonName}<br>${sky.icon} <span class="gm-ko">${sky.ko}</span></button>
    <button class="sw-quest" type="button" id="swQuest" hidden></button>
    <button class="sw-quest sw-phone" type="button" id="swPhone" hidden></button>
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
  const outdoors = () => ['pho', 'pho-cty', 'cong-vien', 'cho', 'song-han'].includes(T.loc);
  // Khoảng từ chân lên dấu 💬 trên đầu (người trong cảnh 3D nhỏ hơn bản SVG). Trời mưa ai ở ngoài cũng che ô, dấu và bong bóng nằm trên ô.
  const headY = () => (in3d() ? (weather === 'mua' && outdoors() ? 78 : 62) : 82);
  // Mưa, tuyết rơi trước khung cảnh ngoài trời (máy đặt giảm chuyển động thì không vẽ).
  const drops = weather === 'quang' || reduceMotion ? null : fall($('#swWx'), weather);

  // ---- Trạng thái chơi
  let x = T.x, y = T.y, dir = 'down', frame = 0, path = [], pending = null, raf = 0, last = 0;
  const keys = new Set();
  let locked = T.end, stopTalk = null, buzzed = true, sheetMode = '';
  // Khung nhìn (đơn vị bản đồ), tỉ lệ đơn vị/px, phần bị thanh trên và hộp dưới che.
  const vw = { w: 360, h: 640, top: 0, bottom: 0 };
  let scale = 1;
  const t0 = Date.now();
  const timers = new Set();
  const later = (fn, ms) => { const t = setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

  const map = () => MAP[T.loc];
  // Người chỉ có mặt theo giờ (`hours`); người trên phố, ở ga chỉ xuất hiện khi có cảnh đã mở hoặc đã từng nói chuyện (met). Vùng chạm = quanh hình người.
  const met = id => { const sc = sceneOf(id); return !!sc && !!ctx.seen[sc.id]; };
  const indoorsWork = () => ['cong-ty', 'quan-an', 'ngan-hang', 'benh-vien', 'nha-dat'].includes(T.loc);
  // Khách tới phòng, giám đốc phỏng vấn (`khi`): chỉ có mặt khi cảnh của họ đang mở hoặc vừa chơi hôm nay.
  const called = s => s.khi.some(id => open(id) || T.did[id]) && present(s, T.t, weekend);
  const home = () => homeOf(state.world.seen);
  // Hàng xóm (`sang`): đang ở trong phòng bạn thì không đứng ngoài phố nữa.
  const visiting = id => !!MAP[home()]?.spots.some(s => s.id === id && s.khi && called(s));
  // Minji ở rạp: chỉ khi có hẹn, tới trước giờ hẹn một chút và đợi bạn; xem phim xong, bạn ra khỏi rạp thì cô ấy cũng về.
  const minjiHere = () => T.hen > 0 && T.t >= T.hen - EARLY && !T.did['minji-ve'];
  const spots = () => map().spots.filter(s => s.kind !== 'npc' || (s.khi ? called(s) : s.hen ? minjiHere() : (!s.moi || T.did[s.moi]) && !(s.sang && visiting(s.id)) && present(s, T.t, weekend) && (s.staff || indoorsWork() || (s.scenes || []).some(id => open(id) || met(id)))))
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
    // Chừa mép dưới cho thanh vuốt của điện thoại để cửa ở sát mép vẫn dễ chạm.
    vw.bottom = sheet.hidden ? 28 * scale : (H - sheet.getBoundingClientRect().top + game.getBoundingClientRect().top) * scale;
    stage?.resize(W, H);
    drops?.size(W, H);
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
    drops?.stop();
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
    game.dataset.season = season;
    const part = slotAt(T.t);
    const left = tasks().filter(t => !t.done && !t.opt && t.slot === part).length;
    $('#swBadge').textContent = left || '';
    // Ánh sáng môi trường đổi theo giờ ở các cảnh ngoài trời.
    const shade = $('#swNight');
    if (in3d()) stage.light(T.t);
    const dusk = T.t >= 16 * 60 && T.t < OFF;
    const dawn = T.t < 8 * 60;
    shade.setAttribute('fill', dusk ? '#e98a55' : dawn ? '#e8ba78' : '#0b1a3a');
    shade.setAttribute('opacity', !outdoors() || in3d() ? 0 : dusk ? 0.12 : dawn ? 0.07 : T.t < OFF ? (weather === 'mua' ? 0.16 : 0) : T.t < OFF + 120 ? 0.2 : 0.36);
    // Việc tìm biển: nút nghe lại từ cần tìm, nằm ngay dưới thanh trên.
    const q = $('#swQuest'), i = signOn && !T.end ? signNext() : -1;
    q.hidden = i < 0;
    const ph = $('#swPhone'), msg = !locked && phoneScene();
    ph.hidden = !msg;
    if (msg) ph.textContent = `📱 ${PEOPLE[msg.npc].name}: 1 tin nhắn`;
    if (i >= 0) { q.dataset.ko = signList[i]; q.textContent = `🔍 Tìm biển ${i + 1}/${signList.length} · 🔊 Nghe`; }
  };
  // Tin nhắn cuối tuần của Minji: rủ xem phim (trả lời được tới 14:00), rủ ra sông Hàn (17:00–21:00, khi không còn hẹn ở rạp).
  const phoneScene = () => {
    if (!weekend || T.end) return null;
    const part = T.t < 14 * 60 ? 'sang' : T.t >= 17 * 60 && T.t < 21 * 60 && (!T.hen || T.did['minji-ve']) ? 'toi' : '';
    return part && talkScene(scenes, PHONE.scenes, { ...ctx, weekend }, T.did, part);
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
    const opts = { closed: closed(), cup: T.cup, season, weather };
    drops?.run(outdoors());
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
    // 💬 trên đầu người còn chuyện để nói lúc này (📖 nếu là cốt truyện), 📧 ở bàn có việc mới, 📄 khi có tài liệu chờ lấy/đưa, 🔔 khi có đồ chờ lấy.
    const part = slotAt(T.t);
    // Vừa vui, không hiểu hay phật ý thì hiện biểu tượng cảm xúc thay cho 💬.
    const feel = s => EMO[mood[whoOf(s)]];
    const now = { ...ctx, weekend };
    const marks = npcs.filter(s => !feel(s) && !s.staff).flatMap(s => {
      const sc = s.hen ? (!T.did['gap-minji'] || afterFilm()) && {} : talkScene(scenes, s.scenes, now, T.did, part);
      return sc ? [[s.pos[0], s.pos[1] - headY(), sc.chapter ? '📖' : '💬']] : [];
    });
    for (const s of npcs) if (feel(s)) marks.push([s.pos[0] + 16, s.pos[1] - headY() + 6, feel(s)]);
    for (const s of all) {
      if (s.kind === 'door' && ROOMS[s.to] && s.to === home()) marks.push([s.at[0], s.at[1] - 24, '🏠']);
      if (s.kind === 'train' && weekend && s.lines) marks.push([s.at[0], s.at[1] - 24, '🚇']);
      if (s.kind === 'desk' && deskItems(s).length) marks.push([s.at[0], s.hit[1] - 4, '📧']);
      if (s.kind === 'printer' && T.did['in-cho'] && !T.did['in-cam']) marks.push([s.at[0], s.hit[1] - 4, '📄']);
      if (s.id === 'ba-kim' && canGive()) marks.push([s.pos[0] - 16, s.pos[1] - headY(), '🧺']);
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
    if (in3d()) { stage.hero(me, x, y, { frame, dir, talking: sheetMode === 'talk' || sheetMode === 'summary' }); stage.view(camXY, vw, T.t); game.dataset.at = `${x.toFixed(1)},${y.toFixed(1)}`; } else $('#swMe').innerHTML = walker(me, x, y, { frame, dir });
    drops?.cam(camXY[0] / scale, camXY[1] / scale);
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
    b.off = later(() => { if (bubbles.delete(b)) el.remove(); }, ms);
  };
  const clearBubbles = () => { for (const b of bubbles) b.el.remove(); bubbles.clear(); };
  const npcSay = (who, ko, vi = '') => {
    const s = spots().find(p => whoOf(p) === who);
    if (s?.pos) bubble(who, s.pos[0], s.pos[1] - headY() + 6, `<span class="gm-ko">${esc(ko)}</span>${vi ? `<small class="sw-bvi">${esc(vi)}</small>` : ''}`, { ms: vi ? 4200 : 3200 });
    say(ko);
  };
  // Câu của người chơi nằm dưới chân, không che mặt người đối diện.
  const meSay = (ko, bad) => bubble('me', x, y + 10, `<span class="gm-ko">${esc(ko)}</span>`, { cls: bad ? 'me bad' : 'me', ms: bad ? 2000 : 1600 });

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
    bubble('vat', wx, Math.max(wy - 12, camXY[1] + vw.top + 72 * scale), `<span class="gm-ko">${esc(t.ko)}</span><small class="sw-bvi">${esc(t.vi)}</small>${state.srs[t.ko] ? '<small class="sw-has">✓ Đã có trong Flashcard</small>' : `<button class="sw-add" type="button" data-ko="${esc(t.ko)}" data-vi="${esc(t.vi)}">＋ Flashcard</button>`}`, { cls: 'thing', ms: 3000 });
    say(t.ko);
    if (!state.world.tu?.[t.ko]) saveWorld(keepFirst(state.world, 'tu', t.ko, date));
  };
  bubs.addEventListener('click', e => {
    const b = e.target.closest('.sw-add');
    if (!b) return;
    addToDeck([{ ko: b.dataset.ko, vi: b.dataset.vi }], 'Seoul');
    const bub = [...bubbles].find(x => x.el.contains(b));
    b.outerHTML = '<small class="sw-has" role="status">✓ Đã thêm vào Flashcard</small>';
    if (!bub) return;
    // Thêm xong thì chỉ giữ đủ lâu để đọc lời báo (bỏ hẹn giờ cũ, kẻo bấm muộn thì tắt ngay).
    clearTimeout(bub.off);
    timers.delete(bub.off);
    later(() => { if (bubbles.delete(bub)) bub.el.remove(); }, 900);
  });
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
    const t = s?.kind === 'sign' || body ? null : thingAt(T.loc, wx, wy, in3d(), season === 'winter');
    if (t?.solo || (t && !s && !t.walk)) { nameThing(t, wx, wy); return; }
    // Vạch qua đường là chỗ đi lại: chỉ nêu tên lần chạm đầu.
    if (t && (s || !named.has(t.kind))) nameThing(t, wx, wy);
    if (s) {
      if (Math.hypot(s.at[0] - x, s.at[1] - y) <= 30) { startWalk(); doSpot(s); } else walkTo(s.at, s);
    } else walkTo([wx, wy]);
  });
  const KEYS = { ArrowUp: '0,-1', ArrowDown: '0,1', ArrowLeft: '-1,0', ArrowRight: '1,0', w: '0,-1', s: '0,1', a: '-1,0', d: '1,0' };
  const typing = e => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  function keyDown(e) {
    // Esc đóng menu việc, hoặc hộp kệ/menu/xác nhận (hội thoại thì như bấm ✕; tổng kết phải bấm nút trong hộp).
    if (e.key === 'Escape' && !e.isComposing) {
      if (!drawer.hidden) closeDrawer();
      else if (sheetMode === 'talk') $('#tkClose')?.click();
      else if (['shelf', 'menu', 'confirm', 'desk'].includes(sheetMode)) closeSheet();
      return;
    }
    if (typing(e) || locked) return;
    const d = KEYS[e.key];
    if (d) { e.preventDefault(); startWalk(); keys.add(d); wake(); }
    else if ((e.key === 'Enter' || e.key === ' ') && e.target === document.body) {
      // Bàn phím: làm việc ở chỗ đang đứng gần (cửa, người, kệ…).
      const near = spotNear(spots(), x, y);
      if (near) { e.preventDefault(); doSpot(near); }
    }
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
    fit();
    return sheet;
  }
  function closeSheet() {
    sheetMode = '';
    sheet.hidden = true;
    sheet.innerHTML = '';
    fit();
  }
  const closeBtn = '<button class="sw-x" type="button" data-close aria-label="Đóng">✕</button>';
  sheet.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeSheet(); });

  const bagHtml = () => (T.loc === 'cho' ? `<p class="sw-bag">🧺 Giỏ: ${Object.keys(T.cho).length ? `${Object.entries(T.cho).map(([k, n]) => `<b class="gm-ko">${esc(k)}</b> × ${n}`).join(', ')} = ${won(cartTotal(stall, T.cho))}` : 'trống'}</p>` : T.loc === 'tien-loi' ? `<p class="sw-bag">🧺 Giỏ: ${T.bag.length ? T.bag.map(k => `<b class="gm-ko">${esc(k)}</b>`).join(', ') : 'trống'}</p>` : '');
  // Nơi và người còn khoá trên bản đồ: báo rõ học tới đâu thì mở (người học Nhập môn chưa mở được gì).
  const mapScenes = [...new Set([...Object.values(MAP).flatMap(idsOf), ...PHONE.scenes])];
  const soon = [
    ...(level < 1 && !signOn ? [{ lv: 0, after: SIGN_AFTER, task: 'Nghe rồi tìm biển hiệu trên phố' }] : []),
    ...upcomingScenes(scenes, mapScenes, ctx),
  ];
  const when = s => (s.after ? `Buổi ${s.after} ${levelName(s.lv)}` : s.lv === 0 ? 'Nhập môn' : `Khi lên ${levelName(s.lv)}`);
  const soonHtml = () => {
    const intro = level < 1
      ? '<p class="sw-tip warn">🔤 Bạn đang học <b>Nhập môn</b>: khu phố dùng bản dễ, chỉ cần đọc chữ Hàn và vài câu chào đã học. Chạm vào biển hiệu để nghe đọc. Lên Sơ cấp 1 bạn sẽ nói chuyện đầy đủ hơn.</p>'
      : !mapScenes.some(id => { const s = sceneOf(id); return s && sceneOpen(s, ctx); }) ? '<p class="sw-tip warn">Khu phố chưa có ai để nói chuyện: học thêm vài buổi Sơ cấp 1 để mở người và nơi đầu tiên.</p>' : '';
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
  // Menu bên phải có hai mặt: Việc hôm nay, hoặc Sổ hành trình đang mở ở trang `bookPage`.
  let bookPage = '';
  drawer.addEventListener('click', e => {
    const mua = e.target.closest('[data-mua]')?.dataset.mua;
    if (mua) {
      const { 'mua-2': _, ...seen } = state.world.seen || {};
      save({ ...state.world, seen: mua === 'mua-2' ? { ...seen, 'mua-2': date } : seen });
      drawNpcs(); drawDrawer(); drawer.scrollTop = 0;
      return;
    }
    const page = e.target.closest('[data-page]')?.dataset.page;
    if (page !== undefined || e.target.closest('#swBookBack')) { bookPage = page || ''; drawDrawer(); drawer.scrollTop = 0; }
  });
  function drawDrawer() {
    drawer.setAttribute('aria-label', bookPage ? 'Sổ hành trình' : 'Việc hôm nay');
    if (bookPage) {
      drawer.innerHTML = bookHtml(bookPage, state.world, ctx, fills());
      $('#swDClose').onclick = closeDrawer;
      return;
    }
    drawer.innerHTML = `<div class="sw-dhead"><h2>📋 Việc hôm nay</h2><button class="sw-x" type="button" id="swDClose" aria-label="Đóng">✕</button></div>
      <p class="sw-dsub">${esc(dayName(date))} · ngày ${state.world.day} ở Seoul · ${seasonName} · ${sky.icon} ${sky.vi.toLowerCase()}</p>
      ${fresh && T.t === START ? `<p class="sw-tip ok">💰 Ngày mới ở Seoul: ví được nạp ${won(cashTotal(DAILY_CASH))}${paid ? `, thêm ${won(cashTotal(WEEK_PAY))} lương tuần vì tuần này bạn có đi làm` : ''}.</p>` : ''}
      ${T.t === START && !T.end ? `<p class="sw-tip ok">${weekend ? `Cuối tuần rồi, muốn đi đâu tùy bạn! Xuống ga 강남, lên tàu 주말 노선 để tới công viên, chợ, rạp phim hoặc sông Hàn (đẹp nhất buổi tối). Muốn thời gian trôi nhanh thì về nhà nghỉ hoặc ngồi ghế.${open('di-dao-minji') ? ' Buổi sáng Minji thường đi dạo ở công viên.' : ''}` : `Chào buổi sáng, ${esc(state.world.vi)}! 9:00 phải có mặt ở công ty: xuống ga 강남 bên kia đường, đi tàu 1 ga tới 역삼.`}</p>` : ''}
      ${bookCard(ctx)}
      ${tasksHtml()}
      ${bagHtml()}
      ${soonHtml()}
      <p class="hint">Chạm vào cửa, người hay kệ hàng để tự đi tới đó rồi làm việc ở đó (máy tính: dùng thêm được phím mũi tên, Enter khi đứng gần). Chạm vào đồ vật (cây, đèn, xe, bàn…) để biết tên tiếng Hàn. Mỗi việc tốn vài phút trong game.</p>
      <p><a class="btn" href="#huong-dan-seoul">📖 Cách chơi</a></p>`;
    $('#swDClose').onclick = closeDrawer;
  }
  function openDrawer() { bookPage = ''; drawDrawer(); drawer.hidden = false; $('#swShade').hidden = false; }
  function closeDrawer() { drawer.hidden = true; $('#swShade').hidden = true; }
  $('#swTasksBtn').onclick = () => (drawer.hidden ? openDrawer() : closeDrawer());
  $('#swShade').onclick = closeDrawer;
  const refresh = () => { drawHud(); if (!drawer.hidden) drawDrawer(); };

  function shelfPanel(s) {
    if (T.loc === 'cho') return stallPanel(s);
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

  function menuPanel(s) {
    if (s.shelf === 've') return timesPanel();
    const list = goods[T.loc] || [];
    openSheet('menu', `<div class="sw-shead"><h2 class="sw-h">메뉴 · Menu</h2>${closeBtn}</div>
      <ul class="sw-menu">${list.map(g => `<li><button class="ko" type="button" data-say="${esc(g.ko)}">${esc(g.ko)}</button><span>${won(g.price)}</span></li>`).join('')}</ul>
      <p class="hint">Chạm tên món để nghe. ${T.loc === 'quan-an' ? 'Giờ trưa (12:00–13:00) gọi món với cô chủ ở quầy 계산.' : 'Gọi món ở quầy 주문하는 곳.'}</p>`);
  }

  // ---- Chợ: chọn món và số lượng ở sạp, rồi nói với cô bán hàng (trả giá, trả tiền).
  function stallPanel(s) {
    const items = stall.filter(g => g.shelf === s.shelf);
    openSheet('shelf', `<div class="sw-shead"><h2 class="sw-h">${esc(s.vi)}</h2>${closeBtn}</div>
      <ul class="sw-qty">${items.map(g => `<li><button class="ko" type="button" data-say="${esc(g.ko)}">${esc(g.ko)}</button><small>${won(g.price)}</small>
        <button class="sw-step" type="button" data-ko="${esc(g.ko)}" data-d="-1" aria-label="Bớt ${esc(g.ko)}"${T.cho[g.ko] ? '' : ' disabled'}>−</button><b>${T.cho[g.ko] || 0}</b>
        <button class="sw-step" type="button" data-ko="${esc(g.ko)}" data-d="1" aria-label="Thêm ${esc(g.ko)}"${(T.cho[g.ko] || 0) < QTY_MAX ? '' : ' disabled'}>+</button></li>`).join('')}</ul>
      ${bagHtml()}
      <p class="hint">Bấm tên món để nghe. Chọn đủ số lượng (xem 📋) rồi tới chỗ cô bán hàng đứng giữa hai sạp để mua.</p>`);
    sheet.querySelectorAll('.sw-step').forEach(b => (b.onclick = () => {
      const k = b.dataset.ko, n = Math.max(0, Math.min(QTY_MAX, (T.cho[k] || 0) + Number(b.dataset.d)));
      if (n) T.cho[k] = n; else delete T.cho[k];
      if (b.dataset.d === '1') { say(k); addTime(COST.pick); }
      save();
      const top = sheet.scrollTop;
      stallPanel(s);
      sheet.scrollTop = top;
    }));
  }
  function buyAtStall() {
    if (!open('cho-mua')) return toast(sceneLock(sceneOf('cho-mua'), ctx));
    if (!Object.keys(T.cho).length) { greet('ban-trai-cay'); return toast('Giỏ đang trống. Chạm vào sạp trái cây 과일 hoặc rau 채소 để chọn món trước.'); }
    const sc = sceneOf('cho-mua'), full = cartTotal(stall, T.cho), less = haggle(full), total = sc.lv === 0 ? full : less;
    startTalk(sc, { ...cartFills(T.cho), ...wonFills(full), 'giá-bớt': sino(less), 'giá-bớt-số': less.toLocaleString('de-DE') }, total, () => {
      T.da = addCart(T.da, T.cho);
      T.cho = {};
      if (level >= 1 && !kimAsked()) return;
      const miss = cartMissing(errand, T.da);
      if (Object.keys(miss).length) return toast(`Còn thiếu: ${cartVi(miss, goodVi)}. Mua thêm ở sạp nhé.`);
      if (T.did['cho-du']) return;
      T.did['cho-du'] = true;
      points(10);
      toast(level < 1 ? '🧺 Mua đủ đồ trong danh sách! +10 điểm' : '🧺 Mua đủ đồ cho bà Kim! +10 điểm. Mang về cho bà trước 21:00 nhé.');
    });
  }
  const wonFills = n => ({ 'giá': sino(n), 'giá-số': n.toLocaleString('de-DE') });
  const cartFills = c => ({ 'đếm': cartKo(c), 'đếm-sai': cartKo(c, true), 'đếm-vi': cartVi(c, goodVi) });
  // Mua đủ đồ bà Kim nhờ mà chưa đưa.
  const canGive = () => kimAsked() && bought() && !T.did['cho-dua'];
  function giveKim() {
    T.did['cho-dua'] = true;
    addTime(COST.talk);
    points(15);
    // Chơi lại cùng ngày thì không cộng độ thân lần nữa.
    const again = state.world.seen?.['cho-dua'] === date;
    save(markSeen(again ? state.world : bumpRel(state.world, { 'ba-kim': 1 }), 'cho-dua', date));
    drawNpcs({ 'ba-kim': 'vui' });
    refresh();
    npcSay('ba-kim', fillText('아이고, 고마워요! 우리 {tên} 씨 최고예요!', fills()), 'Ôi, cảm ơn cháu! Cháu là nhất!');
    toast(`🧺 Đã đưa đồ cho bà Kim. +15 điểm${again ? '' : ' · ❤️ thân hơn'}`);
  }

  // Chọn một món từ danh sách (chữ Hàn, giá) rồi nói với người bán.
  function pickPanel(title, list, hint, onPick, note = () => '') {
    openSheet('menu', `<div class="sw-shead"><h2 class="sw-h">${title}</h2>${closeBtn}</div>
      <div class="sw-inbox">${list.map((g, i) => `<button class="sw-mail sw-choose" type="button" data-i="${i}"${note(g) === null ? ' disabled' : ''}><b class="gm-ko">${esc(g.ko)}</b><span>${won(g.price)}</span><small>${esc(note(g) ?? 'Hôm nay hết suất')}</small></button>`).join('')}</div>
      <p class="hint">${hint}</p>`);
    sheet.querySelectorAll('[data-i]').forEach(b => (b.onclick = () => onPick(list[+b.dataset.i])));
  }
  function snackBar() {
    if (!open('an-vat')) return toast(sceneLock(sceneOf('an-vat'), ctx));
    pickPanel('분식 · Đồ ăn vặt', snacks, `${snacks.some(g => g.snow) ? '🌨️ Hôm nay tuyết rơi nên có thêm 붕어빵 nóng. ' : ''}Chọn món muốn ăn rồi gọi với cô bán hàng.`, g => startTalk(sceneOf('an-vat'), { 'món': g.ko, 'món-vi': g.vi.toLowerCase(), ...wonFills(g.price) }, g.price, null));
  }

  // ---- Rạp phim: bảng giờ chiếu, mua vé, tìm đúng phòng và ghế.
  const clock12 = t => `${t < LUNCH ? '오전' : '오후'} ${((Math.floor(t / 60) + 11) % 12) + 1}:${String(t % 60).padStart(2, '0')}`;
  const seatKo = v => `${v.r}열 ${sino(v.s)} 번`;
  function timesPanel() {
    openSheet('menu', `<div class="sw-shead"><h2 class="sw-h">🎬 상영 시간표 · Giờ chiếu</h2>${closeBtn}</div>
      <ul class="sw-menu">${films.map(f => `<li class="sw-film"><button class="ko" type="button" data-say="${esc(f.ko)}">${esc(f.ko)}</button><span>${f.hall}관</span>
        <small>${f.times.filter(t => t >= T.t).slice(0, 3).map(clock12).join(' · ') || '매진 (hết suất)'}</small></li>`).join('')}</ul>
      <p class="hint">오전 = sáng, 오후 = chiều tối, 관 = phòng chiếu. Mua vé ở quầy 매표소.</p>`);
  }
  function ticketDesk() {
    if (!open('mua-ve')) return toast(sceneLock(sceneOf('mua-ve'), ctx));
    if (T.ve) { npcSay('nv-rap', `${sino(T.ve.h)} 관, ${seatKo(T.ve)}입니다.`); return toast(`🎟️ Bạn đã có vé phim ${T.ve.p}, chiếu lúc ${clockText(T.ve.t)}.`); }
    pickPanel('🎟️ 매표소 · Mua vé', films, 'Giờ ghi dưới tên phim là suất sắp chiếu. Chọn phim rồi nói với nhân viên.', f => {
      const t = nextShow(f, T.t), [r, n] = seatOf(date, f.ko), v = { p: f.ko, t, h: f.hall, r, s: n };
      startTalk(sceneOf('mua-ve'), {
        phim: f.ko, 'phim-vi': `"${f.vi}"`, 'giờ': timeKo(t), 'giờ-số': clockText(t), 'phòng': sino(v.h), 'phòng-số': v.h, 'ghế': seatKo(v), 'ghế-số': `hàng ${r} số ${n}`, ...wonFills(f.price),
      }, f.price, () => { T.ve = v; drawNpcs(); });
    }, f => { const t = nextShow(f, T.t); return t === null ? null : clock12(t); });
  }
  function snackDesk() {
    if (!open('mua-bap')) return toast(sceneLock(sceneOf('mua-bap'), ctx));
    if (T.did['mua-bap']) return greet('nv-rap-bap');
    const total = popcorn.reduce((n, g) => n + g.price, 0);
    startTalk(sceneOf('mua-bap'), wonFills(total), total, null);
  }
  // ---- Sông Hàn: mua mì ở quầy, tự nấu ở máy (bấm các bước đúng thứ tự).
  function ramenStall() {
    if (!open('mi-song-han')) return toast(sceneLock(sceneOf('mi-song-han'), ctx));
    if (T.did['mi-song-han']) { greet('nv-song-han'); return T.did['an-mi'] ? undefined : toast('🍜 Mang mì ra máy nấu 라면 기계 bên cạnh quầy.'); }
    const total = (goods['song-han'] || []).reduce((n, g) => n + g.price, 0);
    startTalk(sceneOf('mi-song-han'), wonFills(total), total, null);
  }
  function cookPanel() {
    if (!T.did['mi-song-han']) return toast('Chưa có mì. Mua ở quầy 편의점 bên trái trước.');
    if (T.did['an-mi']) return toast('Bạn đã ăn mì rồi. Ngồi ghế ngắm sông một lát nhé!');
    let at = 0, wrong = 0;
    openSheet('confirm', `<div class="sw-shead"><h2 class="sw-h">🍜 라면 기계 · Nấu mì</h2>${closeBtn}</div>
      <p class="hint">Bấm các bước theo đúng thứ tự nấu mì.</p>
      <div class="sw-inbox">${ramenOrder(date).map(i => `<button class="sw-mail sw-choose" type="button" data-step="${i}"><b class="gm-ko">${esc(RAMEN[i][0])}</b><span></span><small${level < 1 ? '' : ' hidden'}>${esc(RAMEN[i][1])}</small></button>`).join('')}</div>
      <p class="sw-tip bad" id="swCook" role="status" hidden></p>`);
    sheet.querySelectorAll('[data-step]').forEach(b => (b.onclick = () => {
      const i = +b.dataset.step, msg = $('#swCook');
      say(RAMEN[i][0]);
      b.querySelector('small').hidden = false;
      if (i !== at) {
        wrong++;
        msg.hidden = false;
        msg.textContent = `Chưa tới bước này. ${at ? `Vừa xong: ${RAMEN[at - 1][1]}` : 'Bước đầu tiên là gì nhỉ?'}`;
        return;
      }
      msg.hidden = true;
      b.disabled = true;
      b.querySelector('span').textContent = `✓ ${++at}`;
      if (at === RAMEN.length) later(() => eatRamen(wrong), 900);
    }));
  }
  function eatRamen(wrong) {
    // Đã đóng bảng hoặc đang làm việc khác thì thôi, lát nữa nấu lại.
    if (T.did['an-mi'] || T.end || !$('#swCook')) return;
    T.did['an-mi'] = true;
    closeSheet();
    const n = wrong ? 5 : 10;
    points(n);
    addTime(20);
    save(markSeen(state.world, 'an-mi', date));
    refresh();
    toast(`🍜 Ăn mì bên sông Hàn, ngon tuyệt! +${n} điểm`);
  }
  // Tới chỗ hẹn: muộn quá LATE phút thì Minji phật ý (−1, một lần mỗi ngày) nhưng vẫn đi xem cùng.
  function meetMinji() {
    const late = Math.floor(T.t - T.hen), bad = late > LATE;
    T.did['gap-minji'] = true;
    addTime(COST.talk);
    if (!bad) points(10);
    save(bad ? missMinji() : state.world);
    drawNpcs({ minji: bad ? 'buc' : 'vui' });
    refresh();
    npcSay('minji', bad ? '왜 이렇게 늦었어요? 많이 기다렸어요.' : '왔어요? 저도 지금 왔어요!', bad ? 'Sao muộn thế? Mình đợi mãi.' : 'Bạn tới rồi à? Mình cũng vừa tới!');
    toast(bad ? `⏰ Trễ hẹn ${late} phút: Minji hơi phật ý, nhưng vẫn đi xem cùng bạn.` : '✅ Tới đúng hẹn! +10 điểm');
    later(() => { if (T.loc === 'rap-phim' && !locked && !T.ve) sayWish(); }, 4600);
  }
  /** Độ thân với Minji −1 vì trễ hoặc bỏ hẹn, mỗi ngày chỉ trừ một lần (chơi lại không trừ nữa). */
  const missMinji = () => (state.world.seen?.['tre-hen'] === date ? state.world : markSeen(bumpRel(state.world, { minji: -1 }), 'tre-hen', date));
  const sayWish = () => { const f = wishFilm(films, date); npcSay('minji', `저는 "${f.ko}" 보고 싶어요!`, `Mình muốn xem "${f.vi}"!`); };
  // Đã xem phim cùng Minji mà chưa nói chuyện (đóng hội thoại để sau).
  const afterFilm = () => T.did['xem-cung'] && !T.did['sau-phim'] && open('sau-phim');
  function minjiAtCinema() {
    if (!T.did['gap-minji']) return meetMinji();
    if (afterFilm()) return startTalk(sceneOf('sau-phim'), {}, 0, null);
    if (T.did['xem-phim']) return greet('minji');
    if (!T.ve) return sayWish();
    npcSay('minji', '몇 관이에요? 같이 들어가요!', 'Phòng số mấy? Mình vào cùng nhau nhé!');
  }
  function hall(s) {
    if (!T.ve) return toast('Chưa có vé. Mua ở quầy 매표소 trước.');
    if (s.n !== T.ve.h) {
      addTime(COST.retry);
      bubble('sign', s.at[0], s.hit[1] + 40, `<span class="gm-ko">여기는 ${sino(s.n)} 관이에요.</span>`, { ms: 3000 });
      say(`여기는 ${sino(s.n)} 관이에요.`);
      return toast('Nhầm phòng rồi! Chạm vào nhân viên quầy vé để nghe lại số phòng.');
    }
    if (minjiHere() && !T.did['gap-minji']) return toast('Minji đang đợi ở sảnh, ra gặp bạn ấy trước đã.');
    // Vào muộn quá thì nhân viên đổi sang suất sau, không mất tiền.
    if (T.t > T.ve.t + 60) {
      const next = nextShow(films.find(f => f.ko === T.ve.p) || { times: [] }, T.t);
      T.ve = next === null ? null : { ...T.ve, t: next };
      save(); drawNpcs();
      return toast(next === null ? 'Phim đã chiếu xong và hôm nay hết suất rồi.' : `Suất này sắp hết phim. Nhân viên đổi cho bạn sang suất ${clockText(next)}, bấm vào phòng lần nữa để vào.`);
    }
    seatPanel();
  }
  function seatPanel() {
    const v = T.ve, ko = seatKo(v);
    openSheet('confirm', `<div class="sw-shead"><h2 class="sw-h">🎟️ Tìm ghế của bạn</h2>${closeBtn}</div>
      <p><button class="ko" type="button" data-say="${esc(ko)}">${esc(ko)} 🔊</button></p>
      <div class="sw-screen">스크린</div>
      <div class="sw-seats">${SEAT_ROWS.map(r => `<b>${r}</b>${Array.from({ length: SEAT_COLS }, (_, i) => `<button type="button" data-seat="${r}${i + 1}" aria-label="Hàng ${r} ghế ${i + 1}">${i + 1}</button>`).join('')}`).join('')}</div>
      <p class="sw-tip bad" id="swSeatMsg" hidden></p>
      <p class="hint">열 = hàng, 번 = số. Vào ghế là phim bắt đầu${T.t < v.t ? ` (đợi tới ${clockText(v.t)})` : ''}.</p>`);
    say(ko);
    let wrong = 0;
    sheet.querySelectorAll('[data-seat]').forEach(b => (b.onclick = () => {
      if (b.dataset.seat === v.r + v.s) return watch(!wrong);
      wrong++;
      b.disabled = true;
      const m = $('#swSeatMsg');
      m.hidden = false;
      m.innerHTML = `<span class="gm-ko">여기 제 자리예요.</span> Ghế này của người khác. Nghe lại: ${esc(v.r)}열, ${esc(sino(v.s))} 번.`;
      say('여기 제 자리예요.');
    }));
  }
  function watch(first) {
    const v = T.ve, withMinji = !!T.did['gap-minji'] && minjiHere() && !T.did['xem-phim'];
    T.ve = null;
    const again = T.did['xem-phim'];
    T.did['xem-phim'] = true;
    if (withMinji) T.did['xem-cung'] = true;
    if (!again) points(first ? 15 : 8);
    closeSheet();
    saveWorld(markSeen(state.world, 'xem-phim', date));
    const wish = withMinji && wishFilm(films, date).ko === v.p;
    if (wish) points(5);
    addTime(Math.max(20, v.t + FILM_LEN - T.t));
    save();
    drawPlace();
    refresh();
    if (T.end) return;
    toast(`🎬 Xem xong phim ${v.p}, bây giờ là ${clockText(T.t)}.${again ? '' : ` +${(first ? 15 : 8) + (wish ? 5 : 0)} điểm`}${wish ? ' (đúng phim Minji muốn xem)' : ''}`);
    if (withMinji && afterFilm()) startTalk(sceneOf('sau-phim'), {}, 0, null);
  }

  // ---- Nghỉ cho qua giờ (ghế ngoài trời, ghế chờ ở rạp, ở nhà ngày cuối tuần).
  const restTimes = () => {
    const l = [[Math.floor(T.t) + 30, '30 phút'], ...[LUNCH, BACK, 15 * 60, OFF, 20 * 60].filter(t => t > T.t + 5).map(t => [t, `tới ${clockText(t)}`])];
    const meet = T.hen > 0 && !T.did['gap-minji'], stop = meet ? T.hen - 5 : T.ve?.t;
    if (stop > T.t + 1) l.splice(1, 0, [stop, `tới ${clockText(stop)} (${meet ? 'sắp tới giờ hẹn Minji' : 'giờ chiếu phim'})`]);
    return l;
  };
  function restPanel(title) {
    openSheet('confirm', `<div class="sw-shead"><h2 class="sw-h">${title}</h2>${closeBtn}</div>
      <div class="acts">${restTimes().slice(0, 5).map(([t, label]) => `<button class="btn" type="button" data-t="${t}">⏩ ${label}</button>`).join('')}</div>`);
    bindRest();
  }
  const bindRest = () => sheet.querySelectorAll('[data-t]').forEach(b => (b.onclick = () => {
    closeSheet();
    addTime(Math.max(0, +b.dataset.t - T.t));
    save();
    if (T.end) return;
    drawPlace();
    refresh();
    toast(`⏰ Bây giờ là ${clockText(T.t)}.`);
  }));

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
    if (s.kind === 'look') return menuPanel(s);
    if (s.kind === 'hall') return hall(s);
    if (s.kind === 'cook') return cookPanel();
    if (s.kind === 'rest') return restPanel('🪑 Ngồi nghỉ một lát');
    if (s.kind === 'sign') return readSign(s);
    if (s.kind === 'pickup') return pickup();
    if (s.kind === 'npc') return npc(s);
    if (s.kind === 'train') return train(s);
    if (s.kind === 'desk') return deskPanel(s);
    if (s.kind === 'printer') return printer();
    if (s.kind === 'number') return takeNumber();
    if (s.kind === 'bed') return T.loc === home() ? sleepPanel() : toast('Phòng này chưa phải nhà bạn, đừng ngủ thử nhé!');
  }

  // Máy lấy số ở ngân hàng: có số mới tới quầy được (mỗi ngày một số).
  function takeNumber() {
    const n = 11 + (state.world.day % 20), ko = `${sino(n)} 번`;
    if (!T.did['lay-so']) { T.did['lay-so'] = true; addTime(COST.wait); save(); }
    say(ko);
    toast(`🎫 Số của bạn: ${n}번 (${ko}). Tới quầy 은행 nhé.`);
  }

  // Sang nơi khác: đứng ở cửa dẫn về nơi vừa rời (vd. ra phố thì đứng trước cửa hàng vừa ra).
  function goTo(to, note = '', at = null) {
    const from = T.loc;
    if (from === 'cho') T.cho = {}; // rời chợ thì trả lại đồ chưa mua
    if (from === 'rap-phim' && T.did['gap-minji'] && T.did['xem-phim']) T.did['minji-ve'] = true;
    T.loc = to;
    [x, y] = at || MAP[to].spots.find(d => d.to === from || d.lines?.includes(from))?.at || MAP[to].start;
    T.x = x; T.y = y;
    dir = to === 'pho' || to === 'pho-cty' ? 'down' : 'up';
    addTime(0.5);
    save(keepFirst(state.world, 'noi', to, date));
    clearBubbles();
    drawPlace();
    drawMe();
    refresh();
    if (note) toast(note);
  }

  // Các ga của tuyến cuối tuần: tên ga, lời báo khi tới.
  const STOPS = {
    'cong-vien': ['공원', 'Tới công viên. Đi dạo một vòng nhé!'],
    cho: ['시장', 'Tới chợ. Chạm vào sạp để chọn đồ, rồi nói với cô bán hàng.'],
    'rap-phim': ['영화관', 'Tới rạp phim. Bảng giờ chiếu ở phía trên quầy vé 매표소.'],
    'song-han': ['한강', weather === 'mua' ? 'Tới sông Hàn. Trời mưa nên hôm nay vắng người, nhưng quầy mì vẫn mở.' : 'Tới sông Hàn. Mua mì ở quầy rồi tự nấu ở máy nhé!'],
  };
  // Ngày thường tàu đưa tới khu công ty; cuối tuần mở thêm chuyến đi dạo ở công viên.
  function train(s) {
    if (s.lines) {
      if (!weekend) return toast('🚇 Tàu 주말 노선 (tuyến cuối tuần) chỉ chạy thứ 7, Chủ nhật.');
      openSheet('confirm', `<div class="sw-shead"><h2 class="sw-h">🚇 주말 노선</h2>${closeBtn}</div>
        <p class="hint">Tuyến cuối tuần có bốn ga. Đọc tên ga rồi chọn nơi muốn đến.</p>
        <div class="acts">${s.lines.map(id => `<button class="btn sw-stop" type="button" data-to="${id}"><span class="gm-ko">${STOPS[id][0]}</span></button>`).join('')}</div>`);
      sheet.querySelectorAll('[data-to]').forEach(b => (b.onclick = () => {
        const [ko, note] = STOPS[b.dataset.to];
        closeSheet();
        addTime(COST.ride);
        goTo(b.dataset.to, `🚇 ${note}`);
        say(`이번 역은 ${ko}입니다.`);
      }));
      return;
    }
    // Cuối tuần công ty nghỉ: tàu đi 역삼 không đưa tới khu công ty.
    if (weekend) return toast('Cuối tuần công ty nghỉ. Muốn đi chơi thì lên tàu 주말 노선 ở giữa sân ga.');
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
    save(markSeen(endMorning(state.world, late > 0), 'di-lam', date));
    const [ko] = (late ? LATE_LINES.late : LATE_LINES.ok).map(t => fillText(t, fills()));
    later(() => { if (late && !locked) drawNpcs({ 'truong-phong': 'buc' }); npcSay('truong-phong', ko); }, 400);
    if (late) later(() => { if (!locked) drawNpcs(); }, 4200);
    // Thông báo hiện sau khi lời chào của trưởng nhóm tắt, để không che bong bóng.
    later(() => toast(late ? `⏰ Bạn tới công ty muộn ${late} phút. Trưởng nhóm Park không vui.` : '✅ Tới công ty đúng giờ! +20 điểm'), 3700);
    refresh();
  }

  function door(s) {
    if (s.to === 'nha' && home() !== 'nha') return toast(`Bạn đã dọn đi rồi. Nhà mới: ${MAP.pho.spots.find(d => d.to === home()).vi}, có dấu 🏠.`);
    if (s.to === 'nha') return sleepPanel();
    if (s.to === 'tau-ve') return trainHome();
    if (!present(s, T.t)) return toast(`${s.vi} đóng cửa rồi. Giờ mở cửa: ${s.hours.map(h => h.map(clockText).join('–')).join(', ')}.`);
    // Phòng thuê: nhà của bạn, hoặc đang có người dẫn đi xem.
    if (ROOMS[s.to] && s.to !== home() && !MAP[s.to].spots.some(p => p.khi && called(p))) return toast(`${s.vi}: phòng cho thuê, phải có cô môi giới dẫn vào xem.`);
    if (WEEKEND_PLACES.includes(T.loc)) addTime(COST.ride);
    if (s.scene && !open(s.scene)) return toast(`${s.vi}: ${sceneLock(sceneOf(s.scene), ctx)}`);
    goTo(s.to);
    if (s.to === 'tien-loi') npcSay('nv-tien-loi', '어서 오세요!');
    else if (s.to === 'ca-phe') npcSay('nv-cafe', '어서 오세요. 카페 봄입니다!');
    else if (s.to === 'quan-an') npcSay('nv-quan-an', '어서 오세요!');
    else if (s.to === 'ngan-hang') npcSay('nv-ngan-hang', '어서 오세요. 번호표를 뽑아 주세요.', 'Xin mời vào. Vui lòng lấy số thứ tự.');
    else if (s.to === 'benh-vien') npcSay('y-ta', '안녕하세요. 이쪽으로 오세요.', 'Xin chào. Mời đi lối này ạ.');
    else if (s.to === 'nha-dat') npcSay('moi-gioi', '어서 오세요. 편하게 보세요.', 'Mời vào. Cứ xem thoải mái nhé.');
    else if (s.to === 'cong-ty') arrive();
  }

  // Về nhà (cửa chung cư, hoặc giường ở nhà mới): đi ngủ, cuối tuần thì nghỉ được tới giờ chọn.
  function sleepPanel() {
    // Ngày thường: đi làm về (hoặc đã quá giờ tan làm) mới được đi ngủ.
    if (!weekend && !T.did.vao && T.t < OFF) return toast('Sáng nay phải đi làm! Lối xuống ga 강남 ở bên kia đường.');
    openSheet('confirm', `<p>🏠 Về nhà đi ngủ? Ngày hôm nay sẽ kết thúc, mai (ngày thật) bạn sống tiếp ngày ${state.world.day + 1} ở Seoul.</p>
      <div class="acts"><button class="btn pri" type="button" id="swGo">😴 Đi ngủ</button><button class="btn" type="button" data-close>Chơi tiếp</button></div>
      ${weekend && T.t < 20 * 60 ? `<p>Hoặc nghỉ ở nhà một lúc:</p><div class="acts">${restTimes().slice(0, 5).map(([t, label]) => `<button class="btn" type="button" data-t="${t}">⏩ ${label}</button>`).join('')}</div>` : ''}`);
    bindRest();
    $('#swGo').onclick = () => { closeSheet(); finishDay(); };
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
  const IDLE = { 'ba-kim': '좋은 하루 보내요!', minji: '화이팅!', 'truong-phong': '수고해요.', 'nv-quan-an': '어서 오세요!', 'nguoi-ga': '좋은 하루 보내세요!', 'ban-trai-cay': '천천히 보세요.', 'nv-rap-bap': '영화 재미있게 보세요!', 'nv-song-han': '맛있게 드세요!' };
  const greet = who => {
    const g = greetFor(greets[who], ctx.seen, date, who + slotAt(T.t), weather);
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
    if (s.id === 'ban-trai-cay') return buyAtStall();
    if (s.id === 'ban-an-vat') return snackBar();
    if (s.id === 'nv-song-han') return ramenStall();
    if (s.id === 'nv-rap') return ticketDesk();
    if (s.id === 'nv-rap-bap') return snackDesk();
    if (s.hen) return minjiAtCinema();
    if (who === 'ba-kim' && canGive()) return giveKim();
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
    if (sc && who === 'nv-ngan-hang' && !T.did['lay-so']) {
      toast('🎫 Lấy số ở máy 번호표 giữa sảnh trước đã.');
      return npcSay(who, '번호표를 먼저 뽑아 주세요.', 'Vui lòng lấy số thứ tự trước ạ.');
    }
    if (sc) {
      if (sc.steps.some(st => st.act === 'tra-tien')) {
        const total = (goods[T.loc] || [])[0]?.price || 9000;
        return startTalk(sc, { 'giá': sino(total), 'giá-số': total.toLocaleString('de-DE') }, total, null);
      }
      return startTalk(sc, sc.id === 'ba-kim-nho-cho' ? cartFills(errand) : weekendStory(ctx.seen, date), 0, null);
    }
    // Chưa học tới cảnh của khung giờ này thì nói rõ; không thì chỉ chào lại.
    // Cảnh sự kiện (Cần cờ, Một lần, Mới đây) khoá thì không báo, để giữ bất ngờ.
    const lockedSc = (s.scenes || []).map(sceneOf).find(x => x && !isEvent(x) && onDay(x, weekend) && !sceneOpen(x, ctx) && x.slot === part && !T.did[x.alt || x.id]);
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
    const intro = chapterIntro(sc);
    const filled = fillScene(intro ? { ...sc, steps: [{ type: 'note', text: intro }, ...sc.steps] } : sc, fills(extra));
    const npcId = sc.npc;
    addTime(COST.talk);
    openSheet('talk', '<div class="sw-talkbox"></div>');
    stopTalk = talk(sheet.firstElementChild, filled, {
      // Nhập môn: chỉ chọn hoặc ghép câu (chưa học gõ và nói câu).
      mode: modeFor(Math.min(state.world.m[sc.id] || 0, level < 1 ? 1 : 3), canListen()),
      onMood: m => drawNpcs({ [npcId]: m }),
      onTime: addTime,
      onReply: meSay,
      onClose: () => { cancelTalk(); toast('Để sau cũng được: muốn nói chuyện thì chạm lại.'); },
      // Trả xong thì ghi ngay (xoá giỏ, chờ cà phê…), để rời màn hình giữa chừng không bị tính tiền lần nữa.
      onAct: (act, el, done) => {
        // Đã trả tiền, hẹn giờ hay in tài liệu thì nói nốt cho xong, không đóng giữa chừng được nữa.
        const settle = () => sheet.querySelector('#tkClose')?.remove();
        if (act === 'hen') return meetBox(el, done, settle);
        if (act !== 'in') return payBox(el, total, npcId, r => { settle(); after?.(r); save(); refresh(); }, done, cancelTalk);
        settle();
        T.did['in-cho'] = true;
        save();
        refresh();
        toast('🖨️ Đang in… Ra máy in 프린터 ở góc phòng lấy tài liệu.');
        done();
      },
      onEnd: res => endTalk(sc, res, () => { if (!total) after?.(); }),
    });
  }
  // Chọn giờ hẹn Minji: nút chỉ ghi giờ bằng chữ Hàn.
  function meetBox(el, done, settle) {
    el.innerHTML = `<p class="sw-want">Chọn giờ hẹn (오후 = sau 12 giờ trưa):</p>
      <div class="acts">${meetTimes(T.t).map(t => `<button class="btn" type="button" data-hen="${t}"><span class="gm-ko">${timeKo(t)}</span></button>`).join('')}</div>`;
    el.querySelectorAll('[data-hen]').forEach(b => (b.onclick = () => {
      T.hen = +b.dataset.hen;
      settle();
      const ko = `${timeKo(T.hen)}에 만나요.`;
      meSay(ko);
      say(ko);
      save();
      refresh();
      toast(`📌 Hẹn Minji lúc ${clockText(T.hen)} ở rạp phim (xem lại trong 📋).`);
      later(done, 900);
      el.innerHTML = '';
    }));
  }
  function cancelTalk() {
    stopTalk?.(); stopTalk = null;
    locked = false;
    closeSheet();
    save();
    drawNpcs();
    refresh();
  }
  function endTalk(sc, res, after) {
    stopTalk = null;
    const d = relChange(res);
    const before = state.world.m[sc.id] || 0;
    T.did[sc.alt || sc.id] = true;
    after();
    save(finishScene(state.world, sc, { first: res.first, total: res.total, rel: { [sc.npc]: d }, easy: res.easy, date, picks: res.picks }));
    const after2 = state.world.m[sc.id] || 0;
    const chap = sc.chapter ? chapterAfter(sc, ctx.seen) : null, closed = chap?.state === 'xong';
    const pts = scenePoints(res, res.easy ? 'chon' : res.mode) + (closed ? CHAPTER_POINTS : 0);
    points(pts);
    refresh();
    const missed = res.missed.filter(Boolean);
    if (missed.length) reviewWrong(missed.map(r => ({ ko: r.ko.replace(/[.!?]$/, ''), vi: r.vi })), 'Seoul');
    const p = PEOPLE[sc.npc];
    drawNpcs({ [sc.npc]: d >= 0 ? 'vui' : 'buc' });
    openSheet('summary', `<div class="sw-end">
      <p><b>${res.first}/${res.total}</b> câu đáp ngay · +${pts} điểm</p>
      <p>${esc(p.name)}: ${d > 0 ? '❤️ thân hơn' : d < 0 ? '💔 hơi phật ý vì cách nói' : 'không đổi'}${after2 > before ? ' · ⭐ Thạo hơn, lần sau khó hơn một bậc' : after2 < before ? ' · lần sau dễ hơn một bậc' : ''}</p>
      ${missed.length ? `<ul class="gm-miss">${missed.map(r => `<li><button class="ko" type="button" data-say="${esc(r.ko)}">${esc(r.ko)}</button> <span>${esc(r.vi)}</span></li>`).join('')}</ul><p class="hint">Câu nên nhớ đã vào Flashcard.</p>` : ''}
      ${closed ? `<p class="sw-tip ok"><b>📖 Xong ${chapterLabel(chap.n)}: ${esc(chap.name)}</b> (+${CHAPTER_POINTS} điểm)<br>${esc(chap.outro)}</p>` : ''}
      ${chap ? `<p class="hint">Đã ghi vào 📔 Sổ hành trình.${chap.more ? ' Mai câu chuyện tiếp tục.' : ''}</p>` : ''}
      <div class="acts"><button class="btn pri" type="button" id="swOn">Đi tiếp ›</button></div></div>`);
    $('#swOn').onclick = () => { locked = false; closeSheet(); drawNpcs(); };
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
    // Hẹn Minji mà không tới thì cô ấy buồn, như trễ hẹn.
    const stood = T.hen > 0 && !T.did['gap-minji'];
    save(!weekend && !T.did.vao ? endMorning(state.world, true) : stood ? missMinji() : state.world);
    showEnd(note);
  }
  function showEnd(note = '') {
    locked = true;
    closeDrawer();
    drawHud();
    const all = tasks(), main = all.filter(t => !t.opt), extra = all.filter(t => t.opt && t.done).length;
    const done = main.filter(t => t.done).length;
    const work = weekend ? '' : !T.did.vao ? '❌ Hôm nay bạn không tới công ty: trưởng nhóm Park không vui.' : T.did.den ? '✅ Đi làm đúng giờ.' : '⏰ Hôm nay đi làm muộn.';
    openSheet('end', `<div class="sw-end">
      <h2 class="sw-h">🌙 Hết ngày ${state.world.day} ở Seoul</h2>
      ${note ? `<p class="sw-tip warn">${esc(note)}</p>` : ''}
      <p>${done}/${main.length} việc chính${extra ? ` · ${extra} việc thêm` : ''} · ngủ lúc ${clockText(T.t)} · +${T.pts} điểm hôm nay · ví còn ${won(cashTotal(state.world.cash))}</p>
      ${work ? `<p>${work}</p>` : ''}${T.hen && !T.did['gap-minji'] ? '<p>💔 Minji đợi ở rạp phim mà bạn không tới: cô ấy hơi buồn.</p>' : ''}
      ${tasksHtml()}
      <p class="hint">Mai (ngày thật) quay lại để sống tiếp ngày ${state.world.day + 1} ở Seoul.</p>
      <div class="acts"><button class="btn" type="button" id="swAgain">Chơi lại hôm nay</button><a class="btn pri" href="#practice">Về Luyện tập</a></div>
    </div>`);
    $('#swAgain').onclick = () => {
      // Dọn màn cũ trước (3D, lớp mưa tuyết, phím, timer), vì town() dựng lại từ đầu.
      enter('practice');
      saveWorld(replayDay(state.world, shoppingList(listFrom, date)));
      town();
    };
  }

  // ---- Bắt đầu
  drawHud();
  drawPlace();
  fit();
  drawMe();
  $('#swSeason').onclick = () => { say(sky.ko); toast(`${sky.icon} ${sky.ko} = ${sky.vi}`); };
  $('#swPhone').onclick = () => { const sc = phoneScene(); if (sc && !locked) startTalk(sc, {}, 0, null); };
  $('#swQuest').onclick = e => say(e.currentTarget.dataset.ko);
  if (T.end) showEnd();
  else if (T.t === START) openDrawer();
}
