// Cách người chơi đáp trong hội thoại (chọn, ghép, gõ, nói) và chấm câu đáp.
import { bestReply } from './scenes.js';
import { compare } from '../../lib/games/dictation.js';

/** Cách trả lời, khó dần theo số lần đã chơi tốt cảnh đó (độ thạo 0–3). */
export const MODES = ['chon', 'ghep', 'go', 'noi'];
export const MODE_NAMES = { chon: 'Chọn câu', ghep: 'Ghép câu', go: 'Tự gõ', noi: 'Nói' };
export const MASTERY_MAX = 3;

// ---- Cách trả lời và chấm

/** Cách trả lời theo độ thạo; máy không nghe được thì bậc Nói thành Tự gõ. */
export function modeFor(mastery = 0, canListen = false) {
  const m = MODES[Math.max(0, Math.min(MASTERY_MAX, mastery))];
  return m === 'noi' && !canListen ? 'go' : m;
}

/** Tách câu thành mảnh để ghép (theo khoảng trắng, dấu câu dính vào mảnh trước). */
export const tiles = ko => ko.trim().split(/\s+/).filter(Boolean);

/**
 * Mảnh để ghép câu: các mảnh của câu '+', thêm tối đa `extra` mảnh nhiễu lấy từ câu đáp khác (không trùng mảnh đúng).
 * Trả về { answer: [mảnh theo thứ tự đúng], pool: [mảnh đã xáo] }.
 */
export function tileSet(step, rng = Math.random, extra = 2) {
  const best = bestReply(step), answer = tiles(best.ko);
  const strip = t => t.replace(/[?!.,]/g, '');
  const used = new Set(answer.map(strip));
  const decoys = [...new Set(step.replies.filter(r => r !== best).flatMap(r => tiles(r.ko)))].filter(t => !used.has(strip(t)));
  const pick = [];
  while (decoys.length && pick.length < extra) pick.push(decoys.splice(Math.floor(rng() * decoys.length), 1)[0]);
  const pool = [...answer, ...pick];
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  return { answer, pool };
}

/**
 * Chấm câu tự gõ hoặc nói so với câu '+' và các cách nói được chấp nhận. Bỏ khoảng trắng, dấu câu khi so.
 * `loose`: nói (giọng nhận dạng hay sai chính tả nhỏ) thì dễ hơn gõ.
 * Trả về { verdict: 'dung' | 'gan' | 'sai', target (câu gần nhất), score (0–1) }.
 * 'gan' = hiểu được (sai ≤ 20% âm tiết khi gõ, ≤ 30% khi nói), vẫn tính là đáp được nhưng hiện câu chuẩn để sửa.
 */
export function judge(step, input, loose = false) {
  const best = bestReply(step);
  const targets = [best.ko, ...(step.accept || [])];
  let top = { target: best.ko, score: 0, exact: false };
  for (const t of targets) {
    const r = compare(t, input);
    if (r.exact) return { verdict: 'dung', target: t, score: 1 };
    if (r.score > top.score) top = { target: t, score: r.score };
  }
  // Câu ngắn lệch 1 âm tiết cũng đổi nghĩa (주세요 → 주요), nên chỉ coi là gần đúng khi câu đủ dài.
  const okRatio = loose ? 0.7 : 0.8;
  return { ...top, verdict: top.score >= okRatio && top.target.replace(/\s/g, '').length >= 4 ? 'gan' : 'sai' };
}

/** Một câu đáp '~' hoặc '-' có trùng với câu người chơi gõ không (để hiện đúng ghi chú, vd. nói trống không). */
export function matchReply(step, input) {
  return step.replies.find(r => r.kind !== '+' && compare(r.ko, input).exact) || null;
}
