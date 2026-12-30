// Thi thử TOPIK: danh sách đề, đọc đề (content/thi-thu/), chấm điểm, tiến độ khoá kh_thi. Hàm thuần.
import { MARKS } from './mcq.js';

export const PARTS = [{ id: 'nghe', name: 'Nghe', ko: '듣기' }, { id: 'doc', name: 'Đọc', ko: '읽기' }];

/**
 * Các đề. `file`: tên file trong content/thi-thu/, `min`: số phút mỗi phần, `count`: số câu mỗi phần,
 * `marks`: mốc tổng điểm (thang 200) → kết quả ước lượng, từ thấp lên cao, `note`: lưu ý khi đọc kết quả.
 */
export const EXAMS = [
  { id: 'topik-1-de-1', name: 'TOPIK I · Đề 1', desc: 'Đủ 70 câu như đề thật, hợp với người đã học xong Sơ cấp 1–2.', min: { nghe: 40, doc: 60 }, count: { nghe: 30, doc: 40 },
    marks: [[80, 'Cấp 1'], [140, 'Cấp 2']], note: '' },
  { id: 'topik-2-rut-gon-1', name: 'TOPIK II rút gọn · Đề 1', desc: '40 câu ở mức cấp 3–4, hợp với người học Trung cấp. Không có phần Viết.', min: { nghe: 24, doc: 28 }, count: { nghe: 20, doc: 20 },
    marks: [[80, 'Cấp 3'], [100, 'Cấp 4']], note: 'Đề thật có thêm phần Viết và các câu khó cấp 5–6, nên kết quả ở đây chỉ để tham khảo.' },
];
export const examById = id => EXAMS.find(e => e.id === id) || null;

/** Mỗi đoạn nghe được phát tối đa mấy lần khi thi. */
export const PLAYS = 2;

/**
 * Đọc một đề. Trả về { nghe: [nhóm], doc: [nhóm] }, nhóm = { from, to, ko, vi (câu lệnh), audio, text, shared, qs }.
 * `shared`: đoạn nghe/đọc chung cho cả nhóm (nằm trước câu đầu tiên). Câu = { n, q, audio: [{ who, ko }], text: [dòng], options: [4], answer (0–3), why }.
 */
export function parseExam(md) {
  const out = { nghe: [], doc: [] };
  let part = null, g = null, q = null;
  for (const raw of String(md).replace(/\r/g, '').split('\n')) {
    const line = raw.trim();
    let m;
    if ((m = line.match(/^## (.+)$/))) { part = { 'Phần: Nghe': 'nghe', 'Phần: Đọc': 'doc' }[m[1].trim()] || null; g = q = null; }
    else if (!part || !line) continue;
    else if ((m = line.match(/^### \[(\d+)~(\d+)\]\s*(.+?)\s=\s(.+)$/))) {
      out[part].push((g = { from: +m[1], to: +m[2], ko: m[3], vi: m[4], audio: [], text: [], shared: false, qs: [] }));
      q = null;
    } else if (!g) continue;
    else if ((m = line.match(/^\*\*Câu (\d+):\*\*\s*(.*)$/))) {
      if (!g.qs.length) g.shared = g.audio.length + g.text.length > 0;
      g.qs.push((q = { n: +m[1], q: m[2], audio: [], text: [], options: [], answer: -1, why: '' }));
    } else if ((m = line.match(/^🔊\s*(?:(남자|여자):\s*)?(.+)$/))) (q || g).audio.push({ who: m[1] || '', ko: m[2] });
    else if ((m = line.match(/^>\s?(.*)$/))) (q || g).text.push(m[1]);
    else if (q && line.startsWith('①')) q.options = line.split(/[①②③④]/).slice(1).map(s => s.trim());
    else if (q && (m = line.match(/^Đáp án:\s*([①②③④])\s*\|\s*(.+)$/))) { q.answer = MARKS.indexOf(m[1]); q.why = m[2]; }
  }
  return out;
}

/** Kiểm tra đề theo thông tin `exam` trong EXAMS; trả về danh sách lỗi. */
export function checkExam(parsed, exam) {
  const errs = [];
  let want = 1;
  for (const { id } of PARTS) {
    const qs = parsed[id].flatMap(g => g.qs);
    if (qs.length !== exam.count[id]) errs.push(`Phần ${id}: có ${qs.length} câu, cần ${exam.count[id]}`);
    for (const g of parsed[id]) {
      if (g.qs[0]?.n !== g.from || g.qs.at(-1)?.n !== g.to) errs.push(`Nhóm [${g.from}~${g.to}]: số câu không khớp`);
      for (const q of g.qs) {
        const at = `Câu ${q.n}`;
        if (q.n !== want++) errs.push(`${at}: số câu không liền nhau`);
        if (q.options.length !== 4 || q.options.some(o => !o)) errs.push(`${at}: cần đủ 4 lựa chọn`);
        if (new Set(q.options).size !== q.options.length) errs.push(`${at}: lựa chọn trùng nhau`);
        if (q.answer < 0) errs.push(`${at}: thiếu đáp án hoặc giải thích`);
        const src = id === 'nghe' ? 'audio' : 'text';
        if (!(g.shared ? g : q)[src].length) errs.push(`${at}: thiếu ${id === 'nghe' ? 'đoạn nghe 🔊' : 'đoạn đọc >'}`);
      }
    }
  }
  return errs;
}

/** Các trang làm bài của một phần: nhóm có đoạn chung là một trang, còn lại mỗi câu một trang: [{ key, group, qs, audio, text }]. */
export const pagesOf = groups => groups.flatMap(g => (g.shared
  ? [{ key: String(g.from), group: g, qs: g.qs, audio: g.audio, text: g.text }]
  : g.qs.map(q => ({ key: String(q.n), group: g, qs: [q], audio: q.audio, text: q.text }))));

/** Chấm các phần đã làm: { nghe: { right, total, pts (thang 100) }, doc: …, sum, max } (phần không làm thì null). */
export function scoreExam(parsed, parts, ans) {
  const r = { nghe: null, doc: null, sum: 0, max: 0 };
  for (const id of parts) {
    const qs = parsed[id].flatMap(g => g.qs), right = qs.filter(q => ans[q.n] === q.answer).length;
    r[id] = { right, total: qs.length, pts: Math.round((right / qs.length) * 100) };
    r.sum += r[id].pts;
    r.max += 100;
  }
  return r;
}

/** Kết quả ước lượng khi làm đủ hai phần; làm một phần thì ''. */
export function gradeOf(exam, score) {
  if (score.max < 200) return '';
  return exam.marks.filter(([min]) => score.sum >= min).at(-1)?.[1] || 'Chưa đạt cấp';
}

/** Đúng mấy câu theo từng dạng (nhóm câu lệnh giống nhau gộp làm một): [{ part, vi, right, total }]. */
export function byKind(parsed, parts, ans) {
  const out = [];
  for (const part of parts) for (const g of parsed[part]) {
    let k = out.find(x => x.part === part && x.vi === g.vi);
    if (!k) out.push((k = { part, vi: g.vi, from: g.from, to: g.to, right: 0, total: 0 }));
    k.to = g.to;
    k.total += g.qs.length;
    k.right += g.qs.filter(q => ans[q.n] === q.answer).length;
  }
  return out;
}

export const clockOf = sec => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

// ---- Tiến độ (khoá kh_thi)

/**
 * { cur: bài đang làm dở hoặc null, log: các lần đã nộp (mới nhất trước) }.
 * cur = { id, parts: ['nghe', 'doc'], part: phần đang làm, left: giây còn lại của phần đó, page, ans: { số câu: 0–3 }, plays: { trang: số lần đã nghe } }.
 * log = [{ id, date, parts, ans }]: giữ bài làm của lần nộp để xem lại.
 */
export const emptyExams = () => ({ cur: null, log: [] });
export const LOG_MAX = 20;

export const startExam = (exam, parts) => ({ id: exam.id, parts, part: parts[0], left: exam.min[parts[0]] * 60, page: 0, ans: {}, plays: {} });

/** Hết phần đang làm: sang phần sau, hoặc null nếu đó là phần cuối (nộp bài). */
export function nextPart(cur) {
  const p = cur.parts[cur.parts.indexOf(cur.part) + 1];
  return p ? { ...cur, part: p, left: examById(cur.id).min[p] * 60, page: 0 } : null;
}

/** Nộp bài: ghi vào `log`, xoá bài đang làm. */
export const submitExam = (store, date) => ({ cur: null, log: [{ id: store.cur.id, date, parts: store.cur.parts, ans: store.cur.ans }, ...store.log].slice(0, LOG_MAX) });

/** Làm sạch kh_thi đọc từ localStorage hoặc bản sao lưu; sai cấu trúc thì null. */
export function cleanExams(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const parts = a => { const l = PARTS.map(p => p.id).filter(p => Array.isArray(a) && a.includes(p)); return l.length ? l : null; };
  const nums = (o, max) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {})
    .filter(([k, x]) => /^\d{1,3}$/.test(k) && Number.isInteger(x) && x >= 0 && x <= max));
  const c = v.cur, e = examById(c?.id), ps = parts(c?.parts);
  const int = (x, max) => (Number.isFinite(x) ? Math.max(0, Math.min(max, Math.floor(x))) : 0);
  return {
    cur: e && ps?.includes(c.part) ? { id: e.id, parts: ps, part: c.part, left: int(c.left, e.min[c.part] * 60), page: int(c.page, 200), ans: nums(c.ans, 3), plays: nums(c.plays, PLAYS) } : null,
    log: (Array.isArray(v.log) ? v.log : []).filter(l => l && examById(l.id) && /^\d{4}-\d{2}-\d{2}$/.test(l.date) && parts(l.parts))
      .map(l => ({ id: l.id, date: l.date, parts: parts(l.parts), ans: nums(l.ans, 3) })).slice(0, LOG_MAX),
  };
}
