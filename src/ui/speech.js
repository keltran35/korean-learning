// Đọc tiếng Hàn bằng giọng có sẵn của thiết bị (Web Speech API).
import { spoken } from '../lib/hangul.js';
import { state } from '../state.js';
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

export function say(text) {
  try {
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(spoken(text));
    u.lang = 'ko-KR';
    if (koVoice) u.voice = koVoice;
    u.rate = state.slow ? 0.55 : 0.9;
    speechSynthesis.speak(u);
    if (!koVoice) { loadVoices(); if (!koVoice) toast(VOICE_HELP); }
  } catch {
    toast('Trình duyệt này chưa đọc được tiếng Hàn.');
  }
}
