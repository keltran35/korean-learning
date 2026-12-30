// Nhận giọng nói tiếng Hàn bằng Web Speech API (SpeechRecognition). Chrome/Android hỗ trợ tốt;
// Safari iOS hạn chế, Firefox chưa có, nên luôn có đường lui là tự gõ.

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

const nav = typeof navigator !== 'undefined' ? navigator : {};
const isApple = () => /iPhone|iPad|iPod/.test(nav.userAgent) || (/Mac/.test(nav.userAgent) && nav.maxTouchPoints > 1);

/**
 * Trình duyệt có tự nhận giọng nói được không. iPhone, iPad mở app từ màn hình chính thì hàm có sẵn nhưng hỏng
 * (micro sáng mà không trả chữ nào, WebKit bug 225298, 321436), nên coi như không.
 */
export const canListen = () => !!SR && !(isApple() && nav.standalone === true);

/** Bàn phím của máy có nút 🎤 đọc chính tả (iPhone, iPad, Android): đường thay khi trình duyệt không nhận giọng nói. */
export const canDictate = () => isApple() || /Android/.test(nav.userAgent);

const MAX_QUIET = 20000; // không có chữ mới lâu tới mức này thì thôi, khỏi treo nút "Đang nghe"
const AFTER_STOP = 1500; // chờ kết quả cuối sau khi bấm dừng

/** Các cách nghe từ kết quả của máy: ghép các đoạn, bỏ đoạn đã lặp lại trong đoạn sau; chưa có đoạn "xong" thì dùng chữ tạm. */
function heardFrom(results) {
  const parts = [];
  for (const r of results) {
    const alts = [...r].map(a => a.transcript.trim()).filter(Boolean);
    if (!alts.length) continue;
    // Android gửi lại cả phần trước trong đoạn sau.
    if (parts.length && alts[0].startsWith(parts.at(-1)[0])) parts.pop();
    parts.push(alts);
  }
  if (!parts.length) return [];
  const before = parts.slice(0, -1).map(p => p[0]);
  return parts.at(-1).map(a => [...before, a].join(' '));
}

/**
 * Nghe một câu. `onPartial(text)`: chữ tạm thời trong lúc nói. Trả về { done: Promise<string[]> (các cách nghe,
 * tốt nhất trước; rỗng nếu không nghe được gì), stop() }. Lỗi (chưa cho phép micro…) thì Promise bị từ chối
 * với lời nhắn tiếng Việt. Máy không báo kết thúc thì `done` vẫn tự xong.
 */
export function listen(onPartial = () => {}) {
  const rec = new SR();
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  let alts = [], timer = 0, finish;
  const done = new Promise((resolve, reject) => {
    finish = err => { clearTimeout(timer); if (err && !alts.length) reject(new Error(err)); else resolve(alts); };
  });
  const giveUp = ms => { clearTimeout(timer); timer = setTimeout(() => { try { rec.abort(); } catch { /* đã dừng */ } finish(); }, ms); };
  let stopped = false;
  rec.onresult = e => {
    alts = heardFrom(e.results);
    if (!stopped) giveUp(MAX_QUIET);
    onPartial(alts[0] || '');
  };
  rec.onerror = e => finish({
    'not-allowed': 'Chưa cho phép dùng micro. Hãy cho phép trong cài đặt trình duyệt.',
    'service-not-allowed': 'Trình duyệt này chưa cho nhận giọng nói. iPhone: bật Siri và Đọc chính tả trong Cài đặt.',
    'no-speech': '',
    aborted: '',
    'audio-capture': 'Không tìm thấy micro.',
    network: 'Nhận giọng nói cần có mạng.',
  }[e.error] ?? 'Không nghe được, thử lại nhé.');
  rec.onend = () => finish();
  try { rec.start(); giveUp(MAX_QUIET); } catch { finish('Chưa mở được micro, thử lại nhé.'); }
  return { done, stop: () => { stopped = true; try { rec.stop(); } catch { /* đã dừng */ } giveUp(AFTER_STOP); } };
}
