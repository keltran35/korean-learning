// Tra cứu (#tra-cuu) trong giáo trình mọi cấp và Sổ tay ngữ pháp (#so-tay).
// Bài của cấp đang học mở thẳng buổi học; bài của cấp khác đọc ngay tại chỗ (không đổi cấp đang học).
import { esc } from '../../lib/util.js';
import { parse, cardsOf } from '../../lib/course/course.js';
import { levelByDir, levelById, daySlug } from '../../lib/course/levels.js';
import { hangulRun } from '../../lib/korean/hangul.js';
import { searchItems, searchWords, grammarList, terms, fold } from '../../lib/course/search.js';
import { levelDirs, levelMarkdown } from '../../app/content.js';
import { state } from '../../app/state.js';
import { mdNode } from '../../ui/dom.js';
import { enter, onLeave, view } from '../../ui/shell.js';

// Giáo trình các cấp đã nạp (theo mã cấp); cấp nào chưa tải được (mất mạng) thì ghi vào `failed`.
const cache = new Map();
async function allCourses() {
  const failed = [];
  await Promise.all(levelDirs.map(async dir => {
    const lv = levelByDir(dir);
    if (!lv || cache.has(lv.id)) return;
    if (state.course?.level === lv.id) return cache.set(lv.id, state.course);
    try { cache.set(lv.id, { ...parse(await levelMarkdown(dir), lv.id), level: lv.id }); } catch { failed.push(lv.name); }
  }));
  const courses = levelDirs.map(d => levelByDir(d)?.id).filter(id => cache.has(id)).map(id => cache.get(id));
  return { courses, failed };
}

const lessonsOf = c => [...c.days, ...(c.tracks || []).flatMap(t => t.lessons)];
const label = d => `${levelById(d.level)?.name || ''} · ${d.track ? `Bài ${d.skills?.[0] || ''} ${d.n}` : `Ngày ${d.n}`}`;
const own = d => d.level === state.course.level;
// Tên bài: chữ Hàn in đậm cho dễ thấy mẫu ngữ pháp.
const titleHTML = t => esc(t).replace(hangulRun(), m => `<b lang="ko">${m}</b>`);

/** Một bài trong danh sách: cấp đang học là link mở buổi, cấp khác là khối mở ra đọc tại chỗ. */
function lessonHTML(d, extra = '') {
  const head = `${titleHTML(d.title)}<small>${esc(label(d))}</small>${extra}`;
  return own(d)
    ? `<a class="sr" href="#day-${daySlug(d)}">${head}</a>`
    : `<details class="sr" data-id="${esc(d.id)}"><summary>${head}</summary><div class="sr-md"></div></details>`;
}

/** Mở khối bài của cấp khác thì mới vẽ nội dung. */
function bindLazy(root, byId) {
  root.addEventListener('toggle', e => {
    const box = e.target.closest?.('details.sr');
    const md = box?.open && byId.get(box.dataset.id)?.md;
    const slot = box?.querySelector('.sr-md');
    if (md && slot && !slot.childNodes.length) slot.append(mdNode(md));
  }, true);
}

// Lượt mở màn hình: kết quả tải xong muộn thì bỏ nếu người học đã sang màn khác.
let gen = 0;
let lastQ = '';

export async function showLookup() {
  enter('me');
  const my = ++gen;
  view().innerHTML = `<section class="band"><div class="wrap narrow"><a class="back" href="#lib">‹ Tài liệu</a>
    <h1>Tra cứu</h1>
    <input class="lk-in" id="lkQ" type="search" placeholder="병원, bệnh viện, 는데, kính ngữ…" aria-label="Tìm từ, nghĩa hoặc mẫu ngữ pháp" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
    <p class="hint" id="lkSt">Đang tải giáo trình…</p>
    <div id="lkRes"></div>
    <p class="hint"><a href="#so-tay">📒 Sổ tay ngữ pháp ›</a></p>
  </div></section>`;
  const input = view().querySelector('#lkQ'), st = view().querySelector('#lkSt'), res = view().querySelector('#lkRes');
  input.value = lastQ;

  const { courses, failed } = await allCourses();
  if (my !== gen) return;
  const lessons = courses.flatMap(lessonsOf);
  const byId = new Map(lessons.map(d => [d.id, d]));
  const words = lessons.flatMap(d => cardsOf(d.md).map(c => ({ ...c, level: d.level })));
  const refs = state.course.refs.map(r => ({ ...r, ref: true }));
  const note = failed.length ? ` Chưa tải được ${failed.join(', ')} (cần mạng ở lần đầu).` : '';
  bindLazy(res, byId);

  const run = () => {
    const q = (lastQ = input.value);
    if (!terms(q).length) {
      st.textContent = `Tìm trong ${lessons.length} bài của ${courses.length} cấp và tài liệu. Gõ chữ Hàn hoặc tiếng Việt, có dấu hay không dấu đều được.${note}`;
      res.innerHTML = '';
      return;
    }
    const ws = searchWords(words, q, 12);
    const ls = searchItems(lessons, q, 40);
    const rs = searchItems(refs, q, 5);
    st.textContent = ws.length + ls.length + rs.length ? note.trim() : `Không tìm thấy "${q.trim()}".${note}`;
    const snip = s => `<span>${esc(s.before)}<mark>${esc(s.hit)}</mark>${esc(s.after)}</span>`;
    res.innerHTML = `
      ${ws.length ? `<h2>Từ vựng</h2><ul class="lk-words">${ws.map(w =>
        `<li><button class="ko" type="button">${esc(w.ko)}</button> <span>${esc(w.vi)}</span><small>${esc(levelById(w.level)?.name || '')}</small></li>`).join('')}</ul>` : ''}
      ${ls.length ? `<h2>Bài học${ls.length === 40 ? ' (40 bài đầu)' : ''}</h2><div class="sr-list">${ls.map(r => lessonHTML(r.item, snip(r.snip))).join('')}</div>` : ''}
      ${rs.length ? `<h2>Tài liệu</h2><div class="sr-list">${rs.map(r =>
        `<a class="sr" href="#ref-${r.item.id}">${esc(r.item.title)}<small>Tài liệu</small>${snip(r.snip)}</a>`).join('')}</div>` : ''}`;
  };
  let t = 0;
  input.oninput = () => { clearTimeout(t); t = setTimeout(run, 200); };
  onLeave(() => clearTimeout(t));
  run();
  if (!lastQ) input.focus();
}

export async function showGrammar() {
  enter('me');
  const my = ++gen;
  view().innerHTML = `<section class="band"><div class="wrap narrow"><a class="back" href="#lib">‹ Tài liệu</a>
    <h1>Sổ tay ngữ pháp</h1>
    <p class="lead">Mọi mẫu ngữ pháp trong giáo trình, theo thứ tự học. Cấp đang học mở thẳng buổi học; cấp khác chạm để đọc ngay.</p>
    <input class="lk-in" id="gmQ" type="search" placeholder="Lọc: 는데, kính ngữ, quá khứ…" aria-label="Lọc mẫu ngữ pháp" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
    <p class="hint" id="gmSt">Đang tải giáo trình…</p>
    <div id="gmRes"></div>
    <p class="hint"><a href="#tra-cuu">🔎 Tra cứu toàn bộ giáo trình ›</a></p>
  </div></section>`;
  const input = view().querySelector('#gmQ'), st = view().querySelector('#gmSt'), res = view().querySelector('#gmRes');

  const { courses, failed } = await allCourses();
  if (my !== gen) return;
  const groups = courses.map(c => ({ level: levelById(c.level), list: grammarList(c) })).filter(g => g.list.length);
  const byId = new Map(groups.flatMap(g => g.list.map(d => [d.id, d])));
  bindLazy(res, byId);
  st.textContent = failed.length ? `Chưa tải được ${failed.join(', ')} (cần mạng ở lần đầu).` : '';

  const run = () => {
    const ts = terms(input.value);
    const keep = d => ts.every(t => fold(d.title).includes(t));
    const shown = groups.map(g => ({ ...g, list: g.list.filter(keep) })).filter(g => g.list.length);
    res.innerHTML = shown.length ? shown.map(g => `<details class="gl"${ts.length || g.level.id === state.course.level ? ' open' : ''}>
        <summary><b>${esc(g.level.name)}</b> <small>${g.list.length} bài · ${esc(g.level.topik)}</small></summary>
        <div class="sr-list">${g.list.map(d => lessonHTML(d)).join('')}</div></details>`).join('')
      : `<p>Không có mẫu nào khớp "${esc(input.value.trim())}". Thử <a href="#tra-cuu">Tra cứu</a> để tìm trong cả nội dung bài.</p>`;
  };
  input.oninput = run;
  run();
}
