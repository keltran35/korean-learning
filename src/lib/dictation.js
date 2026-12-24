// Nghe chép chính tả: chọn từ/câu để đọc, so bài gõ với đáp án theo từng âm tiết. Hàm thuần, không đụng DOM.

/** Các âm tiết (và chữ cái Hangul lẻ, chữ số) của chuỗi; bỏ khoảng trắng và dấu câu. */
export const syllables = s => [...String(s || '').normalize('NFC')].filter(ch => /[가-힣ㄱ-ㅣ0-9]/.test(ch));

/** Câu/từ đọc được để chép: chỉ chữ Hàn, dấu câu đơn giản, 2–18 âm tiết. */
export const dictatable = ko => /^[가-힣 ?!.,]+$/.test(ko) && syllables(ko).length >= 2 && syllables(ko).length <= 18;

/**
 * So bài gõ với đáp án theo dãy con chung dài nhất (LCS) của các âm tiết.
 * Trả về { ans: [{ ch, ok }] (âm tiết đáp án, ok = có trong bài gõ), typed: [{ ch, ok }] (âm tiết gõ, ok = khớp),
 * score (0–1, số âm tiết khớp / độ dài dài hơn), exact (khớp hết âm tiết), spacing (đúng âm tiết nhưng cách chữ khác) }.
 */
export function compare(answer, input) {
  const a = syllables(answer), b = syllables(input);
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const ans = a.map(ch => ({ ch, ok: false })), typed = b.map(ch => ({ ch, ok: false }));
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) { ans[i++].ok = true; typed[j++].ok = true; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++;
    else j++;
  }
  const hit = L[0][0], exact = hit === a.length && hit === b.length;
  const words = s => String(s || '').replace(/[?!.,]/g, ' ').trim().split(/\s+/).filter(Boolean).join(' ');
  return { ans, typed, score: a.length || b.length ? hit / Math.max(a.length, b.length) : 0, exact, spacing: exact && words(answer) !== words(input) };
}

/** Điểm một câu: chép đúng hết 20, còn lại theo tỉ lệ âm tiết đúng (tối đa 10). */
export const dictationPoints = r => (r.exact ? 20 : Math.round(r.score * 10));
