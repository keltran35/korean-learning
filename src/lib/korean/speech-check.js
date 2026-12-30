// Chấm câu đọc to: so câu mẫu với chữ mà máy nghe được, chỉ ra âm tiết khác và mẹo phát âm. Hàm thuần.
import { syllables } from '../games/dictation.js';
import { INITIALS, MEDIALS } from './hangul.js';
import { native, sino } from './numbers.js';

// Đơn vị đi với số thuần Hàn (세 시, 두 잔); còn lại đọc số Hán-Hàn (삼십 분, 오천 원).
const NATIVE_UNIT = /^\s*(시간|시(?!월)|살|개(?!월)|명|잔|권|병|마리|장|번째|그릇|송이)/;

/** Máy hay ghi số bằng chữ số ("3시", "5,000원"): đổi lại thành cách đọc. */
export const digitsToKo = s => String(s || '').replace(/(\d),(?=\d{3})/g, '$1')
  .replace(/\d+/g, (d, i, all) => (NATIVE_UNIT.test(all.slice(i + d.length)) && native(+d, true)) || sino(+d));

const FINALS = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
/** Tách một âm tiết: [phụ âm đầu, nguyên âm, patchim]; không phải âm tiết đủ thì null. */
export function jamo(ch) {
  const n = String(ch).charCodeAt(0) - 0xac00;
  return n >= 0 && n < 11172 ? [INITIALS[Math.floor(n / 588)], MEDIALS[Math.floor(n / 28) % 21], FINALS[n % 28]] : null;
}

// Các nguyên âm người Hàn ngày nay đọc như nhau.
const VOWEL = { ㅔ: 'ㅐ', ㅖ: 'ㅒ', ㅚ: 'ㅙ', ㅞ: 'ㅙ' };
/** Hai âm tiết đọc như nhau (vd. 네 và 내) nên không tính là sai. */
function sameSound(a, b) {
  if (a === b) return true;
  const x = jamo(a), y = jamo(b);
  return !!x && !!y && x[0] === y[0] && x[2] === y[2] && (VOWEL[x[1]] || x[1]) === (VOWEL[y[1]] || y[1]);
}

const KINDS = [['ㄱ', 'ㅋ', 'ㄲ'], ['ㄷ', 'ㅌ', 'ㄸ'], ['ㅂ', 'ㅍ', 'ㅃ'], ['ㅈ', 'ㅊ', 'ㅉ'], ['ㅅ', '', 'ㅆ']];
const KIND_TIP = ['nói nhẹ, gần như không bật hơi', 'bật hơi mạnh, tay để trước miệng thấy có gió', 'căng họng, giọng cao và gọn, không bật hơi'];
const VOWEL_TIP = {
  ㅓ: 'gần như "ơ/o" mở, miệng không tròn', ㅗ: 'gần như "ô", môi tròn đưa ra trước', ㅡ: 'như "ư", môi dẹt', ㅜ: 'như "u", môi tròn',
  ㅕ: 'như "iơ" đọc liền, miệng không tròn', ㅛ: 'như "iô" đọc liền, môi tròn', ㅐ: 'như "e", miệng mở', ㅏ: 'như "a", miệng mở to', ㅣ: 'như "i"',
};
const FINAL_TIP = { ㄹ: 'cong lưỡi chạm vòm miệng và giữ', ㄴ: 'như "n" cuối, đầu lưỡi chạm chân răng trên', ㅇ: 'như "ng" cuối', ㅁ: 'như "m" cuối, ngậm môi' };

/** Mẹo cho một âm tiết đọc `want` mà máy nghe thành `heard`; '' nếu không có gì để mách. */
export function tipFor(want, heard) {
  const a = jamo(want), b = jamo(heard);
  if (!a || !b) return '';
  if (a[0] !== b[0]) {
    const k = KINDS.find(l => l.includes(a[0]) && l.includes(b[0]));
    return k ? `${want}: ${a[0]} ${KIND_TIP[k.indexOf(a[0])]} (máy nghe thành ${b[0]}).` : '';
  }
  if ((VOWEL[a[1]] || a[1]) !== (VOWEL[b[1]] || b[1])) return VOWEL_TIP[a[1]] ? `${want}: ${a[1]} ${VOWEL_TIP[a[1]]} (máy nghe thành ${b[1]}).` : '';
  if (a[2] === b[2]) return '';
  if (!a[2]) return `${want}: không có patchim, đừng khép âm ở cuối (máy nghe thành ${heard}).`;
  return `${want}: patchim ${a[2]}${FINAL_TIP[a[2]] ? ` ${FINAL_TIP[a[2]]}` : b[2] ? '' : ' phải khép lại, đừng bỏ mất'} (máy nghe thành ${heard}).`;
}

/** Căn hai dãy âm tiết sao cho ít chỗ khác nhất: [{ want, heard }], một bên là '' khi thiếu hoặc thừa. */
function align(a, b) {
  const D = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i + j));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    D[i][j] = Math.min(D[i - 1][j - 1] + (sameSound(a[i - 1], b[j - 1]) ? 0 : 1), D[i - 1][j] + 1, D[i][j - 1] + 1);
  const out = [];
  for (let i = a.length, j = b.length; i || j;) {
    if (i && j && D[i][j] === D[i - 1][j - 1] + (sameSound(a[i - 1], b[j - 1]) ? 0 : 1)) out.push({ want: a[--i], heard: b[--j] });
    else if (i && D[i][j] === D[i - 1][j] + 1) out.push({ want: a[--i], heard: '' });
    else out.push({ want: '', heard: b[--j] });
  }
  return out.reverse();
}

/**
 * So câu mẫu với các cách nghe `alts` máy đưa ra, lấy cách khớp nhất. Trả về
 * { heard (chữ máy nghe), ans: [{ ch, ok }] theo âm tiết của câu mẫu, score (0–1), exact, tips: tối đa 2 mẹo }.
 */
export function checkSpeech(answer, alts) {
  const a = syllables(answer);
  let best = { heard: '', ans: a.map(ch => ({ ch, ok: false })), score: 0, exact: false, tips: [] };
  for (const heard of alts || []) {
    const b = syllables(digitsToKo(heard)), pairs = align(a, b);
    const ok = p => !!p.want && !!p.heard && sameSound(p.want, p.heard);
    const hit = pairs.filter(ok).length, score = hit / Math.max(a.length, b.length, 1);
    if (best.heard && score <= best.score) continue;
    best = {
      heard, score, exact: a.length > 0 && hit === pairs.length,
      ans: pairs.filter(p => p.want).map(p => ({ ch: p.want, ok: ok(p) })),
      tips: [...new Set(pairs.filter(p => !ok(p)).map(p => tipFor(p.want, p.heard)).filter(Boolean))].slice(0, 2),
    };
  }
  return best;
}

/** Từ mức này coi như đọc được câu (máy nhận giọng nói cũng hay nghe nhầm một, hai âm). */
export const SPEAK_PASS = 0.8;

/** Điểm một câu: khớp hết ngay lần đầu 20, khớp hết ở lần sau 15, còn lại theo tỉ lệ (tối đa 10). */
export const speakPoints = (r, tries) => (r.exact ? (tries > 1 ? 15 : 20) : Math.round(r.score * 10));
