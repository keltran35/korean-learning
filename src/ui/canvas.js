// Vẽ lên canvas: giấy ô vuông, nét chữ mẫu, số thứ tự nét, chữ theo font.
// Các hàm nhận ctx đã scale về đơn vị CSS px.
import { S } from '../lib/korean/strokes.js';

export const COLORS = { paper: '#fffdf7', guide: '#f0b8ae', frame: '#d9412e', ghost: '#dfe7e4', reveal: '#f3c9c1', teal: '#0e5a54', ink: '#14201f' };

/** Giấy kẻ ô kiểu vở tập viết tiếng Hàn: n ô vuông cạnh `cell`. */
export function paper(x, w, h, cell, n) {
  x.fillStyle = COLORS.paper; x.fillRect(0, 0, w, h);
  x.strokeStyle = COLORS.guide; x.lineWidth = 1; x.setLineDash([4, 5]);
  for (let i = 0; i < n; i++) {
    x.beginPath();
    x.moveTo(i * cell + cell / 2, 6); x.lineTo(i * cell + cell / 2, h - 6);
    x.moveTo(i * cell + 6, h / 2); x.lineTo(i * cell + cell - 6, h / 2);
    x.stroke();
  }
  x.setLineDash([]); x.strokeStyle = COLORS.frame; x.lineWidth = 1.5;
  for (let i = 0; i < n; i++) x.strokeRect(i * cell + 0.75, 0.75, cell - 1.5, h - 1.5);
}

const box = cell => { const pad = cell * 0.14; return { pad, k: (cell - 2 * pad) / 100 }; };

/** Vẽ các nét của chữ `c`, chỉ đến tổng độ dài `upto` (Infinity = vẽ hết). */
export function jamoPath(x, c, cell, ox, upto) {
  const { pad, k } = box(cell);
  let left = upto;
  for (const st of S[c]) {
    if (left <= 0) break;
    x.beginPath();
    x.moveTo(ox + pad + st[0][0] * k, pad + st[0][1] * k);
    for (let i = 1; i < st.length; i++) {
      const seg = Math.hypot(st[i][0] - st[i - 1][0], st[i][1] - st[i - 1][1]);
      if (left >= seg) { x.lineTo(ox + pad + st[i][0] * k, pad + st[i][1] * k); left -= seg; }
      else {
        const f = left / seg;
        x.lineTo(ox + pad + (st[i - 1][0] + (st[i][0] - st[i - 1][0]) * f) * k, pad + (st[i - 1][1] + (st[i][1] - st[i - 1][1]) * f) * k);
        left = 0; break;
      }
    }
    x.stroke();
  }
}

/** Số thứ tự đặt ở điểm bắt đầu mỗi nét. */
export function jamoNumbers(x, c, cell) {
  const { pad, k } = box(cell), r = Math.max(9, cell * 0.045);
  S[c].forEach((st, i) => {
    const px = pad + st[0][0] * k - r * 1.1, py = pad + st[0][1] * k - r * 1.1;
    x.fillStyle = COLORS.frame; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.font = `700 ${r * 1.2}px "Be Vietnam Pro",sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, px, py + 0.5);
  });
}

/** Vẽ từng âm tiết của `word` vào giữa mỗi ô. mode 'fill' hoặc 'both' (thêm viền dày lw). */
export function textGlyphs(x, word, cell, mode, lw) {
  x.font = `400 ${cell * 0.74}px "Noto Sans KR",sans-serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  [...word].forEach((ch, i) => {
    const cx = i * cell + cell / 2, cy = cell * 0.53;
    if (mode !== 'fill') { x.lineWidth = lw; x.lineJoin = 'round'; x.strokeText(ch, cx, cy); }
    x.fillText(ch, cx, cy);
  });
}
