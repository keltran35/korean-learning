// Nhận giọng nói tiếng Hàn bằng Web Speech API (SpeechRecognition). Chrome/Android hỗ trợ tốt;
// Safari iOS hạn chế, Firefox chưa có, nên luôn có đường lui là tự gõ.

const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/** Máy có nhận giọng nói được không. */
export const canListen = () => !!SR;

/**
 * Nghe một câu. `onPartial(text)`: chữ tạm thời trong lúc nói. Trả về { done: Promise<string[]> (các cách nghe,
 * tốt nhất trước; rỗng nếu không nghe được gì), stop() }. Lỗi (chưa cho phép micro…) thì Promise bị từ chối
 * với lời nhắn tiếng Việt.
 */
export function listen(onPartial = () => {}) {
  const rec = new SR();
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.maxAlternatives = 3;
  let alts = [];
  const done = new Promise((resolve, reject) => {
    rec.onresult = e => {
      const r = e.results[e.results.length - 1];
      if (r.isFinal) alts = [...r].map(a => a.transcript.trim()).filter(Boolean);
      onPartial([...e.results].map(x => x[0].transcript).join(' '));
    };
    rec.onerror = e => {
      const msg = {
        'not-allowed': 'Chưa cho phép dùng micro. Hãy cho phép trong cài đặt trình duyệt, hoặc bấm "Gõ thay".',
        'service-not-allowed': 'Trình duyệt này chưa cho nhận giọng nói. Bấm "Gõ thay".',
        'no-speech': '',
        'audio-capture': 'Không tìm thấy micro.',
        network: 'Nhận giọng nói cần mạng. Bấm "Gõ thay" nếu đang offline.',
      }[e.error];
      if (msg === '') resolve([]);
      else reject(new Error(msg || 'Không nghe được. Thử lại hoặc bấm "Gõ thay".'));
    };
    rec.onend = () => resolve(alts);
  });
  rec.start();
  return { done, stop: () => { try { rec.stop(); } catch { /* đã dừng */ } } };
}
