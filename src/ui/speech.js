// Đọc tiếng Hàn bằng giọng có sẵn của thiết bị (Web Speech API).
import { spoken } from '../lib/korean/hangul.js';
import { pickVoice, chunks } from '../lib/korean/voice.js';
import { state } from '../app/state.js';
import { toast } from './dom.js';

const VOICE_HELP =
  'Chưa có giọng tiếng Hàn trên máy. iPhone: Settings › Accessibility › Spoken Content › Voices › Korean › tải Yuna (Enhanced). Android: cài dữ liệu giọng Tiếng Hàn trong phần Chuyển văn bản thành giọng nói.';

let koVoice = null;
function loadVoices() {
  try { koVoice = pickVoice(speechSynthesis.getVoices(), navigator.onLine !== false); } catch { /* không hỗ trợ */ }
}

export function initSpeech() {
  try {
    loadVoices();
    speechSynthesis.addEventListener('voiceschanged', loadVoices);
    addEventListener('online', loadVoices);
    addEventListener('offline', loadVoices);
  } catch { /* trình duyệt không có Web Speech */ }
  document.addEventListener('click', e => {
    const b = e.target.closest('button.ko, button[data-say]');
    if (b) say(b.dataset.say || b.textContent);
  });
}

/** Máy có đọc được chữ thành tiếng không. */
export const canSpeak = () => typeof speechSynthesis !== 'undefined';

let turn = 0, starting = 0, onStop = () => {};
let queue = []; // giữ câu đang đọc: Chrome dọn mất câu không còn ai giữ thì không báo đọc xong

/** Dừng đọc. */
export function hush() {
  turn++;
  clearTimeout(starting);
  starting = 0;
  queue = [];
  try { if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); } catch { /* không hỗ trợ */ }
  const stopped = onStop;
  onStop = () => {};
  stopped();
}

/** Đọc các câu [{ text, rate, pitch }] thay cho câu đang đọc. `onDone` khi đọc xong, bị dừng hoặc máy báo lỗi. */
function speak(list, onDone = () => {}) {
  const busy = starting || speechSynthesis.speaking || speechSynthesis.pending;
  hush();
  if (!koVoice) loadVoices();
  const my = turn;
  onStop = onDone;
  const start = () => {
    starting = 0;
    // Vào nền rồi quay lại, có máy còn đang tạm dừng nên câu mới nằm im.
    if (speechSynthesis.paused) speechSynthesis.resume();
    queue = list.flatMap(({ text, rate, pitch = 1 }) => chunks(text).map(part => {
      const u = new SpeechSynthesisUtterance(part);
      u.lang = 'ko-KR';
      if (koVoice) u.voice = koVoice;
      u.rate = rate;
      u.pitch = pitch;
      u.onerror = e => { if (my === turn && !/interrupted|canceled/.test(e.error)) hush(); };
      return u;
    }));
    if (queue.length) queue.at(-1).onend = () => { if (my === turn) hush(); };
    queue.forEach(u => speechSynthesis.speak(u));
  };
  // Vừa dừng câu trước mà đọc ngay thì Chrome và Safari hay nuốt mất câu mới.
  if (busy) starting = setTimeout(start, 80); else start();
  // Danh sách giọng còn trống là máy chưa nạp xong, chưa phải thiếu giọng.
  if (!koVoice && speechSynthesis.getVoices().length) toast(VOICE_HELP);
}

/** Đọc lần lượt nhiều lời thoại [{ who: '남자' | '여자' | '', ko }]: máy chỉ có một giọng nên đổi cao độ để phân biệt người nói. `onDone` gọi đúng một lần khi đọc xong hoặc bị dừng. */
export function sayLines(lines, onDone = () => {}) {
  let over = false;
  const done = () => { if (!over) { over = true; onDone(); } };
  try {
    speak(lines.map(({ who, ko }) => ({ text: ko, rate: 0.9, pitch: who === '남자' ? 0.6 : who === '여자' ? 1.25 : 1 })), done);
    // Có máy không báo onend: quá thời gian ước lượng (0,4 giây mỗi chữ) thì coi như xong.
    setTimeout(done, 3000 + lines.reduce((n, l) => n + l.ko.length, 0) * 400);
  } catch {
    done();
    toast('Trình duyệt này chưa đọc được tiếng Hàn.');
  }
}

/** Đọc `text`; `slow` mặc định theo nút "Đọc chậm" của buổi học. */
export function say(text, slow = state.slow) {
  try { speak([{ text: spoken(text), rate: slow ? 0.55 : 0.9 }]); } catch { toast('Trình duyệt này chưa đọc được tiếng Hàn.'); }
}
