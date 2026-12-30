// Sao lưu / chuyển tiến độ giữa các máy: đóng gói các khoá localStorage thành file JSON
// hoặc một "mã tiến độ" ngắn (nén + base64) để chép/dán. Hàm thuần, không đụng DOM.
import { migrateDone, levelById } from '../lib/course/levels.js';
import { cleanExams } from '../lib/course/exam.js';
import { cleanGameStore } from '../lib/games/score.js';
import { cleanWorld } from '../seoul/lib/progress.js';

export const APP = 'han-ngu-30-phut';
export const VERSION = 1;
/** Các khoá được sao lưu (cài đặt hiển thị như giao diện sáng/tối không cần mang theo). */
export const KEYS = ['kh_profile', 'kh_done', 'kh_ok', 'kh_slow', 'kh_srs', 'kh_log', 'kh_game', 'kh_world', 'kh_thi'];

const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Tạo bản sao lưu từ hàm đọc `get(key)` (trả về giá trị đã parse, hoặc undefined).
 * `now`: thời điểm tạo (Date), truyền vào để test.
 */
export function makeBackup(get, now = new Date()) {
  const data = {};
  for (const k of KEYS) {
    const v = get(k);
    if (v !== undefined && v !== null) data[k] = v;
  }
  return { app: APP, v: VERSION, at: now.toISOString(), data };
}

/**
 * Kiểm tra bản sao lưu đọc từ file/mã. Trả về { data, at, summary } với dữ liệu đã làm sạch;
 * dữ liệu sai thì ném Error kèm lời nhắn tiếng Việt để hiện cho người học.
 */
export function checkBackup(obj) {
  if (!isObj(obj) || obj.app !== APP || !isObj(obj.data)) throw new Error('Đây không phải bản sao lưu của app Hàn ngữ 30 phút.');
  if (!(obj.v >= 1)) throw new Error('Bản sao lưu bị hỏng (thiếu số phiên bản).');
  if (obj.v > VERSION) throw new Error('Bản sao lưu được tạo từ phiên bản app mới hơn. Hãy tải lại app rồi thử lại.');

  const src = obj.data, data = {};
  if (isObj(src.kh_profile) && typeof src.kh_profile.level === 'string') data.kh_profile = src.kh_profile;
  if (Array.isArray(src.kh_done)) data.kh_done = migrateDone(src.kh_done.filter(x => typeof x === 'string' || Number.isInteger(x)));
  if (Array.isArray(src.kh_ok)) data.kh_ok = src.kh_ok.filter(x => typeof x === 'string');
  if (typeof src.kh_slow === 'boolean') data.kh_slow = src.kh_slow;
  if (isObj(src.kh_srs)) {
    data.kh_srs = Object.fromEntries(Object.entries(src.kh_srs).filter(([k, c]) =>
      k && isObj(c) && typeof c.vi === 'string' && (c.due === null || DATE.test(c.due)) &&
      [c.ivl, c.ease, c.reps].every(Number.isFinite)));
  }
  if (isObj(src.kh_log)) data.kh_log = Object.fromEntries(Object.entries(src.kh_log).filter(([k, v]) => DATE.test(k) && isObj(v)));
  const game = cleanGameStore(src.kh_game);
  if (game) data.kh_game = game;
  const world = cleanWorld(src.kh_world);
  if (world) data.kh_world = world;
  const exams = cleanExams(src.kh_thi);
  if (exams) data.kh_thi = exams;
  if (!Object.keys(data).length) throw new Error('Bản sao lưu không có dữ liệu tiến độ nào.');

  const at = typeof obj.at === 'string' && !isNaN(Date.parse(obj.at)) ? obj.at : null;
  return { data, at, summary: summarize(data) };
}

/** Tóm tắt để hỏi lại người học trước khi ghi đè. */
export function summarize(data) {
  const p = data.kh_profile;
  return {
    level: p ? levelById(p.level).name : null,
    done: (data.kh_done || []).length,
    cards: Object.keys(data.kh_srs || {}).length,
    days: Object.keys(data.kh_log || {}).length,
  };
}

/** Số ngày từ lần sao lưu gần nhất (`last` dạng ISO, null = chưa từng) tới `now`. */
export const daysSinceBackup = (last, now = new Date()) =>
  last && !isNaN(Date.parse(last)) ? Math.floor((now - new Date(last)) / 864e5) : Infinity;

/** Tên file sao lưu theo ngày, vd. han-ngu-2026-12-23.json */
export const fileName = (now = new Date()) =>
  `han-ngu-${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}.json`;

// ---- Mã tiến độ: "KH1." + base64url(deflate(JSON)); trình duyệt không nén được thì "KH0." (không nén).

const b64 = bytes => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64 = s => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
};
const pipe = async (bytes, stream) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
const canZip = () => typeof CompressionStream === 'function' && typeof DecompressionStream === 'function';

/** Đổi bản sao lưu thành mã để chép/dán. */
export async function toCode(backup) {
  const raw = new TextEncoder().encode(JSON.stringify(backup));
  return canZip() ? 'KH1.' + b64(await pipe(raw, new CompressionStream('deflate-raw'))) : 'KH0.' + b64(raw);
}

/** Đọc mã tiến độ (bỏ qua khoảng trắng, xuống dòng khi dán). Trả về object chưa kiểm tra. */
export async function fromCode(code) {
  const s = String(code).replace(/\s+/g, '');
  const m = s.match(/^KH([01])\.([A-Za-z0-9_-]+)$/);
  if (!m) throw new Error('Mã không đúng dạng. Mã tiến độ bắt đầu bằng “KH1.”.');
  try {
    let bytes = unb64(m[2]);
    if (m[1] === '1') {
      if (!canZip()) throw new Error('nozip');
      bytes = await pipe(bytes, new DecompressionStream('deflate-raw'));
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch (e) {
    if (e.message === 'nozip') throw new Error('Trình duyệt này chưa đọc được mã nén. Hãy dùng file sao lưu.');
    throw new Error('Mã bị thiếu hoặc sai ký tự. Hãy chép lại toàn bộ mã.');
  }
}
