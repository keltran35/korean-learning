// Tiện ích chữ Hangul.
export const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
export const MEDIALS = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';

/** Ghép phụ âm đầu + nguyên âm thành 1 âm tiết (không patchim). */
export const syllable = (c, v) =>
  String.fromCharCode(0xac00 + (INITIALS.indexOf(c) * 21 + MEDIALS.indexOf(v)) * 28);

/**
 * Chuỗi để đưa cho giọng đọc. Một chữ cái đứng riêng được đọc thành âm tiết
 * cho dễ nghe: nguyên âm ㅓ → 어, phụ âm ㄱ → 가.
 */
export function spoken(t) {
  t = t.trim();
  if (t.length === 1) {
    if (MEDIALS.includes(t)) return syllable('ㅇ', t);
    if (INITIALS.includes(t)) return syllable(t, 'ㅏ');
  }
  return t;
}

/** Cụm chữ Hàn liên tiếp (có thể gồm nhiều từ cách nhau bởi dấu cách). */
export const hangulRun = () => /[가-힣ㄱ-ㅣ]+(?: +[가-힣ㄱ-ㅣ]+)*[?.!]?/g;
