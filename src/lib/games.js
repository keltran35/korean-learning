// Mini-game ôn bài: tạo câu hỏi, đọc số, chấm điểm, lưu kỷ lục. Hàm thuần, không đụng DOM.
// `rng` (hàm trả số trong [0, 1)) truyền vào để test được; mặc định Math.random.
import { VERBS, FORMS, typeOf, conjugate, mistakes, variants, noteFor } from './conjugate.js';
import { dictatable, syllables } from './dictation.js';
import { particleQuestions } from './particles.js';

/**
 * Mỗi game một kiểu chơi khác nhau. Mọi câu trắc nghiệm chọn 1 trong 4 (nghe từ, giá tiền, chia động từ, trợ từ,
 * gọi món, giờ) gom về "Ôn nhanh", chủ đề nằm trong src/lib/quick.js.
 */
export const GAMES = [
  { id: 'on-nhanh', icon: '⚡', name: 'Ôn nhanh', skill: 'Nghe', desc: 'Trắc nghiệm 10 câu: nghe từ, giá tiền, chia động từ, trợ từ, gọi món, giờ. Chọn một chủ đề hoặc trộn.' },
  { id: 'lat-the', icon: '🃏', name: 'Lật thẻ ghép đôi', skill: 'Từ vựng', desc: 'Lật thẻ, ghép chữ Hàn với nghĩa. Nhanh và ít lần lật sai thì nhiều điểm.' },
  { id: 'xep-cau', icon: '🧩', name: 'Xếp câu', skill: 'Ngữ pháp', desc: 'Xếp các mảnh thành câu tiếng Hàn đúng thứ tự.' },
  { id: 'nghe-chep', icon: '📝', name: 'Nghe chép', skill: 'Nghe', desc: 'Nghe một từ hoặc câu đã học rồi gõ lại bằng chữ Hàn. App tô từng âm tiết đúng, sai.' },
];
export const gameById = id => GAMES.find(g => g.id === id);

export const LIVES = 3;

export function shuffle(arr, rng = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const sample = (arr, n, rng) => shuffle(arr, rng).slice(0, n);

/** Bỏ cặp trùng chữ Hàn, cắt khoảng trắng thừa. */
export function cleanPool(cards) {
  const seen = new Set(), out = [];
  for (const c of cards || []) {
    const ko = String(c?.ko || '').trim(), vi = String(c?.vi || '').trim();
    if (!ko || !vi || seen.has(ko)) continue;
    seen.add(ko); out.push({ ko, vi });
  }
  return out;
}

export const tokens = ko => ko.trim().split(/\s+/);
/** Từ hoặc cụm ngắn (không có khoảng trắng). */
export const isWord = c => !/\s/.test(c.ko);
/** Câu đủ dài để xếp: 3–7 mảnh. */
export const isSentence = c => { const n = tokens(c.ko).length; return n >= 3 && n <= 7; };

/** Chọn tối đa `n` phần tử có `key` khác nhau. */
function distinctBy(arr, key, n) {
  const seen = new Set(), out = [];
  for (const x of arr) {
    const k = key(x);
    if (seen.has(k)) continue;
    seen.add(k); out.push(x);
    if (out.length === n) break;
  }
  return out;
}

/**
 * Câu hỏi "nghe chọn nghĩa": mỗi câu { ko, vi, options (4 nghĩa), answer (vị trí đúng) }.
 * Lựa chọn sai ưu tiên cùng loại (từ với từ, câu với câu). Kho có dưới 4 nghĩa khác nhau thì trả [].
 */
export function choiceQuestions(pool, n = 10, rng = Math.random) {
  const items = cleanPool(pool).filter(c => c.ko.length <= 24 && c.vi.length <= 60);
  if (new Set(items.map(c => c.vi)).size < 4) return [];
  return distinctBy(shuffle(items, rng), c => c.vi, n).map(c => {
    const others = shuffle(items.filter(x => x.vi !== c.vi), rng);
    const same = others.filter(x => isWord(x) === isWord(c));
    const wrong = distinctBy([...same, ...others], x => x.vi, 3).map(x => x.vi);
    const options = shuffle([c.vi, ...wrong], rng);
    return { ko: c.ko, vi: c.vi, options, answer: options.indexOf(c.vi) };
  });
}

/**
 * Bộ thẻ lật: `pairs` cặp ngắn, chữ Hàn và nghĩa đều không trùng.
 * Trả về các ô đã xáo { pair, side: 'ko' | 'vi', text } và danh sách cặp; thiếu cặp thì trả [].
 */
export function matchTiles(pool, pairs = 6, rng = Math.random) {
  const items = cleanPool(pool).filter(c => c.ko.length <= 10 && c.vi.length <= 24);
  const pick = distinctBy(shuffle(items, rng), c => c.vi, pairs);
  if (pick.length < Math.min(pairs, 4)) return { tiles: [], cards: [] };
  const tiles = pick.flatMap((c, i) => [{ pair: i, side: 'ko', text: c.ko }, { pair: i, side: 'vi', text: c.vi }]);
  return { tiles: shuffle(tiles, rng), cards: pick };
}

/** Câu hỏi xếp câu: { ko, vi, answer (các mảnh đúng thứ tự), tiles (đã xáo, khác thứ tự đúng) }. */
export function sentenceQuestions(pool, n = 5, rng = Math.random) {
  const items = cleanPool(pool).filter(isSentence);
  return sample(items, n, rng).map(c => {
    const answer = tokens(c.ko);
    let tiles = shuffle(answer, rng);
    for (let k = 0; k < 6 && sameOrder(tiles, answer); k++) tiles = shuffle(answer, rng);
    if (sameOrder(tiles, answer)) tiles = [...answer].reverse();
    return { ko: c.ko, vi: c.vi, answer, tiles };
  });
}
/** Hai cách xếp có cho ra cùng một câu không (mảnh trùng chữ thì đổi chỗ vẫn đúng). */
export const sameOrder = (a, b) => a.length === b.length && a.join(' ') === b.join(' ');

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

/** Giá tiền hay gặp: 100–900, 1.000–9.500, 10.000–95.000. */
function randomPrice(rng) {
  const k = Math.floor(rng() * 3);
  if (k === 0) return (1 + Math.floor(rng() * 9)) * 100;
  if (k === 1) return (2 + Math.floor(rng() * 18)) * 500;
  return (2 + Math.floor(rng() * 18)) * 5000 + (rng() < 0.5 ? 0 : 1000);
}

/** Các giá dễ nhầm với `p`: lệch một bậc (×10, ÷10), đổi chữ số đầu, đảo hai chữ số đầu. */
export function confusable(p) {
  const s = String(p), unit = 10 ** (s.length - 1);
  const c = [p * 10, p / 10, p + unit, p - unit, p + unit / 2];
  if (s.length > 1 && s[1] !== '0' && s[1] !== s[0]) c.push(+(s[1] + s[0] + s.slice(2)));
  return [...new Set(c)].filter(x => Number.isInteger(x) && x >= 100 && x <= 990000 && x !== p);
}

/**
 * Câu hỏi giá tiền, xen kẽ 2 kiểu:
 * - 'nghe': app đọc giá, chọn số đúng (options là số).
 * - 'doc': cho số, chọn cách đọc đúng (options là chữ Hàn).
 */
export function priceQuestions(n = 10, rng = Math.random) {
  const out = [], used = new Set();
  while (out.length < n) {
    const p = randomPrice(rng);
    if (used.has(p)) continue;
    used.add(p);
    const near = shuffle(confusable(p), rng).slice(0, 3);
    while (near.length < 3) { const x = randomPrice(rng); if (x !== p && !near.includes(x)) near.push(x); }
    const nums = shuffle([p, ...near], rng);
    const mode = out.length % 2 ? 'doc' : 'nghe';
    out.push({
      mode, price: p, ko: `${sino(p)} 원`, vi: fmtWon(p),
      options: nums.map(x => (mode === 'nghe' ? fmtWon(x) : `${sino(x)} 원`)),
      answer: nums.indexOf(p),
    });
  }
  return out;
}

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
const clockNum = (h, m) => `${h}:${String(m).padStart(2, '0')}`;

/** Đồ vật để đếm, kèm đơn vị đếm. */
const COUNTED = [
  { ko: '커피', vi: 'ly cà phê', c: '잔' }, { ko: '사과', vi: 'quả táo', c: '개' }, { ko: '학생', vi: 'học sinh', c: '명' },
  { ko: '책', vi: 'quyển sách', c: '권' }, { ko: '맥주', vi: 'chai bia', c: '병' }, { ko: '고양이', vi: 'con mèo', c: '마리' },
];

/** Phạm vi số thuần Hàn theo tiến độ: Sơ cấp 1 mở sau buổi 45 (số thuần Hàn) và 46 (giờ); từ Sơ cấp 2 đủ cả. */
export function numberScope(level, isDone = () => false) {
  const n = Number(String(level).replace('cap-', '')) || 0;
  return { native: n >= 2 || (n === 1 && isDone('cap-1:45')), clock: n >= 2 || (n === 1 && isDone('cap-1:46')) };
}

/**
 * Câu hỏi chủ đề "Giờ, tuổi, đếm" của Ôn nhanh, xoay vòng 4 kiểu:
 * - 'gio-doc': nhìn giờ (3:30), chọn cách đọc; 'gio-nghe': nghe giờ, chọn giờ đúng;
 * - 'tuoi': nhìn tuổi, chọn cách đọc (스물다섯 살); 'dem': nhìn số lượng, chọn cách đếm (커피 세 잔).
 * Lựa chọn sai là lỗi hay gặp: dùng số Hán-Hàn (삼 시), quên đổi sang dạng trước đơn vị (셋 시, 스물 살), lệch một số.
 */
export function clockQuestions(n = 10, rng = Math.random) {
  const pick = (a, b) => a + Math.floor(rng() * (b - a + 1));
  const kinds = shuffle(['gio-doc', 'gio-nghe', 'tuoi', 'dem'], rng);
  const out = [], used = new Set();
  for (let k = 0; out.length < n && k < n * 20; k++) {
    const mode = kinds[out.length % kinds.length];
    let q;
    if (mode === 'gio-doc' || mode === 'gio-nghe') {
      const h = pick(1, 12), m = pick(0, 11) * 5, up = h % 12 + 1, down = (h + 10) % 12 + 1;
      if (mode === 'gio-doc') {
        const wrong = [`${sino(h)} 시${m ? ` ${sino(m)} 분` : ''}`, `${native(h)} 시${m ? ` ${sino(m)} 분` : ''}`,
          m ? `${native(h, true)} 시 ${native(m)} 분` : '', clockKo(up, m), clockKo(down, m)];
        q = { mode, ko: clockKo(h, m), vi: clockNum(h, m), wrong, koOptions: true, show: clockNum(h, m), note: m === 30 ? `Cũng nói: ${native(h, true)} 시 반` : '' };
      } else {
        const wrong = [clockNum(up, m), clockNum(down, m), clockNum(h, (m + 30) % 60), clockNum(h, m === 10 ? 20 : 10)];
        q = { mode, ko: clockKo(h, m), vi: clockNum(h, m), wrong, koOptions: false, answerText: clockNum(h, m), note: m === 30 ? `Cũng nói: ${native(h, true)} 시 반` : '' };
      }
    } else if (mode === 'tuoi') {
      const a = pick(2, 60), ten = a + (a > 50 ? -10 : 10);
      const wrong = [`${sino(a)} 살`, `${native(a)} 살`, `${native(ten, true)} 살`, `${native(a + 1, true)} 살`];
      q = { mode, ko: `${native(a, true)} 살`, vi: `${a} tuổi`, wrong, koOptions: true, show: `${a} tuổi` };
    } else {
      const it = COUNTED[pick(0, COUNTED.length - 1)], c = pick(1, 12);
      const say = x => `${it.ko} ${native(x, true)} ${it.c}`;
      const wrong = [`${it.ko} ${sino(c)} ${it.c}`, `${it.ko} ${native(c)} ${it.c}`, say(c + 1), say(c > 1 ? c - 1 : c + 2)];
      q = { mode, ko: say(c), vi: `${c} ${it.vi}`, wrong, koOptions: true, show: `${c} ${it.vi}` };
    }
    if (used.has(q.ko)) continue;
    used.add(q.ko);
    const right = q.answerText || q.ko;
    const wrong = shuffle([...new Set(q.wrong)].filter(x => x && x !== right), rng).slice(0, 3);
    const options = shuffle([right, ...wrong], rng);
    const { wrong: _w, answerText: _a, ...rest } = q;
    out.push({ ...rest, options, answer: options.indexOf(right) });
  }
  return out;
}

// ---- Trợ từ (chủ đề của Ôn nhanh)

/** Câu hỏi chọn trợ từ trong các vai trò `roles` đã học (xem particles.js). */
export const particleGame = (roles, n = 10, rng = Math.random) => particleQuestions(roles, n, rng, shuffle);

// ---- Nghe chép

/**
 * Từ/câu để nghe chép: chỉ chữ Hàn, 2–18 âm tiết, không trùng. Xen từ ngắn và câu dài:
 * khoảng một nửa là câu từ 4 âm tiết trở lên (nếu kho có đủ).
 */
export function dictationItems(pool, n = 8, rng = Math.random) {
  const items = shuffle(cleanPool(pool).filter(c => dictatable(c.ko)), rng);
  const long = items.filter(c => syllables(c.ko).length >= 4), short = items.filter(c => syllables(c.ko).length < 4);
  const k = Math.min(long.length, Math.ceil(n / 2));
  return shuffle([...long.slice(0, k), ...short.slice(0, n - k), ...long.slice(k)].slice(0, n), rng);
}

// ---- Chia động từ

const FORM_SHORT = { 'hien-tai': 'hiện tại', 'qua-khu': 'quá khứ', 'trang-trong': 'trang trọng', 'kinh-ngu': 'kính ngữ' };

/**
 * Câu hỏi chia động từ trong phạm vi `scope` ({ forms, types } từ `verbScope`): mỗi câu một từ khác nhau,
 * { verb, form, ko (dạng đúng), vi, miss, options (4 dạng chữ Hàn), answer }.
 * Lựa chọn sai ưu tiên lỗi hay gặp (chia như có quy tắc, sai 아/어, sai 습니다/(으)세요), thiếu thì lấy dạng khác của cùng từ.
 */
export function verbQuestions(scope, n = 10, rng = Math.random) {
  const forms = scope?.forms || [], types = scope?.types || [];
  const pairs = VERBS.filter(v => types.includes(typeOf(v)))
    .flatMap(v => forms.filter(f => conjugate(v, f)).map(form => ({ v, form })));
  return distinctBy(shuffle(pairs, rng), p => p.v.ko, n).map(({ v, form }) => {
    const ko = conjugate(v, form), ok = variants(v, form);
    const near = forms.filter(f => f !== form), far = Object.keys(FORMS).filter(f => !forms.includes(f));
    const other = [...shuffle(near, rng), ...shuffle(far, rng)].map(f => conjugate(v, f));
    const wrong = [...new Set([...shuffle(mistakes(v, form), rng), ...other])].filter(x => x && !ok.has(x)).slice(0, 3);
    const options = shuffle([ko, ...wrong], rng), note = noteFor(v, form) ? ` (${noteFor(v, form)})` : '';
    return {
      verb: v, form, ko, options, answer: options.indexOf(ko), koOptions: true, show: v.ko,
      vi: `${v.vi}, ${FORM_SHORT[form]}${note}`,
      miss: { ko: v.ko, vi: `${v.vi} → ${ko}${note}` },
    };
  });
}

// ---- Điểm

/** Điểm một câu đúng theo chuỗi đúng liên tiếp (tính cả câu này): 10, 20, … tối đa 50. */
export const comboPoints = streak => 10 * Math.min(5, Math.max(1, streak));

/** Điểm lật thẻ: mỗi cặp 50, trừ 2 điểm mỗi giây và 10 điểm mỗi lần lật sai, tối thiểu 10. */
export const matchScore = (sec, misses, pairs) => Math.max(10, pairs * 50 - Math.round(sec) * 2 - misses * 10);

/** Điểm xếp câu: đúng ngay 20, đúng sau khi nghe gợi ý 10. */
export const sentencePoints = hinted => (hinted ? 10 : 20);

// ---- Điểm tích lũy, danh hiệu, đóng băng chuỗi

/** Danh hiệu theo tổng điểm tích lũy (không bao giờ giảm, kể cả khi tiêu điểm). */
export const RANKS = [
  { min: 0, icon: '🌱', name: 'Tập sự' },
  { min: 1000, icon: '🍵', name: 'Khách quen' },
  { min: 3000, icon: '🍜', name: 'Thực khách sành ăn' },
  { min: 7000, icon: '🏮', name: 'Chủ quầy nhỏ' },
  { min: 15000, icon: '🔥', name: 'Đầu bếp chính' },
  { min: 30000, icon: '🌟', name: 'Huyền thoại Seoul' },
];

/** Danh hiệu hiện tại: { i, icon, name, min, next (mốc kế tiếp hoặc null) }. */
export function rankOf(xp = 0) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1].min) i++;
  return { i, ...RANKS[i], next: RANKS[i + 1]?.min ?? null };
}

/** Cộng `n` điểm (vd. điểm một cảnh Một năm ở Seoul) vào tích lũy và điểm tiêu được. Trả về { store, rankUp }. */
export function addPoints(store, n) {
  const s = { ...emptyGameStore(), ...store };
  n = Math.max(0, Math.round(n) || 0);
  const before = rankOf(s.xp);
  s.xp += n; s.coins += n;
  const after = rankOf(s.xp);
  return { store: s, rankUp: after.i > before.i ? after : null };
}

/** Giá một lần đóng băng chuỗi và số lượng giữ tối đa. */
export const FREEZE_PRICE = 500;
export const FREEZE_MAX = 2;

/** Đổi điểm lấy một đóng băng chuỗi. Trả về { store, ok, why }. */
export function buyFreeze(store) {
  const s = { ...emptyGameStore(), ...store };
  if (s.freezes >= FREEZE_MAX) return { store: s, ok: false, why: `Chỉ giữ được tối đa ${FREEZE_MAX} đóng băng.` };
  if (s.coins < FREEZE_PRICE) return { store: s, ok: false, why: `Cần ${FREEZE_PRICE} điểm, bạn đang có ${s.coins}.` };
  return { store: { ...s, coins: s.coins - FREEZE_PRICE, freezes: s.freezes + 1 }, ok: true, why: '' };
}

// ---- Kỷ lục, thử thách hôm nay

/**
 * Lý do game còn khoá (kho từ đã học chưa đủ), hoặc '' nếu chơi được. "Ôn nhanh" luôn mở (chủ đề Giá tiền
 * không cần từ đã học); từng chủ đề của nó khoá riêng qua `topicLock` (quick.js).
 */
export function lockReason(id, pool, scope = null) {
  if (id === 'lat-the' && !matchTiles(pool).tiles.length) return 'Cần học thêm vài buổi để có đủ từ.';
  if (id === 'xep-cau' && cleanPool(pool).filter(isSentence).length < 3) return 'Cần học thêm vài buổi có câu ví dụ dài.';
  if (id === 'nghe-chep' && dictationItems(pool, 5).length < 5) return 'Cần học thêm vài buổi để có đủ từ.';
  return '';
}

/** Mã các game đang chơi được với kho từ `pool` và phạm vi chia động từ `scope`. */
export const playableGames = (pool, scope = null) => GAMES.map(g => g.id).filter(id => !lockReason(id, pool, scope));

/**
 * Game của thử thách hôm nay: cố định theo ngày, đổi mỗi ngày, chỉ chọn trong `playable`.
 * Game rơi vào ngày đó đang khoá thì lấy game chơi được kế tiếp (theo thứ tự GAMES),
 * nên mở khoá thêm game giữa ngày không làm đổi thử thách đã chọn. Không có game nào chơi được thì trả null.
 */
export function dailyGame(day, playable = GAMES.map(g => g.id)) {
  let h = 0;
  for (const ch of day) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const all = GAMES.map(g => g.id);
  for (let k = 0; k < all.length; k++) {
    const id = all[(h + k) % all.length];
    if (playable.includes(id)) return id;
  }
  return null;
}

/**
 * Dữ liệu game: best = kỷ lục từng game, plays = số lượt, daily = ngày đã xong thử thách,
 * xp = tổng điểm tích lũy (tính danh hiệu), coins = điểm còn tiêu được, freezes = số đóng băng chuỗi đang giữ.
 */
export const emptyGameStore = () => ({ best: {}, plays: 0, daily: null, xp: 0, coins: 0, freezes: 0 });

/**
 * Ghi một lượt chơi, cộng điểm vào tổng tích lũy và điểm tiêu được. `dailyId`: game của thử thách hôm nay.
 * Trả về { store, best (kỷ lục mới?), daily (vừa xong thử thách hôm nay?), rankUp (danh hiệu mới hoặc null) }.
 */
export function recordPlay(store, id, score, today, dailyId = dailyGame(today)) {
  const s = { ...emptyGameStore(), ...store, best: { ...(store?.best || {}) } };
  score = Math.max(0, Math.round(score) || 0);
  const best = score > (s.best[id] || 0);
  if (best) s.best[id] = score;
  s.plays = (s.plays || 0) + 1;
  const daily = dailyId === id && s.daily !== today;
  if (daily) s.daily = today;
  const before = rankOf(s.xp);
  s.xp += score; s.coins += score;
  const after = rankOf(s.xp);
  return { store: s, best, daily, rankUp: after.i > before.i ? after : null };
}

/** Làm sạch dữ liệu game đọc từ bản sao lưu. */
/** Game cũ đã gộp vào game khác: kỷ lục của chúng chuyển sang game mới (lấy điểm cao nhất). */
const MERGED = { nghe: 'on-nhanh', 'di-cho': 'on-nhanh', 'chia-dong-tu': 'on-nhanh' };

/** Kỷ lục theo mã game hiện có: chuyển kỷ lục game cũ (MERGED), bỏ mã lạ và điểm không hợp lệ. */
export function migrateBest(raw) {
  const best = {};
  for (const [id, x] of Object.entries(raw && typeof raw === 'object' ? raw : {})) {
    const to = MERGED[id] || id;
    if (gameById(to) && Number.isFinite(x) && x > 0) best[to] = Math.max(best[to] || 0, Math.round(x));
  }
  return best;
}

export function cleanGameStore(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const best = migrateBest(v.best);
  const num = x => (Number.isFinite(x) && x > 0 ? Math.round(x) : 0);
  const xp = num(v.xp);
  return {
    best,
    plays: Number.isInteger(v.plays) && v.plays > 0 ? v.plays : 0,
    daily: typeof v.daily === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v.daily) ? v.daily : null,
    xp,
    coins: Math.min(num(v.coins), xp),
    freezes: Math.min(num(v.freezes), FREEZE_MAX),
  };
}
