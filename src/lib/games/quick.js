// Game "Ôn nhanh": mọi câu trắc nghiệm chọn 1 trong 4 gom về một chỗ, chọn chủ đề hoặc trộn các chủ đề đã mở.
// Hàm thuần, không đụng DOM; `rng` truyền vào để test được.
import { shuffle, choiceQuestions, priceQuestions, clockQuestions, verbQuestions, particleGame } from './games.js';
import { fmtWon } from '../korean/numbers.js';
import { night, orderVi } from './restaurant.js';

/** Chủ đề, theo thứ tự mở khoá thường gặp. 'tron' = trộn mọi chủ đề đã mở. */
export const TOPICS = [
  { id: 'tron', icon: '🎲', name: 'Trộn', desc: 'Mỗi câu một chủ đề, trong các chủ đề bạn đã mở.' },
  { id: 'tu', icon: '🎧', name: 'Nghe từ', desc: 'Nghe từ hoặc câu đã học, chọn nghĩa.' },
  { id: 'gia', icon: '🛒', name: 'Giá tiền', desc: 'Nghe và đọc giá bằng số Hán-Hàn.' },
  { id: 'dong-tu', icon: '🔤', name: 'Chia động từ', desc: '아요/어요, quá khứ, 습니다, (으)세요 và bất quy tắc.' },
  { id: 'tro-tu', icon: '🔗', name: 'Trợ từ', desc: '은/는, 이/가, 을/를, 에, 에서… đúng dạng theo patchim.' },
  { id: 'goi-mon', icon: '🏮', name: 'Gọi món', desc: 'Nghe khách gọi món, cộng hoá đơn rồi báo giá.' },
  { id: 'gio', icon: '⏰', name: 'Giờ, tuổi, đếm', desc: 'Số thuần Hàn: 세 시 삼십 분, 스무 살, 커피 두 잔.' },
];
export const topicById = id => TOPICS.find(t => t.id === id);

/** Game cũ đã gộp vào Ôn nhanh và chủ đề tương ứng: đường dẫn #game-nghe… cũ mở thẳng chủ đề đó. */
export const OLD_GAMES = { nghe: 'tu', 'di-cho': 'gia', 'chia-dong-tu': 'dong-tu' };

/**
 * Lý do chủ đề `id` còn khoá ('' nếu chơi được). `pool`: kho từ đã học; `scope`: { forms, types, roles, native, clock }
 * (gameScope của state). 'tron' mở khi có ít nhất 2 chủ đề.
 */
export function topicLock(id, pool, scope = null) {
  if (id === 'tu' && !choiceQuestions(pool, 4).length) return 'Cần học thêm vài buổi để có đủ từ.';
  if (id === 'dong-tu' && !verbQuestions(scope, 1).length) return 'Mở sau buổi chia 아요/어요 (Sơ cấp 1, ngày 29).';
  if (id === 'tro-tu' && (!scope?.roles?.includes('obj') || particleGame(scope.roles, 5).length < 5)) return 'Mở sau buổi trợ từ 을/를 (Sơ cấp 1, ngày 32).';
  if (id === 'goi-mon' && !scope?.native) return 'Mở sau buổi số thuần Hàn (Sơ cấp 1, ngày 45).';
  if (id === 'gio' && !scope?.clock) return 'Mở sau buổi đọc giờ (Sơ cấp 1, ngày 46).';
  if (id === 'tron' && openTopics(pool, scope).length < 2) return 'Mở khi có từ 2 chủ đề trở lên.';
  return '';
}

/** Các chủ đề (trừ 'tron') đang chơi được. */
export const openTopics = (pool, scope = null) => TOPICS.filter(t => t.id !== 'tron' && !topicLock(t.id, pool, scope)).map(t => t.id);

/**
 * Câu hỏi "Gọi món": mỗi khách 2 câu liền nhau. Câu 1 nghe khách gọi (`say`), chọn món và số lượng;
 * câu 2 xem hoá đơn (`bill`), chọn cách đọc tổng tiền. Quán lớn dần theo hạng `rank` (xem shopOf).
 */
function orderUnits(n, rank, rng) {
  return night(rank, Math.ceil(n / 2), rng).map(c => [
    { kind: 'goi-mon', ko: c.say, vi: orderVi(c.items), options: c.order.options, answer: c.order.answer, listen: true,
      miss: c.items.map(it => ({ ko: it.dish.ko, vi: it.dish.vi })) },
    { kind: 'tinh-tien', ko: c.pay.options[c.pay.answer], vi: fmtWon(c.total), options: c.pay.options, answer: c.pay.answer, koOptions: true,
      bill: c.items.map(it => ({ icon: it.dish.icon, ko: it.dish.ko, vi: it.dish.vi, qty: it.qty, price: fmtWon(it.dish.price) })) },
  ]);
}

/** Các "đơn vị" câu hỏi của một chủ đề: mảng các nhóm câu phải đi liền nhau (thường 1 câu, Gọi món 2 câu). */
function units(id, n, pool, scope, rank, rng) {
  const one = (qs, kind) => qs.map(q => [{ kind, ...q }]);
  if (id === 'tu') return one(choiceQuestions(pool, n, rng), 'tu');
  if (id === 'gia') return priceQuestions(n, rng).map(q => [{ ...q, kind: q.mode === 'nghe' ? 'gia-nghe' : 'gia-doc' }]);
  if (id === 'dong-tu') return one(verbQuestions(scope, n, rng), 'dong-tu');
  if (id === 'tro-tu') return one(particleGame(scope?.roles, n, rng), 'tro-tu');
  if (id === 'gio') return clockQuestions(n, rng).map(q => [{ ...q, kind: q.mode }]);
  if (id === 'goi-mon') return orderUnits(n, rank, rng);
  return [];
}

/**
 * Một lượt Ôn nhanh khoảng `n` câu của chủ đề `id`. Mỗi câu có `kind` để màn chơi chọn lời hỏi
 * ('tu', 'gia-nghe', 'gia-doc', 'dong-tu', 'tro-tu', 'gio-doc', 'gio-nghe', 'tuoi', 'dem', 'goi-mon', 'tinh-tien').
 * 'tron': xoay vòng các chủ đề đã mở theo thứ tự ngẫu nhiên; câu Gọi món luôn đi theo cặp nên có thể ra n + 1 câu.
 */
export function quickQuestions(id, { pool = [], scope = null, rank = 0, n = 10, rng = Math.random } = {}) {
  if (id !== 'tron') return units(id, n, pool, scope, rank, rng).flat().slice(0, id === 'goi-mon' ? n + (n % 2) : n);
  const lists = shuffle(openTopics(pool, scope), rng).map(t => units(t, n, pool, scope, rank, rng)).filter(l => l.length);
  const out = [];
  for (let k = 0; out.length < n && lists.some(l => l.length); k++) {
    const l = lists[k % lists.length];
    if (l.length) out.push(...l.shift());
  }
  return out;
}
