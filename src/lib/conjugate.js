// Chia động từ / tính từ tiếng Hàn: 아요/어요, quá khứ 았/었어요, trang trọng 습니다/ㅂ니다, kính ngữ (으)세요,
// kể cả bất quy tắc ㅂ ㄷ 르 ㄹ ㅡ ㅎ ㅅ. Hàm thuần, không đụng DOM.
import { INITIALS, MEDIALS } from './hangul.js';

const FINALS = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

/** Tách một âm tiết thành { l (phụ âm đầu), v (nguyên âm), t (patchim, '' nếu không có) }. */
export function split(ch) {
  const c = ch.charCodeAt(0) - 0xac00;
  if (c < 0 || c > 11171) return null;
  return { l: INITIALS[Math.floor(c / 588)], v: MEDIALS[Math.floor((c % 588) / 28)], t: FINALS[c % 28] };
}

/** Ghép phụ âm đầu + nguyên âm + patchim thành một âm tiết. */
export const join = (l, v, t = '') =>
  String.fromCharCode(0xac00 + (INITIALS.indexOf(l) * 21 + MEDIALS.indexOf(v)) * 28 + FINALS.indexOf(t));

/** Đổi âm tiết cuối của `s` bằng hàm `f({l,v,t}) → {l,v,t}`. */
const editLast = (s, f) => { const p = f(split(s.at(-1))); return s.slice(0, -1) + join(p.l, p.v, p.t); };

/**
 * Kho động từ / tính từ hay gặp ở TOPIK I. pos: 'dt' động từ, 'tt' tính từ (có/không có cũng xếp vào 'tt'
 * để không hỏi kính ngữ). irr: loại bất quy tắc không tự đoán được từ chữ (ㅂ ㄷ ㅅ ㅎ);
 * 하다, 르, ㄹ, ㅡ được nhận ra tự động.
 */
export const VERBS = [
  // Có quy tắc, gốc không patchim
  ['가다', 'đi'], ['오다', 'đến'], ['보다', 'xem'], ['자다', 'ngủ'], ['사다', 'mua'], ['만나다', 'gặp'],
  ['마시다', 'uống'], ['배우다', 'học'], ['주다', 'cho'], ['기다리다', 'chờ'], ['가르치다', 'dạy'],
  ['보내다', 'gửi'], ['서다', 'đứng'], ['켜다', 'bật (đèn)'], ['되다', 'trở thành'], ['쉬다', 'nghỉ'],
  ['다니다', 'đi (học, làm) đều đặn'], ['일어나다', 'thức dậy'], ['타다', 'đi (xe), cưỡi'], ['끝나다', 'kết thúc'],
  ['지내다', 'sống, trải qua'], ['내리다', 'xuống (xe)'],
  // Có quy tắc, gốc có patchim (kể cả những từ trông giống bất quy tắc)
  ['먹다', 'ăn'], ['읽다', 'đọc'], ['앉다', 'ngồi'], ['입다', 'mặc'], ['받다', 'nhận'], ['닫다', 'đóng'],
  ['웃다', 'cười'], ['씻다', 'rửa'], ['찾다', 'tìm'], ['잡다', 'nắm, bắt'],
  ['좋다', 'tốt', 'tt'], ['많다', 'nhiều', 'tt'], ['작다', 'nhỏ', 'tt'], ['괜찮다', 'ổn, không sao', 'tt'],
  ['좁다', 'hẹp', 'tt'], ['넓다', 'rộng', 'tt'], ['있다', 'có', 'tt'], ['없다', 'không có', 'tt'],
  // 하다
  ['공부하다', 'học bài'], ['일하다', 'làm việc'], ['운동하다', 'tập thể dục'], ['좋아하다', 'thích'],
  ['전화하다', 'gọi điện'], ['깨끗하다', 'sạch', 'tt'], ['따뜻하다', 'ấm', 'tt'], ['피곤하다', 'mệt', 'tt'],
  // ㅡ
  ['쓰다', 'viết'], ['끄다', 'tắt'], ['크다', 'to, cao', 'tt'], ['바쁘다', 'bận', 'tt'], ['아프다', 'đau, ốm', 'tt'],
  ['예쁘다', 'đẹp', 'tt'], ['기쁘다', 'vui', 'tt'], ['슬프다', 'buồn', 'tt'], ['배고프다', 'đói', 'tt'],
  // ㄹ
  ['살다', 'sống'], ['만들다', 'làm (ra)'], ['알다', 'biết'], ['놀다', 'chơi'], ['열다', 'mở'], ['팔다', 'bán'],
  ['길다', 'dài', 'tt'], ['멀다', 'xa', 'tt'],
  // ㅂ
  ['돕다', 'giúp', 'dt', 'ㅂ'], ['눕다', 'nằm', 'dt', 'ㅂ'], ['춥다', 'lạnh', 'tt', 'ㅂ'], ['덥다', 'nóng', 'tt', 'ㅂ'],
  ['쉽다', 'dễ', 'tt', 'ㅂ'], ['어렵다', 'khó', 'tt', 'ㅂ'], ['가깝다', 'gần', 'tt', 'ㅂ'], ['맵다', 'cay', 'tt', 'ㅂ'],
  ['귀엽다', 'dễ thương', 'tt', 'ㅂ'], ['무겁다', 'nặng', 'tt', 'ㅂ'], ['가볍다', 'nhẹ', 'tt', 'ㅂ'],
  // ㄷ
  ['듣다', 'nghe', 'dt', 'ㄷ'], ['걷다', 'đi bộ', 'dt', 'ㄷ'], ['묻다', 'hỏi', 'dt', 'ㄷ'],
  // 르
  ['모르다', 'không biết'], ['부르다', 'gọi, hát'], ['고르다', 'chọn'], ['자르다', 'cắt'],
  ['빠르다', 'nhanh', 'tt'], ['다르다', 'khác', 'tt'],
  // ㅅ
  ['낫다', 'khỏi (bệnh)', 'dt', 'ㅅ'], ['짓다', 'xây, đặt (tên)', 'dt', 'ㅅ'], ['잇다', 'nối', 'dt', 'ㅅ'],
  // ㅎ
  ['그렇다', 'như vậy', 'tt', 'ㅎ'], ['어떻다', 'thế nào', 'tt', 'ㅎ'], ['빨갛다', 'đỏ', 'tt', 'ㅎ'],
  ['노랗다', 'vàng', 'tt', 'ㅎ'], ['파랗다', 'xanh', 'tt', 'ㅎ'], ['하얗다', 'trắng', 'tt', 'ㅎ'],
].map(([ko, vi, pos = 'dt', irr = '']) => ({ ko, vi, pos, irr }));

/** Loại cách chia của một từ: '' có quy tắc, '하', 'ㅡ', '르', 'ㄹ', hoặc 'ㅂ' 'ㄷ' 'ㅅ' 'ㅎ' (ghi sẵn trong VERBS). */
export function typeOf(v) {
  if (v.irr) return v.irr;
  const stem = v.ko.slice(0, -1), last = split(stem.at(-1));
  if (stem.endsWith('하')) return '하';
  if (stem.length > 1 && stem.endsWith('르')) return '르';
  if (last.t === 'ㄹ') return 'ㄹ';
  if (!last.t && last.v === 'ㅡ') return 'ㅡ';
  return '';
}

export const TYPE_NAMES = {
  '': 'có quy tắc', 하: '하다 → 해', ㅡ: 'ㅡ rơi', ㄹ: 'gốc patchim ㄹ',
  ㅂ: 'bất quy tắc ㅂ', ㄷ: 'bất quy tắc ㄷ', 르: 'bất quy tắc 르', ㅅ: 'bất quy tắc ㅅ', ㅎ: 'bất quy tắc ㅎ',
};

export const FORMS = {
  'hien-tai': 'hiện tại, đuôi 아요/어요',
  'qua-khu': 'quá khứ, đuôi 았어요/었어요',
  'trang-trong': 'trang trọng, đuôi 습니다/ㅂ니다',
  'kinh-ngu': 'kính ngữ, đuôi (으)세요',
};

// Nguyên âm "sáng" quyết định 아 hay 어.
const bright = v => v === 'ㅏ' || v === 'ㅗ';
// Gộp nguyên âm gốc (không patchim) với 아/어.
const MERGE = { 'ㅏ아': 'ㅏ', 'ㅓ어': 'ㅓ', 'ㅕ어': 'ㅕ', 'ㅐ어': 'ㅐ', 'ㅔ어': 'ㅔ', 'ㅗ아': 'ㅘ', 'ㅜ어': 'ㅝ', 'ㅣ어': 'ㅕ', 'ㅚ어': 'ㅙ' };
const addSyl = (s, a) => s + (a === 'ㅏ' ? '아' : '어');

/**
 * Dạng 아/어 (chưa có 요) của từ `v`: 먹다 → 먹어, 가다 → 가, 듣다 → 들어.
 * `flip`: cố tình chọn sai 아/어 (để tạo lựa chọn sai), không gộp nguyên âm.
 * `type`: ép loại cách chia (vd. '' để chia như có quy tắc, tạo lỗi hay gặp).
 */
export function infinitive(v, { flip = false, type = typeOf(v) } = {}) {
  const stem = v.ko.slice(0, -1), last = split(stem.at(-1));
  const pick = b => ((flip ? !b : b) ? 'ㅏ' : 'ㅓ');
  switch (type) {
    case '하': return flip ? `${stem}아` : stem.slice(0, -1) + '해';
    case 'ㅂ': {
      const s = editLast(stem, p => ({ ...p, t: '' }));
      const wa = /^[돕곱]$/.test(stem.at(-1));
      return s + ((flip ? !wa : wa) ? '와' : '워');
    }
    case 'ㄷ': return addSyl(editLast(stem, p => ({ ...p, t: 'ㄹ' })), pick(bright(last.v)));
    case 'ㅅ': return addSyl(editLast(stem, p => ({ ...p, t: '' })), pick(bright(last.v)));
    case 'ㅎ': {
      if (flip) return addSyl(editLast(stem, p => ({ ...p, t: '' })), pick(bright(last.v)));
      return editLast(stem, p => ({ ...p, v: p.v === 'ㅑ' ? 'ㅒ' : 'ㅐ', t: '' }));
    }
    case '르': {
      const prev = split(stem.at(-2));
      const a = pick(bright(prev.v));
      return editLast(stem.slice(0, -1), p => ({ ...p, t: 'ㄹ' })) + (a === 'ㅏ' ? '라' : '러');
    }
    case 'ㅡ': {
      const prev = stem.length > 1 ? split(stem.at(-2)) : null;
      return editLast(stem, p => ({ ...p, v: pick(prev ? bright(prev.v) : false) }));
    }
    default: {
      const a = pick(bright(last.v));
      if (last.t || flip || !MERGE[last.v + (a === 'ㅏ' ? '아' : '어')]) return addSyl(stem, a);
      return editLast(stem, p => ({ ...p, v: MERGE[p.v + (a === 'ㅏ' ? '아' : '어')] }));
    }
  }
}

// Kính ngữ đặc biệt: dùng từ kính ngữ riêng thay vì thêm (으)세요.
const HONORIFIC = { 먹다: '드세요', 마시다: '드세요', 자다: '주무세요' };

/**
 * Chia từ `v` ({ ko, irr? }) theo `form` (khoá của FORMS). `type` ép loại cách chia (tạo lỗi hay gặp).
 * Không có dạng hợp lệ (vd. kính ngữ của tính từ) thì trả ''.
 */
export function conjugate(v, form, type = typeOf(v)) {
  const stem = v.ko.slice(0, -1), last = split(stem.at(-1));
  if (form === 'hien-tai') return infinitive(v, { type }) + '요';
  if (form === 'qua-khu') return editLast(infinitive(v, { type }), p => ({ ...p, t: 'ㅆ' })) + '어요';
  if (form === 'trang-trong') {
    if (!last.t) return editLast(stem, p => ({ ...p, t: 'ㅂ' })) + '니다';
    if (last.t === 'ㄹ' && type === 'ㄹ') return editLast(stem, p => ({ ...p, t: 'ㅂ' })) + '니다';
    return stem + '습니다';
  }
  if (form === 'kinh-ngu') {
    if (v.pos === 'tt') return '';
    if (HONORIFIC[v.ko] && type === typeOf(v)) return HONORIFIC[v.ko];
    if (!last.t) return stem + '세요';
    if (type === 'ㄹ') return editLast(stem, p => ({ ...p, t: '' })) + '세요';
    if (type === 'ㅂ') return editLast(stem, p => ({ ...p, t: '' })) + '우세요';
    if (type === 'ㄷ') return editLast(stem, p => ({ ...p, t: 'ㄹ' })) + '으세요';
    if (type === 'ㅅ') return editLast(stem, p => ({ ...p, t: '' })) + '으세요';
    return stem + '으세요';
  }
  return '';
}

/** Các dạng cũng được chấp nhận (không gộp nguyên âm: 보아요, 되어요, 하였어요…), không dùng làm lựa chọn sai. */
export function variants(v, form) {
  const out = new Set([conjugate(v, form)]);
  const stem = v.ko.slice(0, -1), last = split(stem.at(-1)), type = typeOf(v);
  // 먹으세요, 자세요 vẫn đúng ngữ pháp, chỉ kém lịch sự hơn từ kính ngữ riêng.
  if (form === 'kinh-ngu' && HONORIFIC[v.ko]) out.add(stem + (last.t ? '으세요' : '세요'));
  if (form !== 'hien-tai' && form !== 'qua-khu') return out;
  let open = '';
  if (type === '하') open = `${stem}여`;
  else if (type === '' && !last.t && !'ㅏㅓ'.includes(last.v)) open = addSyl(stem, bright(last.v) ? 'ㅏ' : 'ㅓ'); // 가아요, 서어요 thì sai
  if (open) out.add(form === 'hien-tai' ? `${open}요` : editLast(open, p => ({ ...p, t: 'ㅆ' })) + '어요');
  return out;
}

/** Lỗi chia hay gặp của từ `v` ở dạng `form` (đã bỏ dạng đúng và dạng được chấp nhận). */
export function mistakes(v, form) {
  const stem = v.ko.slice(0, -1), last = split(stem.at(-1)), type = typeOf(v);
  const c = [];
  if (form === 'hien-tai' || form === 'qua-khu') {
    const tail = s => (form === 'hien-tai' ? `${s}요` : editLast(s, p => ({ ...p, t: 'ㅆ' })) + '어요');
    if (type !== '') c.push(tail(infinitive(v, { type: '' })));
    c.push(tail(infinitive(v, { flip: true })));
    if (type === '하') c.push(form === 'hien-tai' ? `${stem}요` : `${stem}었어요`);
    if (type !== '' && type !== '하') c.push(tail(infinitive(v, { flip: true, type: '' })));
    if (form === 'qua-khu') c.push(conjugate(v, form).replace(/어요$/, '요'));
    else {
      c.push(`${stem}요`);
      if (!last.t && type === '') c.push(addSyl(stem, bright(last.v) ? 'ㅏ' : 'ㅓ') + '요');
      if (!last.t && last.v === 'ㅣ') c.push(`${stem}여요`); // (보여요, 꺼여요… là từ khác nên chỉ dùng cho gốc ㅣ)
      if (last.t) c.push(`${stem}으요`);
    }
  } else if (form === 'trang-trong') {
    c.push(last.t ? `${stem}읍니다` : `${stem}습니다`);
    if (last.t === 'ㄹ') c.push(`${stem}습니다`);
    c.push(`${stem}니다`);
  } else if (form === 'kinh-ngu') {
    if (v.pos === 'tt') return [];
    c.push(last.t ? `${stem}세요` : `${stem}으세요`);
    if (type !== '' && type !== '하' && type !== '르' && type !== 'ㅡ') c.push(conjugate(v, form, ''));
    if (type === 'ㄹ') c.push(`${stem}세요`);
    if (HONORIFIC[v.ko]) c.push(stem + (last.t ? '세요' : '으세요'));
  }
  const ok = variants(v, form);
  return [...new Set(c)].filter(x => x && !ok.has(x));
}

/** Ghi chú loại cách chia khi nó quyết định dạng `form` (vd. 'bất quy tắc ㅂ'), không thì ''. */
export function noteFor(v, form) {
  const type = typeOf(v);
  if (form === 'kinh-ngu' && HONORIFIC[v.ko]) return 'dùng từ kính ngữ riêng';
  const used = {
    'hien-tai': ['하', 'ㅡ', '르', 'ㅂ', 'ㄷ', 'ㅅ', 'ㅎ'], 'qua-khu': ['하', 'ㅡ', '르', 'ㅂ', 'ㄷ', 'ㅅ', 'ㅎ'],
    'trang-trong': ['ㄹ'], 'kinh-ngu': ['ㄹ', 'ㅂ', 'ㄷ', 'ㅅ'],
  }[form] || [];
  return used.includes(type) ? TYPE_NAMES[type] : '';
}

/**
 * Phạm vi chia động từ theo cấp và tiến độ: { forms, types }.
 * Sơ cấp 1: hiện tại sau ngày 29, quá khứ sau ngày 51, bất quy tắc ㅂ sau ngày 33. Từ Sơ cấp 2: đủ cả.
 * `isDone(mã buổi)` cho biết buổi đã học xong chưa.
 */
export function verbScope(level, isDone = () => false) {
  const n = Number(String(level).replace('cap-', '')) || 0;
  if (n >= 2) return { forms: Object.keys(FORMS), types: Object.keys(TYPE_NAMES) };
  if (n < 1) return { forms: [], types: [] };
  const forms = [];
  if (isDone('cap-1:29')) forms.push('hien-tai');
  if (isDone('cap-1:51')) forms.push('qua-khu');
  const types = ['', '하', 'ㅡ', 'ㄹ'];
  if (isDone('cap-1:33')) types.push('ㅂ');
  return { forms, types };
}
