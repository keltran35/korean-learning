// Bài tập chia động từ, tính từ: tách từng ý khỏi Markdown và ghép với đáp án để gõ rồi chấm ngay. Hàm thuần.
import { VERBS, FORMS, variants } from '../korean/conjugate.js';

const HEAD = /^\*\*(?:Bài tập|Bài kiểm tra) [^*]+\*\*/;
const IS_CONJ = /(?:^|\s)(?:chia(?! sẻ)|đổi sang)(?=\s|:|$)/i;
const LIST = /^(.*?:)\s*((?:[가-힣]+다(?:\\\*)?(?:,\s*|(?=\.)))+)\.\s*(.*)$/;
const ITEM = /^\s*(?:-\s+)?\((\d+)\)\s+(.+)$/;
const VERB = /[가-힣]+(?<!니)다(?![가-힣])/;
const STARTS = /^\s*(?:chia|đổi sang)/i;

/** Bỏ dấu câu và khoảng trắng để so câu gõ với đáp án (không bắt lỗi viết cách). */
const norm = s => String(s).normalize('NFC').replace(/[\s.,?!~]/g, '');

/** Các cách viết được chấp nhận của đáp án `key` khi chia `verb` (보아요 = 봐요…). */
function accepts(verb, key) {
  const v = VERBS.find(x => x.ko === verb) || { ko: verb };
  const form = verb.length > 1 && Object.keys(FORMS).find(f => variants(v, f).has(key));
  return form ? [...variants(v, form)] : [key];
}

const words = s => s.trim().split(/\s+/);

/** `sent`: đề của từ này là cả câu tiếng Hàn. */
const itemOf = (label, verb, key, sent = '') => {
  const out = new Set(key.split(' / ').flatMap(k => accepts(verb, k.trim())));
  // Đề là cả câu ("김치가 맵다"): chỉ gõ phần đã chia ("매워요") cũng đúng.
  if (!/[,/]/.test(key) && sent && words(key).length > 1 && words(key).length === words(sent).length) out.add(words(key).at(-1));
  return { label, verb, key, ok: [...out].map(norm) };
};

/** Đáp án theo số ý: "(1) 탑시다. (ghi chú) (2) …" → { 1: '탑시다' }, chỉ giữ phần chữ Hàn đầu ô. */
function numbered(ans) {
  const out = {};
  for (const m of ans.matchAll(/\((\d+)\)\s*(.*?)(?=\s*\(\d+\)\s|$)/g)) {
    const ko = m[2].match(/^[가-힣][가-힣 ,.?!/]*/)?.[0].replace(/[\s.,/]+$/, '');
    if (ko) out[m[1]] = ko;
  }
  return out;
}

/** Tách phần Bài tập thành từng bài (đoạn mở đầu bằng "**Bài tập …**"); lời dẫn trước bài đầu nằm ở phần tử đầu. */
export function splitExercises(md) {
  const out = [[]];
  for (const line of md.split('\n')) {
    if (HEAD.test(line) && out.at(-1).some(l => l.trim())) out.push([]);
    out.at(-1).push(line);
  }
  return out.map(l => l.join('\n'));
}

/**
 * Bài chia động từ `md` (một bài) + ô đáp án `ans` → mảng xen kẽ Markdown và ý cần gõ { label, verb, key, ok };
 * không phải bài chia, hoặc đáp án không khớp số ý, thì null (hiện như bài thường). Nhận 2 kiểu:
 * - "Chia sang A: 가다, 오다." (hoặc "sang A và B:", mỗi từ 2 ý), đáp án là danh sách theo đúng thứ tự;
 * - từng dòng "(1) …" có một từ dạng 다; dòng không có (vd. câu dịch) giữ nguyên.
 */
export function conjSegs(md, ans) {
  const L = md.split('\n'), h = L.findIndex(l => HEAD.test(l));
  if (h < 0 || !ans) return null;
  const ask = L[h].replace(/^\*\*[^*]+\*\*/, '');
  if (!IS_CONJ.test(ask)) return null;
  const list = L[h].match(LIST);
  if (list) {
    const verbs = list[2].match(/[가-힣]+/g);
    const forms = list[1].match(/(?:chia sang|chia|đổi sang) (.+?) và (.+):$/i)?.slice(1) || [''];
    const n = verbs.length * forms.length;
    const keys = ans.replace(/\([^)]*\)/g, '').split(/[.,;]|\s–\s/).map(s => s.trim()).filter(Boolean).slice(0, n);
    if (keys.length < n || !keys.every(k => /^[가-힣 ]+$/.test(k))) return null;
    const items = verbs.flatMap((v, i) => forms.map((f, j) => itemOf(f ? `${v} → ${f}` : v, v, keys[i * forms.length + j])));
    return [[...L.slice(0, h), list[1]].join('\n'), ...items, [list[3], ...L.slice(h + 1)].join('\n')]
      .filter(s => typeof s !== 'string' || s.trim());
  }
  const keys = numbered(ans), segs = [];
  let buf = [];
  for (const line of L) {
    // Đề kiểu "Điền…, chia cho hợp": chỉ tính ý có ghi sẵn từ gốc trong ngoặc, vd. (입다).
    const m = line.match(ITEM), verb = m?.[2].match(STARTS.test(ask) ? VERB : /(?<=\()[가-힣]+다(?=[),])/)?.[0];
    if (!verb || !keys[m[1]]) { buf.push(line); continue; }
    if (buf.length) { segs.push(buf.join('\n')); buf = []; }
    segs.push(itemOf(`(${m[1]}) ${m[2]}`, verb, keys[m[1]], m[2].match(/^[가-힣 ]+다(?=[?.]?(?:\s*\(|$))/)?.[0]));
  }
  if (buf.length) segs.push(buf.join('\n'));
  const out = segs.filter(s => typeof s !== 'string' || s.trim());
  return out.some(s => typeof s !== 'string') ? out : null;
}

/** Câu gõ `text` có đúng với ý `item` không. */
export const checkConj = (item, text) => item.ok.includes(norm(text));
