// Điểm game: điểm mỗi lượt, danh hiệu, đóng băng chuỗi, kỷ lục và khoá kh_game.
import { dailyGame, gameById } from './games.js';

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
