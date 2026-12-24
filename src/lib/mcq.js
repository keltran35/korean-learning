// Câu trắc nghiệm ①②③④ trong phần Bài tập: tách khỏi Markdown và tìm đáp án đúng trong mục Đáp án. Hàm thuần.

export const MARKS = '①②③④';
const OPT = /^\s*(?:[-*] )?([①②③④])\s*(.*\S)\s*$/;
const INLINE = /^(.*?)\s*①\s*(.+?)\s*②\s*(.+?)\s*③\s*(.+?)\s*④\s*(.+?)\s*$/;

/** Số câu ghi ở dòng đề: "- Câu 4: …", "(5) …", "3. …"; không có thì null. */
export function qNum(line) {
  const m = (line || '').match(/Câu\s*(\d+)|^\s*(?:[-*]\s+)?\((\d+)\)|^\s*(?:[-*]\s+)?(\d+)\.\s/);
  return m ? +(m[1] || m[2] || m[3]) : null;
}

/**
 * Markdown bài tập → { parts, qs }.
 * `parts` xen kẽ đoạn Markdown (chuỗi) và câu trắc nghiệm `{ n, options }` theo đúng thứ tự trong bài;
 * `qs` là danh sách câu trắc nghiệm. Nhận 2 kiểu viết:
 * - 4 dòng liền nhau bắt đầu bằng ① ② ③ ④ (có thể có "- " phía trước), số câu lấy ở dòng chữ ngay trước;
 * - một dòng "đề ① a ② b ③ c ④ d", phần đề giữ lại thành đoạn Markdown.
 */
export function splitMcq(md) {
  const L = md.split('\n'), parts = [], qs = [];
  let buf = [];
  // Số câu: dòng "Câu N" gần nhất kể từ câu trước (đề có thể cách 4 lựa chọn bởi đoạn văn), không có thì dòng chữ ngay trước.
  const numBefore = () => {
    const rev = [...buf].reverse();
    const c = rev.find(l => /Câu\s*\d/.test(l));
    return qNum(c ?? rev.find(l => l.trim()));
  };
  const push = q => { parts.push(buf.join('\n')); buf = []; parts.push(q); qs.push(q); };
  for (let i = 0; i < L.length; i++) {
    const four = L.slice(i, i + 4).map(l => l.match(OPT));
    if (four.length === 4 && four.every((m, j) => m && m[1] === MARKS[j])) {
      push({ n: numBefore(), options: four.map(m => m[2]) });
      i += 3; continue;
    }
    const m = /①.+②.+③.+④/.test(L[i]) && !OPT.test(L[i]) && L[i].match(INLINE);
    if (m) {
      buf.push(m[1]);
      push({ n: qNum(m[1]), options: m.slice(2, 6) });
      continue;
    }
    buf.push(L[i]);
  }
  parts.push(buf.join('\n'));
  return { parts: parts.filter(p => typeof p !== 'string' || p.trim()), qs };
}

const idx = c => MARKS.indexOf(c);

/**
 * Từ cần ôn sau khi làm sai một câu trắc nghiệm: các thẻ { ko, vi } trong `cards` có chữ Hàn xuất hiện trong `text`
 * (đề + đáp án đúng + lựa chọn đã chọn). Từ một âm tiết chỉ tính khi đứng riêng (không nằm trong từ khác).
 * Bỏ câu dài hơn 10 âm tiết. Từ dài xếp trước, bỏ từ nằm trong từ đã chọn, tối đa `limit`.
 */
export function mcqWords(text, cards, limit = 3) {
  const t = String(text || '').replace(/\*\*/g, '');
  const seen = new Set(), hits = [];
  for (const c of cards || []) {
    const ko = String(c?.ko || '').replace(/[?.!,~]+$/, '').trim();
    // Bỏ câu dài (thường là lời dẫn đề như "…고르십시오"), chỉ giữ từ và cụm ngắn.
    if (!ko || !c.vi || seen.has(ko) || !/[가-힣]/.test(ko) || (ko.match(/[가-힣]/g) || []).length > 10) continue;
    seen.add(ko);
    const i = t.indexOf(ko);
    if (i < 0) continue;
    if ([...ko].length === 1 && (/[가-힣]/.test(t[i - 1] || '') || /[가-힣]/.test(t[i + ko.length] || ''))) continue;
    hits.push({ ...c, key: ko });
  }
  hits.sort((a, b) => b.key.length - a.key.length);
  const out = [];
  for (const h of hits) {
    if (out.some(o => o.key.includes(h.key))) continue;
    out.push(h);
    if (out.length === limit) break;
  }
  return out.map(({ key, ...c }) => c);
}

/**
 * Đáp án đúng (chỉ số 0–3) cho từng câu trong `qs`, đọc từ ô đáp án `ans`; không chắc thì null.
 * 1. Theo số câu: "Câu 3: ②", "3 ②", "(3) ②" (khi mọi câu đều có số, không trùng).
 * 2. Không thì lấy các ký hiệu ①–④ theo thứ tự, nếu đúng bằng số câu
 *    (thử cả bản bỏ phần giải thích trong ngoặc, vì giải thích hay nhắc tới lựa chọn khác).
 */
export function mcqKeys(ans, qs) {
  if (!ans || !qs.length) return null;
  const nums = qs.map(q => q.n);
  if (nums.every(n => n != null) && new Set(nums).size === nums.length) {
    const ks = nums.map(n => ans.match(new RegExp(`(?:Câu\\s*|\\(|(?<![\\d.,]))${n}\\)?\\s*[.:–-]?\\s*([①②③④])`))?.[1]);
    if (ks.every(Boolean)) return ks.map(idx);
  }
  for (const s of [ans, ans.replace(/\([^)]*\)/g, '')]) {
    const all = s.match(/[①②③④]/g) || [];
    if (all.length === qs.length) return all.map(idx);
  }
  return null;
}
