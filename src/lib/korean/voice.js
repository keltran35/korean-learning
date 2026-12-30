// Chọn giọng đọc và chia câu cho giọng đọc của máy (logic thuần, không đụng Web Speech).

const KO = /^ko([-_]|$)/i;
/** Giọng hiệu ứng của Apple cũng ghi là tiếng Hàn và đứng trước Yuna trong danh sách, nhưng nghe méo hoặc như người máy. */
const NOVELTY = /^(Eddy|Flo|Grandma|Grandpa|Reed|Rocko|Sandy|Shelley)\b/i;

/** Giọng tiếng Hàn nghe rõ nhất trong `voices` ([{ name, lang, localService }]), null nếu không có. Mất mạng thì ưu tiên giọng nằm sẵn trong máy. */
export function pickVoice(voices, online = true) {
  const score = v => (!online && v.localService === false ? -100 : 0)
    + (NOVELTY.test(v.name) ? -50 : 0)
    + (/natural|premium|enhanced|neural|향상|고급|프리미엄/i.test(v.name) ? 20 : 0)
    + (/google|yuna|유나/i.test(v.name) ? 10 : 0);
  return voices.filter(v => KO.test(v.lang)).reduce((best, v) => (!best || score(v) > score(best) ? v : best), null);
}

/** Chia lời dài thành từng đoạn không quá `max` chữ, ngắt ở cuối câu, rồi dấu phẩy, rồi khoảng trắng (giọng qua mạng của Chrome tự tắt khi đọc quá khoảng 15 giây). */
export function chunks(text, max = 70) {
  const out = [];
  let rest = text.trim();
  while (rest.length > max) {
    const head = rest.slice(0, max + 1);
    const at = [/[.?!…](?=\s)/g, /,(?=\s)/g, /\S(?=\s)/g].map(re => [...head.matchAll(re)].at(-1)?.index).find(i => i !== undefined) ?? max - 1;
    out.push(rest.slice(0, at + 1).trim());
    rest = rest.slice(at + 1).trim();
  }
  if (rest) out.push(rest);
  return out;
}
