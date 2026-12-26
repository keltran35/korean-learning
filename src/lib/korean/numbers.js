// Đọc số tiếng Hàn: số Hán-Hàn (giá tiền), số thuần Hàn, giờ.

// ---- Số Hán-Hàn và giá tiền

const DIGITS = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
function below10k(n) {
  let s = '';
  for (const [u, name] of [[1000, '천'], [100, '백'], [10, '십'], [1, '']]) {
    const d = Math.floor(n / u) % 10;
    if (d) s += (d === 1 && u > 1 ? '' : DIGITS[d]) + name;
  }
  return s;
}

/** Đọc số bằng số Hán-Hàn: 35000 → '삼만 오천', 10000 → '만', 1500 → '천오백'. */
export function sino(n) {
  n = Math.floor(n);
  if (!(n > 0)) return '영';
  const eok = Math.floor(n / 1e8), man = Math.floor(n / 1e4) % 1e4, rest = n % 1e4;
  const parts = [];
  if (eok) parts.push(below10k(eok) + '억');
  if (man) parts.push((man === 1 ? '' : below10k(man)) + '만');
  if (rest) parts.push(below10k(rest));
  return parts.join(' ');
}

/** 35000 → '35.000 won' (dấu chấm ngăn hàng nghìn như tiếng Việt). */
export const fmtWon = n => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} won`;

// ---- Số thuần Hàn, giờ, tuổi, đếm

const UNITS = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
const UNITS_MOD = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
const TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];

/**
 * Số thuần Hàn 1–99. `mod` = dạng đứng trước đơn vị đếm (한, 두, 세, 네, 스무): 3 → 셋, 3 cái → 세 개.
 */
export function native(n, mod = false) {
  n = Math.floor(n);
  if (!(n >= 1 && n <= 99)) return '';
  const t = Math.floor(n / 10), u = n % 10;
  if (mod && t === 2 && !u) return '스무';
  return TENS[t] + (mod ? UNITS_MOD : UNITS)[u];
}

/** Cách đọc giờ: giờ bằng số thuần Hàn + 시, phút bằng số Hán-Hàn + 분 (3:30 → 세 시 삼십 분). */
export const clockKo = (h, m) => `${native(h, true)} 시${m ? ` ${sino(m)} 분` : ''}`;
