// Đọc tiếng Hàn bằng giọng có sẵn của thiết bị (Web Speech API).
import { spoken } from '../lib/korean/hangul.js';
import { state } from '../app/state.js';
import { toast } from './dom.js';

const VOICE_HELP =
  'Chưa có giọng tiếng Hàn trên máy. iPhone: Settings › Accessibility › Spoken Content › Voices › Korean › tải Yuna (Enhanced). Android: cài dữ liệu giọng Tiếng Hàn trong phần Chuyển văn bản thành giọng nói.';

let koVoice = null;
function loadVoices() {
  try { koVoice = speechSynthesis.getVoices().find(v => /^ko/i.test(v.lang)) || null; } catch { /* không hỗ trợ */ }
}

export function initSpeech() {
  try {
    loadVoices();
    speechSynthesis.addEventListener('voiceschanged', loadVoices);
  } catch { /* trình duyệt không có Web Speech */ }
  document.addEventListener('click', e => {
    const b = e.target.closest('button.ko, button[data-say]');
    if (b) say(b.dataset.say || b.textContent);
  });
}

/** Máy có đọc được chữ thành tiếng không. */
export const canSpeak = () => typeof speechSynthesis !== 'undefined';

/** Dừng đọc. */
export function hush() { try { speechSynthesis.cancel(); } catch { /* không hỗ trợ */ } }

/** Đọc lần lượt nhiều lời thoại [{ who: '남자' | '여자' | '', ko }]: máy chỉ có một giọng nên đổi cao độ để phân biệt người nói. `onDone` gọi đúng một lần khi đọc xong hoặc bị dừng. */
export function sayLines(lines, onDone = () => {}) {
  let over = false;
  const done = () => { if (!over) { over = true; onDone(); } };
  try {
    hush();
    if (!koVoice) loadVoices();
    for (const line of lines) {
      const { who, ko } = line;
      const u = new SpeechSynthesisUtterance(ko);
      u.lang = 'ko-KR';
      if (koVoice) u.voice = koVoice;
      u.rate = 0.9;
      u.pitch = who === '남자' ? 0.6 : who === '여자' ? 1.25 : 1;
      if (line === lines.at(-1)) u.onend = done;
      u.onerror = done;
      speechSynthesis.speak(u);
    }
    // Có máy không báo onend: quá thời gian ước lượng (0,4 giây mỗi chữ) thì coi như xong.
    setTimeout(done, 3000 + lines.reduce((n, l) => n + l.ko.length, 0) * 400);
    if (!koVoice) toast(VOICE_HELP);
  } catch {
    done();
    toast('Trình duyệt này chưa đọc được tiếng Hàn.');
  }
}

/** Đọc `text`; `slow` mặc định theo nút "Đọc chậm" của buổi học. */
export function say(text, slow = state.slow) {
  try {
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(spoken(text));
    u.lang = 'ko-KR';
    if (koVoice) u.voice = koVoice;
    u.rate = slow ? 0.55 : 0.9;
    speechSynthesis.speak(u);
    if (!koVoice) { loadVoices(); if (!koVoice) toast(VOICE_HELP); }
  } catch {
    toast('Trình duyệt này chưa đọc được tiếng Hàn.');
  }
}
