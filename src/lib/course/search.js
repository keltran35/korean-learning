// Tra cứu trong giáo trình và sổ tay ngữ pháp. Hàm thuần, không đụng DOM.

const HANGUL = /[가-힣ㄱ-ㅣ]/;
const memo = new Map();
/** Bỏ dấu tiếng Việt, đ → d, chữ thường; giữ nguyên chữ Hàn. Mỗi ký tự ra đúng một ký tự để vị trí khớp không lệch. */
function foldChar(ch) {
  if (HANGUL.test(ch)) return ch;
  let f = memo.get(ch);
  if (f === undefined) {
    f = ch.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
    if ([...f].length !== 1) f = ch.toLowerCase().length === 1 ? ch.toLowerCase() : ch;
    memo.set(ch, f);
  }
  return f;
}
// Chỉ ký tự ngoài ASCII và ngoài Hangul mới cần tra bảng; chữ hoa ASCII đổi thường tại chỗ.
export const fold = s => String(s || '').replace(/[A-Z]/g, c => c.toLowerCase()).replace(/[^\x00-\x7f가-힣ㄱ-ㅣ]/gu, foldChar);

/** Chữ thuần của Markdown: bỏ ký hiệu định dạng, gộp khoảng trắng. */
export const plainText = md => String(md || '')
  .replace(/^#+ /gm, '').replace(/\\(.)/g, '$1').replace(/[*_`>|]/g, ' ').replace(/🔊/g, ' ')
  .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();

/** Các từ khoá của câu tìm (đã bỏ dấu); từ Latin 1 ký tự bị bỏ để không khớp tràn lan. */
export const terms = q => fold(q).trim().split(/\s+/).filter(t => t && (t.length > 1 || HANGUL.test(t)));

/** Đoạn trích quanh chỗ khớp đầu tiên của `term` trong `text`: { before, hit, after }. */
export function snippet(text, term, width = 60) {
  const i = fold(text).indexOf(term);
  if (i < 0) return { before: text.slice(0, width * 2), hit: '', after: '' };
  const s = Math.max(0, i - width), e = Math.min(text.length, i + term.length + width);
  return {
    before: (s > 0 ? '…' : '') + text.slice(s, i),
    hit: text.slice(i, i + term.length),
    after: text.slice(i + term.length, e) + (e < text.length ? '…' : ''),
  };
}

/**
 * Tìm bài: `items` = [{ title, md, ... }]. Bài phải chứa đủ mọi từ khoá (ở tên hoặc nội dung).
 * Trả về [{ item, inTitle, whole, count, snip }], tối đa `limit`. Đoạn trích ưu tiên chỗ khớp nguyên cụm.
 */
export function searchItems(items, q, limit = 40) {
  const ts = terms(q), phrase = ts.join(' ');
  if (!ts.length) return [];
  const out = [];
  for (const item of items) {
    const text = item.text ??= plainText(item.md), ft = item.ftext ??= fold(text), fti = fold(item.title);
    if (!ts.every(t => ft.includes(t) || fti.includes(t))) continue;
    const count = ts.reduce((n, t) => n + ft.split(t).length - 1, 0);
    const inTitle = ts.every(t => fti.includes(t)), whole = ft.includes(phrase) || fti.includes(phrase);
    out.push({ item, inTitle, whole, count, snip: snippet(text, ft.includes(phrase) ? phrase : ts.find(t => ft.includes(t)) || ts[0]) });
  }
  // Khớp ở tên bài, rồi khớp nguyên cụm, rồi nhiều lần khớp hơn.
  return out.sort((a, b) => b.inTitle - a.inTitle || b.whole - a.whole || b.count - a.count).slice(0, limit);
}

/** Tìm từ vựng trong các cặp { ko, vi }: khớp chữ Hàn hoặc nghĩa, bỏ trùng; khớp từ đầu xếp trước. */
export function searchWords(cards, q, limit = 20) {
  const ts = terms(q);
  if (!ts.length) return [];
  const seen = new Set(), out = [];
  for (const c of cards) {
    if (seen.has(c.ko)) continue;
    const k = fold(c.ko), v = fold(c.vi);
    if (!ts.every(t => k.includes(t) || v.includes(t))) continue;
    seen.add(c.ko);
    out.push({ ...c, starts: ts.some(t => k.startsWith(t) || v.startsWith(t)) });
  }
  return out.sort((a, b) => b.starts - a.starts || a.ko.length - b.ko.length).slice(0, limit).map(({ starts, ...c }) => c);
}

/** Buổi ôn, kiểm tra, tổng hợp: không đưa vào sổ tay ngữ pháp. */
const REVIEW = /^(Ôn|Tổng ôn|Kiểm tra)|tự kiểm tra|Bài kiểm tra|Thi thử/i;

/**
 * Sổ tay ngữ pháp của một cấp: các buổi có kỹ năng Ngữ pháp (trừ buổi ôn) và các bài đào sâu Ngữ pháp,
 * theo thứ tự trong giáo trình.
 */
export function grammarList(course) {
  const days = (course.days || []).filter(d => d.skills?.includes('Ngữ pháp') && !REVIEW.test(d.title));
  const track = (course.tracks || []).find(t => t.skill === 'Ngữ pháp' || t.key === 'ngu-phap')?.lessons || [];
  return [...days, ...track];
}
