import { md2html } from '../lib/markdown.js';
import { hangulRun } from '../lib/korean/hangul.js';

export const $ = s => document.querySelector(s);
export const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const dpr = Math.min(3, window.devicePixelRatio || 1);

let toastTimer = 0;
export function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 3800);
}

/** Bọc mọi cụm chữ Hàn trong nút bấm để nghe (`button.ko`). */
export function wrapKorean(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    const s = n.nodeValue;
    if (!/[가-힣ㄱ-ㅣ]/.test(s) || n.parentNode.closest('a')) continue;
    const frag = document.createDocumentFragment();
    let last = 0;
    s.replace(hangulRun(), (m, i) => {
      frag.append(s.slice(last, i));
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'ko'; b.textContent = m;
      frag.append(b);
      last = i + m.length;
      return m;
    });
    frag.append(s.slice(last));
    n.replaceWith(frag);
  }
}

/** Markdown → phần tử DOM có chữ Hàn bấm được. */
export function mdNode(md) {
  const d = document.createElement('div');
  d.className = 'md';
  d.innerHTML = md2html(md);
  listenBlocks(d);
  wrapKorean(d);
  return d;
}

/** Phần app đọc to: bỏ chú thích (trong ngoặc), nhãn đầu đoạn ("Đoạn 1:") và vai (남자:, 여자:). */
export const sayable = text => text.replace(/\([^)]*\)/g, ' ').replace(/^[^가-힣]*/, '').replace(/(남자|여자)\s*:\s*/g, '').trim();

/** Đoạn bắt đầu bằng 🔊 là bài nghe: thay bằng nút "Nghe" (app đọc to), chữ giấu trong "Xem chữ". */
function listenBlocks(root) {
  for (const p of [...root.querySelectorAll('p')]) {
    if (!p.textContent.trimStart().startsWith('🔊')) continue;
    const text = p.textContent.replace(/^\s*🔊\s*/, '');
    const box = document.createElement('div');
    box.className = 'listen';
    const btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'btn'; btn.textContent = '🔊 Nghe';
    btn.dataset.say = sayable(text);
    const det = document.createElement('details');
    const sum = document.createElement('summary');
    sum.textContent = 'Xem chữ';
    const body = document.createElement('p');
    body.textContent = text;
    det.append(sum, body);
    box.append(btn, det);
    p.replaceWith(box);
  }
}
