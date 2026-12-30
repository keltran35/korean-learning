// Nạp giáo trình từ content/.
// - content/tai-lieu/*.md: tài liệu dùng chung mọi cấp, gói sẵn vào app.
// - content/<cấp>/*.md: giáo trình + tài liệu riêng của cấp (Tổng quan, Đáp án…),
//   mỗi cấp tách thành phần tải riêng, chỉ tải cấp đang học.
// Trong mỗi thư mục, file được gộp theo thứ tự tên file.
import { parse } from '../lib/course/course.js';
import { DEFAULT_LEVEL, levelById } from '../lib/course/levels.js';
import { state } from './state.js';

const refFiles = import.meta.glob('../../content/tai-lieu/*.md', { query: '?raw', import: 'default', eager: true });
const levelFiles = import.meta.glob('../../content/cap-*/*.md', { query: '?raw', import: 'default' });

const dirOf = path => path.split('/').at(-2);

export const refsMarkdown = Object.keys(refFiles).sort().map(k => refFiles[k]).join('\n\n');

/** Các thư mục cấp đang có nội dung, vd. ['cap-1-so-cap-1']. */
export const levelDirs = [...new Set(Object.keys(levelFiles).map(dirOf))].sort();

/** Toàn bộ Markdown của một cấp (tải qua mạng ở lần đầu, sau đó service worker giữ lại). */
export async function levelMarkdown(dir) {
  const keys = Object.keys(levelFiles).filter(k => dirOf(k) === dir).sort();
  const parts = await Promise.all(keys.map(k => levelFiles[k]()));
  return parts.join('\n\n');
}

const worldFiles = import.meta.glob('../../content/the-gioi/*.md', { query: '?raw', import: 'default' });
let worldMd = null;

/** Markdown các cảnh "Một năm ở Seoul" (tải riêng ở lần đầu mở game). */
export async function worldMarkdown() {
  worldMd ??= (await Promise.all(Object.keys(worldFiles).sort().map(k => worldFiles[k]()))).join('\n\n');
  return worldMd;
}

const examFiles = import.meta.glob('../../content/thi-thu/*.md', { query: '?raw', import: 'default' });
/** Markdown một đề thi thử (mã đề là tên file), tải riêng khi mở đề. */
export const examMarkdown = id => examFiles[`../../content/thi-thu/${id}.md`]();

/** Cấp có nội dung hay chưa. */
export const hasContent = id => levelDirs.includes(levelById(id)?.dir);

let shared = null;

/**
 * Nạp giáo trình một cấp: { level, phases, days, tracks, refs }.
 * `refs` = tài liệu riêng của cấp (Tổng quan, Đáp án…) rồi tới tài liệu dùng chung.
 * Cấp chưa có nội dung thì dùng cấp mặc định.
 */
export async function loadCourse(id) {
  const lv = hasContent(id) ? levelById(id) : levelById(DEFAULT_LEVEL);
  const own = parse(await levelMarkdown(lv.dir), lv.id);
  shared ??= parse(refsMarkdown).refs;
  const refs = [...own.refs, ...shared].map((r, i) => ({ ...r, id: i }));
  return { level: lv.id, phases: own.phases, days: own.days, tracks: own.tracks, refs };
}

/** Nạp cấp `id` làm giáo trình đang học (bỏ qua nếu đã nạp sẵn). */
export async function openLevel(id) {
  if (state.course?.level === id) return;
  state.course = await loadCourse(id);
}
