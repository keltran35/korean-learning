// 📔 Sổ hành trình của Một năm ở Seoul: Truyện, Người quen, Nơi đã đến, Từ quanh mình. Chỉ tạo HTML, màn game gắn sự kiện.
import { esc } from '../../lib/util.js';
import { PEOPLE, person } from '../art/people.js';
import { chapters, scenes } from './data.js';
import { fillText } from '../lib/names.js';
import { chapterLabel, friendsOf, placesOf, SEASON_2, seasonNo, seasonSwitch, storyAhead, storyBook, storyHint, wordsOf, WORDS_TOTAL } from '../lib/story.js';

export const PAGES = [['truyen', '📖', 'Truyện'], ['nguoi', '👥', 'Người quen'], ['noi', '🗺️', 'Nơi đã đến'], ['tu', '🔤', 'Từ']];
const day = d => d.split('-').reverse().map(Number).join('/');
const REL_MAX = 10;

/** Lời chỉ đường tới chuyện tiếp theo. */
export const hintOf = ctx => storyHint(scenes, ctx, who => PEOPLE[who]?.vi.split(',')[0] || who);

/** Thẻ mở sổ trong menu 📋: chương đang đọc và cách tới chuyện tiếp theo. */
export function bookCard(ctx) {
  const book = storyBook(chapters, scenes, ctx.seen), now = book.find(c => c.state === 'dang');
  return `<button class="sw-book" type="button" data-page="truyen"><b>📔 Sổ hành trình</b>
    <span>${now ? `${chapterLabel(now.n)}: ${esc(now.name)} · ${now.done}/${now.total}` : 'Đã đọc hết các chuyện hiện có 🎉'}</span>
    ${now ? `<small>${esc(hintOf(ctx))}</small>` : ''}</button>`;
}

function storyPage(ctx, fills) {
  const f = t => esc(fillText(t, fills)), first2 = !!ctx.seen['mua-2'], to = seasonSwitch(scenes, ctx);
  const swap = to ? `<p class="sw-tip ok">${to === 'mua-2' ? 'Bạn đã học tới <b>Mùa 2: Ở lại Seoul</b>. Muốn chơi Mùa 2 ngay cũng được, Mùa 1 giữ nguyên chỗ đang dở.' : 'Bạn đang chơi Mùa 2 trước. Mùa 1 giữ nguyên chỗ đang dở.'}</p>
    <div class="acts"><button class="btn" type="button" data-mua="${to}">${to === 'mua-2' ? '▶️ Chơi Mùa 2 trước' : '↩️ Chơi tiếp Mùa 1'}</button></div>` : '';
  const wait = c => (first2 !== (seasonNo(c.n) === 2) && to ? `Chơi tiếp khi xong Mùa ${first2 ? 2 : 1}.` : c.n === SEASON_2 ? 'Mở khi xong Mùa 1.' : 'Mở khi xong chương trước.');
  return swap + storyBook(chapters, scenes, ctx.seen).map(c => (c.state === 'khoa'
    ? `<section class="sw-chap off"><h3>${chapterLabel(c.n)}: ${f(c.name)}</h3><p>🔒 ${wait(c)}</p></section>`
    : `<section class="sw-chap"><h3>${chapterLabel(c.n)}: ${f(c.name)} <small>${c.state === 'xong' ? '✅' : `${c.done}/${c.total}`}</small></h3>
      <p class="sw-chi">${f(c.intro)}</p>
      ${c.lines.map(l => `<p><time>${day(l.date)}</time> ${f(l.text)}</p>`).join('')}
      ${c.state === 'xong' ? `<p class="sw-tip ok">${f(c.outro)}</p>` : c.state === 'cho' ? `<p>⏸️ ${wait(c)}</p>` : `<p class="sw-tip warn">➡️ ${esc(hintOf(ctx))}</p>`}</section>`)).join('');
}

function peoplePage(world) {
  const list = friendsOf(scenes, world);
  if (!list.length) return '<p class="hint">Chưa quen ai. Chạm vào người có dấu 💬 để bắt chuyện nhé.</p>';
  return `<ul class="sw-folk">${list.map(p => `<li><span class="tk-pic" aria-hidden="true"><svg viewBox="14 12 72 84">${person(p.who, p.rel >= 3 ? 'vui' : 'bt')}</svg></span>
    <span><b>${esc(PEOPLE[p.who]?.name || '')}</b><small>${esc(PEOPLE[p.who]?.vi || '')} · ${p.talks} chuyện đã nói</small>
    <span class="sw-rel" role="img" aria-label="Độ thân ${p.rel} trên ${REL_MAX}"><i style="width:${(p.rel / REL_MAX) * 100}%"></i></span><small>❤️ ${p.rel}/${REL_MAX}</small></span></li>`).join('')}</ul>`;
}

function placesPage(world) {
  const list = placesOf(scenes, world);
  return `<p class="sw-dsub">Đã đến ${list.filter(p => p.date).length}/${list.length} nơi</p>
    <ul class="sw-tasks">${list.map(p => `<li${p.date ? '' : ' class="opt"'}>${p.date ? `📍 <b>${esc(p.vi)}</b> <small>lần đầu ${day(p.date)}</small>` : `▫️ ${esc(p.vi)}`}</li>`).join('')}</ul>`;
}

function wordsPage(world) {
  const list = wordsOf(world);
  return `<p class="sw-dsub">Đã gặp ${list.length}/${WORDS_TOTAL} từ. Chạm vào đồ vật quanh mình để thêm từ mới.</p>
    <ul class="sw-menu">${list.map(w => `<li><button class="ko" type="button" data-say="${esc(w.ko)}">${esc(w.ko)}</button><span>${esc(w.vi)}</span></li>`).join('')}</ul>`;
}

/** Toàn bộ sổ ở trang `page`. `ctx` như sceneOpen, `fills` là chỗ điền tên. */
export function bookHtml(page, world, ctx, fills) {
  const body = { truyen: () => storyPage(ctx, fills), nguoi: () => peoplePage(world), noi: () => placesPage(world), tu: () => wordsPage(world) }[page]();
  return `<div class="sw-dhead"><button class="sw-x" type="button" id="swBookBack" aria-label="Về Việc hôm nay">‹</button><h2>📔 Sổ hành trình</h2><button class="sw-x" type="button" id="swDClose" aria-label="Đóng">✕</button></div>
    <nav class="sw-pages" aria-label="Trang sổ">${PAGES.map(([id, icon, name]) => `<button type="button" data-page="${id}"${id === page ? ' aria-current="page"' : ''}><span aria-hidden="true">${icon}</span>${name}</button>`).join('')}</nav>
    ${body}`;
}

/** Vừa chơi xong cảnh truyện `sc`: chương của nó (kèm `state`, `outro`) và còn chuyện nào phía sau không. */
export const chapterAfter = (sc, seen) => ({ ...storyBook(chapters, scenes, seen).find(c => c.n === sc.chapter), more: !!storyAhead(scenes, seen) });
/** Lời mở chương khi `sc` là cảnh đầu tiên của chương, không thì ''. */
export const chapterIntro = sc => {
  const c = chapters.find(x => x.n === sc.chapter);
  return c && scenes.find(s => s.chapter === c.n) === sc ? `📖 ${chapterLabel(c.n)}: ${c.name}. ${c.intro}` : '';
};
