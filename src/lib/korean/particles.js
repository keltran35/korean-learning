// Chủ đề "Trợ từ" của Ôn nhanh (src/lib/games/quick.js): điền trợ từ vào câu mẫu, chọn đúng dạng theo patchim. Hàm thuần, không đụng DOM.
import { split } from './conjugate.js';

/**
 * Vai trò của trợ từ: dạng [sau patchim, sau nguyên âm] (một dạng thì giống nhau), tên và quy tắc để giải thích,
 * buổi dạy ở Sơ cấp 1 (`day`, null = dạy từ Sơ cấp 2).
 */
export const ROLES = {
  topic: { forms: ['은', '는'], name: 'chủ đề', rule: '은 sau patchim, 는 sau nguyên âm', day: 17 },
  subj: { forms: ['이', '가'], name: 'chủ ngữ', rule: '이 sau patchim, 가 sau nguyên âm', day: 19 },
  loc: { forms: ['에', '에'], name: 'nơi có/ở (있어요)', rule: 'N에 있어요: ở đâu', day: 24 },
  poss: { forms: ['의', '의'], name: 'sở hữu', rule: 'A의 B: B của A', day: 25 },
  obj: { forms: ['을', '를'], name: 'tân ngữ', rule: '을 sau patchim, 를 sau nguyên âm', day: 32 },
  with: { forms: ['이랑', '랑'], name: 'cùng với', rule: '이랑 sau patchim, 랑 sau nguyên âm (hoặc 하고)', day: 39 },
  dest: { forms: ['에', '에'], name: 'nơi đến, thời gian', rule: '에: đi đến đâu, vào lúc nào', day: 48 },
  place: { forms: ['에서', '에서'], name: 'nơi diễn ra hành động', rule: '에서: làm việc gì ở đâu', day: 50 },
  means: { forms: ['으로', '로'], name: 'phương tiện, cách thức', rule: '으로 sau patchim, 로 sau nguyên âm hoặc patchim ㄹ', day: null },
};

/** Dạng đúng của trợ từ vai trò `role` gắn sau danh từ `noun`. */
export function particle(role, noun) {
  const last = split(noun.at(-1)), [a, b] = ROLES[role].forms;
  if (role === 'means') return last?.t && last.t !== 'ㄹ' ? a : b;
  return last?.t ? a : b;
}

const N = (s, cats) => s.split(',').map(x => { const [ko, vi] = x.split(':'); return { ko, vi, cats }; });
/** Kho danh từ theo nhóm (một từ có thể thuộc nhiều nhóm). */
export const NOUNS = [
  ...N('친구:bạn,동생:em,언니:chị,선생님:thầy cô,엄마:mẹ,아빠:bố,형:anh,남동생:em trai', ['nguoi']),
  ...N('빵:bánh mì,밥:cơm,사과:táo,김치:kimchi,라면:mì gói,김밥:cơm cuộn,떡볶이:bánh gạo cay,비빔밥:cơm trộn,냉면:mì lạnh', ['an']),
  ...N('커피:cà phê,물:nước,우유:sữa,주스:nước ép,차:trà,콜라:coca', ['uong']),
  ...N('책:sách,가방:cặp,우산:ô,시계:đồng hồ,연필:bút chì,컴퓨터:máy tính,휴대폰:điện thoại,지갑:ví,모자:mũ,옷:quần áo', ['do']),
  ...N('학교:trường,집:nhà,도서관:thư viện,카페:quán cà phê,교실:lớp học', ['noi', 'hoc']),
  ...N('회사:công ty,병원:bệnh viện,은행:ngân hàng,식당:nhà hàng', ['noi', 'lam']),
  ...N('공원:công viên,시장:chợ,방:phòng', ['noi']),
  ...N('버스:xe buýt,지하철:tàu điện ngầm,택시:taxi,자전거:xe đạp,비행기:máy bay,기차:tàu hoả,차:ô tô', ['xe']),
  ...N('연필:bút chì,볼펜:bút bi,한국어:tiếng Hàn,영어:tiếng Anh,손:tay', ['viet']),
  ...N('주말:cuối tuần,아침:buổi sáng,오후:buổi chiều,저녁:buổi tối,월요일:thứ Hai,금요일:thứ Sáu,일요일:Chủ nhật,밤:ban đêm', ['gio']),
];

/**
 * Câu mẫu: `ko` có chỗ trống `_` ngay sau danh từ `{N}`, `vi` là nghĩa, `cat` nhóm danh từ, `role` trợ từ đúng.
 * `bad`: các vai trò chắc chắn sai ở chỗ trống này (chỉ lấy lựa chọn sai từ đây). Không đưa vào trợ từ vẫn đúng ngữ pháp:
 * 은/는 nhấn mạnh, 학교를/로/에서 가요, 버스가 가요, 연필을 써요…
 */
export const TEMPLATES = [
  { role: 'topic', cat: 'nguoi', ko: '{N}_ 한국 사람이에요.', vi: '{V} là người Hàn Quốc.', bad: ['obj', 'loc', 'place', 'means'] },
  { role: 'subj', cat: 'do', ko: '{N}_ 있어요.', vi: 'Có {V}.', bad: ['obj', 'place', 'means'] },
  { role: 'subj', cat: 'an', ko: '{N}_ 맛있어요.', vi: '{V} ngon.', bad: ['obj', 'loc', 'place'] },
  { role: 'obj', cat: 'an', ko: '{N}_ 먹어요.', vi: 'Ăn {V}.', bad: ['subj', 'loc', 'place'] },
  { role: 'obj', cat: 'uong', ko: '{N}_ 마셔요.', vi: 'Uống {V}.', bad: ['subj', 'loc', 'place'] },
  { role: 'obj', cat: 'do', ko: '{N}_ 사요.', vi: 'Mua {V}.', bad: ['subj', 'loc', 'means'] },
  { role: 'loc', cat: 'noi', ko: '가방이 {N}_ 있어요.', vi: 'Cái cặp ở {V}.', bad: ['obj', 'subj', 'poss'] },
  { role: 'poss', cat: 'nguoi', ko: '이거는 {N}_ 가방이에요.', vi: 'Đây là cặp của {V}.', bad: ['obj', 'place', 'means'] },
  { role: 'with', cat: 'nguoi', ko: '{N}_ 밥을 먹어요.', vi: 'Ăn cơm với {V}.', bad: ['obj', 'loc', 'place'] },
  { role: 'dest', cat: 'noi', ko: '{N}_ 가요.', vi: 'Đi đến {V}.', bad: ['subj', 'poss'] },
  { role: 'dest', cat: 'gio', ko: '{N}_ 친구를 만나요.', vi: 'Gặp bạn vào {V}.', bad: ['place', 'obj', 'subj'] },
  { role: 'place', cat: 'hoc', ko: '{N}_ 공부해요.', vi: 'Học ở {V}.', bad: ['dest', 'obj', 'means'] },
  { role: 'place', cat: 'lam', ko: '{N}_ 일해요.', vi: 'Làm việc ở {V}.', bad: ['dest', 'obj', 'means'] },
  { role: 'means', cat: 'xe', ko: '{N}_ 가요.', vi: 'Đi bằng {V}.', bad: ['obj', 'poss'] },
  { role: 'means', cat: 'viet', ko: '{N}_ 써요.', vi: 'Viết bằng {V}.', bad: ['place', 'poss'] },
];

/**
 * Các vai trò trợ từ người học đã gặp: Sơ cấp 1 theo buổi đã xong (ROLES[].day), từ Sơ cấp 2 đủ cả.
 * `isDone(mã buổi)` cho biết buổi đã học xong chưa.
 */
export function particleRoles(level, isDone = () => false) {
  const n = Number(String(level).replace('cap-', '')) || 0;
  if (n >= 2) return Object.keys(ROLES);
  if (n < 1) return [];
  return Object.keys(ROLES).filter(r => ROLES[r].day && isDone(`cap-1:${ROLES[r].day}`));
}

/** Đổi chỗ trống thành trợ từ `p` (đã gắn liền danh từ). */
const fill = (ko, noun, p) => ko.replace('{N}_', noun + p);

/**
 * Câu hỏi chọn trợ từ trong các vai trò `roles`: { ko (câu đúng), vi, show (câu có chỗ trống), options, answer,
 * note (quy tắc), miss }. Lựa chọn sai: dạng còn lại của cùng trợ từ (sai patchim) và trợ từ của vai trò khác đã học
 * mà chắc chắn sai ở chỗ đó. Cần ít nhất 3 lựa chọn; mẫu không đủ thì bỏ.
 */
export function particleQuestions(roles, n = 10, rng = Math.random, shuffle) {
  const ok = new Set(roles || []);
  const pairs = TEMPLATES.filter(t => ok.has(t.role))
    .flatMap(t => NOUNS.filter(x => x.cats.includes(t.cat)).map(noun => ({ t, noun })));
  const out = [], seen = new Set();
  for (const { t, noun } of shuffle(pairs, rng)) {
    if (out.length >= n) break;
    const key = t.ko + noun.ko;
    if (seen.has(key)) continue;
    const right = particle(t.role, noun.ko), [a, b] = ROLES[t.role].forms;
    const twin = a !== b ? (right === a ? b : a) : null;
    const others = shuffle(t.bad.filter(r => ok.has(r)), rng).map(r => particle(r, noun.ko));
    const wrong = [...new Set([twin, ...others])].filter(x => x && x !== right).slice(0, 3);
    if (wrong.length < 2) continue;
    seen.add(key);
    const options = shuffle([right, ...wrong], rng);
    const vi = t.vi.replace('{V}', noun.vi).replace(/^./, c => c.toUpperCase());
    const r = ROLES[t.role];
    out.push({
      ko: fill(t.ko, noun.ko, right), vi, show: t.ko.replace('{N}_', `${noun.ko} ___`),
      options, answer: options.indexOf(right), koOptions: true,
      note: `${right}: ${r.name} (${r.rule})`,
      miss: { ko: fill(t.ko, noun.ko, right), vi: `${vi} · ${right}: ${r.rule}` },
    });
  }
  return out;
}
