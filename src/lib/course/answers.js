// Trình bày đáp án cho dễ đọc trên điện thoại: một ô đáp án dài được tách thành từng dòng
// theo "Câu N", "1.", "(1)", "a)"… mà không phải sửa file đáp án. Hàm thuần.

// Mốc cấp trên (mỗi câu lớn) và cấp dưới (ý nhỏ trong câu); số trong mốc phải tăng liên tiếp mới tính.
const TOP = [
  /(?:^|\s)(Câu\s*(\d+|[A-H])\s*[.:–-]?)(?=\s)/g,
  /(?:^|\s)(Đoạn\s*(\d+)\s*[.:–-]?)(?=\s)/g,
  /(?:^|\s)(Phần\s*(\d+)\s*[.:–-]?)(?=\s)/g,
  /(?:^|\s)((\d+)\.)(?=\s)/g,
];
const SUB = [
  /(?:^|\s)(\((\d+)\))(?=\s)/g,
  /(?:^|\s)(([a-h])\))(?=\s)/g,
  /(?:^|\s)(([㉠-㉧]))(?=\s)/g,
];
const ALL = [...TOP, ...SUB];

/** Số thứ tự của mốc: 1, 2… hoặc a/A/㉠ = 1, b/B/㉡ = 2… */
const ord = v => (/\d/.test(v) ? +v : /[㉠-㉧]/.test(v) ? v.charCodeAt(0) - 0x3260 + 1 : v.toLowerCase().charCodeAt(0) - 96);

/** Vị trí các mốc cùng một kiểu tạo thành dãy 1, 2, 3… liên tiếp (bắt đầu từ 1, riêng "Câu N" bắt đầu từ số bất kỳ). */
function seq(text, re) {
  const out = [];
  let prev = null;
  for (const m of text.matchAll(re)) {
    const v = ord(m[2]);
    if (prev === null ? (/^Câu/.test(m[1]) || v === 1) : v === prev + 1) {
      out.push(m.index + m[0].indexOf(m[1]));
      prev = v;
    }
  }
  return out.length >= 2 ? out : [];
}

/** Trong các kiểu mốc `res`, chọn kiểu xuất hiện sớm nhất (có ít nhất 2 mốc). */
function marks(text, res) {
  let best = [];
  for (const re of res) {
    const m = seq(text, re);
    if (m.length && (!best.length || m[0] < best[0])) best = m;
  }
  return best;
}

/** Giải thích từng lựa chọn nối bằng "; ② …; ③ …" → mỗi lựa chọn một dòng (cần ít nhất 2). */
function byOption(text) {
  const parts = text.split(/;\s+(?=[①②③④])/);
  return parts.length >= 3 ? parts.map(x => x.trim()) : [text];
}

const cut = (text, at) => {
  const head = text.slice(0, at[0]).trim();
  const parts = at.map((p, i) => text.slice(p, at[i + 1] ?? text.length).trim().replace(/[;,·]\s*$/, ''));
  return { head, parts };
};

/** Một ô đáp án → Markdown: đoạn mở đầu (nếu có), rồi danh sách các câu, mỗi câu có thể có ý con thụt vào. */
export function answerMd(text) {
  const t = text.trim();
  const groups = t.split(/\s+·\s+/);
  if (groups.length > 1) return groups.map(answerMd).join('\n');
  const top = marks(t, TOP);
  if (top.length) {
    const { head, parts } = cut(t, top);
    const lines = parts.flatMap(p => {
      // Che mốc cấp trên ở đầu ("Câu 1.", "2.") để không bị đếm lại khi tìm ý con.
      const ml = (p.match(/^(?:Câu\s*\S+|Đoạn\s*\d+|Phần\s*\d+|\d+\.)/) || [''])[0].length;
      const sub = marks(' '.repeat(ml) + p.slice(ml), ALL);
      if (!sub.length) return [`- ${byOption(p)[0]}`, ...byOption(p).slice(1).map(x => `  - ${x}`)];
      const s = cut(p, sub);
      return [`- ${s.head}`, ...s.parts.map(x => `  - ${x}`)];
    });
    return [head, ...lines].filter(Boolean).join('\n');
  }
  const sub = marks(t, SUB);
  if (!sub.length) {
    const o = byOption(t);
    return o.length > 1 ? [o[0], ...o.slice(1).map(x => `- ${x}`)].join('\n') : t;
  }
  const { head, parts } = cut(t, sub);
  return [head, ...parts.map(p => `- ${p}`)].filter(Boolean).join('\n');
}

/** Danh sách [mã, đáp án] → Markdown: mỗi bài một tiêu đề đậm và phần đáp án đã tách dòng. */
export const answersBlockMd = rows => rows.map(([id, a]) => `**Bài ${id}**\n${answerMd(a)}`).join('\n\n');

/**
 * Trang Đáp án của cấp: bảng "| Bài | Đáp án |" đổi thành từng khối dễ đọc; các bảng khác giữ nguyên.
 */
export function answerPageMd(md) {
  const L = md.split('\n'), out = [];
  for (let i = 0; i < L.length; i++) {
    if (/^\|\s*Bài\s*\|\s*Đáp án\s*\|\s*$/.test(L[i]) && /^\|\s*-{3,}/.test(L[i + 1] || '')) {
      const rows = [];
      for (i += 2; i < L.length && L[i].startsWith('|'); i++) {
        const [k, ...rest] = L[i].trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim());
        rows.push([k, rest.join(' · ')]);
      }
      i--;
      out.push(answersBlockMd(rows));
      continue;
    }
    out.push(L[i]);
  }
  return out.join('\n');
}
