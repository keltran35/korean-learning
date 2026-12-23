// Bài test xếp lớp: đọc ngân hàng câu hỏi (content/xep-lop/) và tính cấp đề xuất. Hàm thuần.
import { LEVELS } from './levels.js';

// Bỏ dấu \ thoát ký tự Markdown (\_\_ chỗ trống, \[ \] phiên âm) để hiện chữ thường.
const plain = s => s.replace(/\\([\\_*[\]])/g, '$1').trim();

/**
 * Markdown → [{ level, title, questions: [{ n, q, audio, options, answer }] }].
 * `answer` đếm từ 0; `audio` = câu app đọc to (dòng 🔊), null nếu không phải câu nghe.
 */
export function parseQuiz(md) {
  const groups = [];
  let g = null, cur = null;
  const close = () => { if (cur && g) g.questions.push(cur); cur = null; };
  for (const raw of md.split('\n')) {
    const ln = raw.trim();
    let m;
    if ((m = ln.match(/^###\s+(.+?)\s*\((cap-\d+)\)\s*$/))) {
      close();
      g = { level: m[2], title: m[1], questions: [] };
      groups.push(g);
    } else if (!g) continue;
    else if ((m = ln.match(/^\*\*Câu (\d+):\*\*\s*(.*)$/))) {
      close();
      cur = { n: +m[1], q: plain(m[2]), audio: null, options: [], answer: -1 };
    } else if (!cur) continue;
    else if ((m = ln.match(/^🔊\s*(.+)$/))) cur.audio = plain(m[1]);
    else if ((m = ln.match(/^\d+\.\s+(.+)$/))) cur.options.push(plain(m[1]));
    else if ((m = ln.match(/^Đáp án:\s*(\d+)$/))) cur.answer = +m[1] - 1;
  }
  close();
  return groups;
}

/** Tỉ lệ đúng tối thiểu để coi như đã vượt qua một cấp. */
export const PASS = 0.6;

/** Điểm một nhóm: `answers` = { n: chỉ số lựa chọn (từ 0) hoặc -1 = "Chưa biết" }. */
export function groupScore(group, answers) {
  const right = group.questions.filter(q => answers[q.n] === q.answer).length;
  const total = group.questions.length;
  return { level: group.level, right, total, pass: total > 0 && right / total >= PASS };
}

/**
 * Cấp đề xuất: đi từ nhóm dễ lên, dừng ở nhóm đầu tiên chưa đạt (hoặc chưa làm).
 * Vượt qua hết thì đề xuất cấp ngay sau nhóm cuối (nếu có), không thì cấp cao nhất.
 */
export function placementResult(groups, answers) {
  const scores = [];
  for (const g of groups) {
    const s = groupScore(g, answers);
    scores.push(s);
    if (!s.pass) return { level: g.level, scores };
  }
  const last = LEVELS.findIndex(l => l.id === groups.at(-1)?.level);
  return { level: (LEVELS[last + 1] || LEVELS.at(-1)).id, scores };
}

/** Cấp gần nhất (không cao hơn `level`) đã có nội dung; không có thì cấp đầu tiên có nội dung. */
export function nearestAvailable(level, available) {
  const i = LEVELS.findIndex(l => l.id === level);
  for (let k = i; k >= 0; k--) if (available.includes(LEVELS[k].id)) return LEVELS[k].id;
  return LEVELS.find(l => available.includes(l.id))?.id ?? null;
}
