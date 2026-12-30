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
import { showExam } from '../views/practice/exam.js';
import { showGuide } from '../views/me/guide.js';
import { showLookup, showGrammar } from '../views/learn/lookup.js';
import { showSeoul } from '../seoul/view/index.js';
import { parseSlug } from '../lib/course/levels.js';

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
