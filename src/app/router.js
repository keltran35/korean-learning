// Điều hướng theo #hash. Link nội bộ được xử lý trực tiếp, không phụ thuộc sự kiện hashchange.
import { state } from './state.js';
import { showHome } from '../views/learn/home.js';
import { showPath } from '../views/learn/path.js';
import { showDay } from '../views/learn/day.js';
import { showWrite } from '../views/learn/write.js';
import { showLibrary, showRef } from '../views/learn/library.js';
import { showStart } from '../views/me/start.js';
import { showMe } from '../views/me/me.js';
import { showReview } from '../views/learn/review.js';
import { showTest } from '../views/me/test.js';
import { showPractice } from '../views/practice/practice.js';
import { showGame } from '../views/practice/game.js';
import { showLookup, showGrammar } from '../views/learn/lookup.js';
import { parseSlug } from '../lib/course/levels.js';
import { enter, onLeave, view } from '../ui/shell.js';

// Màn nặng hoặc ít mở được tải riêng ở lần mở đầu, để app mở nhanh.
const guideChunk = () => import('../views/me/guide.js');
const showGuide = lazy('me', guideChunk, (m, page) => m.showGuide(page));
const showExam = lazy('practice', () => import('../views/practice/exam.js'), (m, arg) => m.showExam(arg));
const showSeoul = lazy('practice', () => import('../seoul/view/index.js'), (m, arg) => m.showSeoul(arg));

/** Màn hình tải riêng: báo đang tải, tải xong thì `show(module, ...tham số)`; đã sang màn khác thì thôi. */
function lazy(tab, load, show) {
  let mod = null;
  return async (...args) => {
    if (mod) return show(mod, ...args);
    enter(tab);
    let here = true;
    onLeave(() => { here = false; });
    const frame = html => { view().innerHTML = `<section class="band"><div class="wrap narrow">${html}</div></section>`; };
    frame('<p class="hint">Đang tải…</p>');
    try { mod = await load(); } catch {
      if (!here) return;
      // Mất mạng, hoặc app vừa có bản mới nên file cũ không còn: tải lại trang là lấy đúng bản.
      frame('<h1>Chưa tải được phần này</h1><p>Kiểm tra mạng rồi thử lại.</p><p><button class="btn pri" type="button" id="lzRetry">Thử lại</button></p>');
      view().querySelector('#lzRetry').onclick = () => location.reload();
      return;
    }
    if (here) show(mod, ...args);
  };
}

/** Tải sẵn hướng dẫn lúc rảnh để đọc được khi mất mạng. */
export const preloadGuide = () => guideChunk().catch(() => {});

// Buổi học: #day-cap-1-15, bài đào sâu: #day-cap-1-nghe-3 (dạng cũ #day-15 vẫn mở được, hiểu là Sơ cấp 1).
const SLUG = '((?:cap-\\d+-)?(?:[a-z]+(?:-[a-z]+)*-)?\\d+)';
const ROUTES = [
  [new RegExp(`^day-${SLUG}$`), m => showDay(parseSlug(m[1]))],
  [new RegExp(`^write(?:-${SLUG})?$`), m => showWrite(m[1] ? parseSlug(m[1]) : null)],
  [/^path$/, () => showPath()],
  [/^lib$/, () => showLibrary()],
  [/^ref-(\d+)$/, m => showRef(+m[1])],
  [/^start(?:-(cap-\d+))?$/, m => showStart(m[1])],
  [/^test$/, () => showTest()],
  [/^me(?:-(sao-luu|gop-y|moi-cafe))?$/, m => showMe(m[1])],
  [/^review$/, () => showReview()],
  [/^practice$/, () => showPractice()],
  [/^game-([a-z]+(?:-[a-z]+)*)$/, m => showGame(m[1])],
  [/^thi-thu(?:-(lam|xem-\d+))?$/, m => showExam(m[1])],
  [/^seoul(?:-([a-z0-9-]+))?$/, m => showSeoul(m[1] || '')],
  [/^huong-dan(?:-(seoul))?$/, m => showGuide(m[1])],
  [/^tra-cuu$/, () => showLookup()],
  [/^so-tay$/, () => showGrammar()],
];

let current = location.hash.slice(1);

export function route(next) {
  current = typeof next === 'string' ? next : location.hash.slice(1);
  if (!state.course) return;
  // Lần đầu mở app: chọn cấp độ, kỹ năng, thời lượng trước khi học (hoặc làm bài test xếp lớp).
  if (!state.profile) {
    if (current === 'test') return showTest();
    const guide = current.match(/^huong-dan(?:-(seoul))?$/);
    if (guide) return showGuide(guide[1]);
    return showStart(current.match(/^start-(cap-\d+)$/)?.[1]);
  }
  for (const [re, show] of ROUTES) {
    const m = current.match(re);
    if (m) return show(m);
  }
  showHome();
}

/** Chuyển sang màn hình khác bằng code (giống bấm link). */
export function go(hash) {
  try { history.pushState(null, '', hash ? '#' + hash : location.pathname + location.search); } catch { /* bỏ qua */ }
  route(hash);
}

export function initRouter() {
  const onUrl = () => { if (location.hash.slice(1) !== current) route(); };
  addEventListener('hashchange', onUrl);
  addEventListener('popstate', onUrl);
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    // Ctrl/⌘/Shift-click hoặc chuột giữa: để trình duyệt tự mở tab mới.
    if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(a.getAttribute('href').slice(1));
  });
}
