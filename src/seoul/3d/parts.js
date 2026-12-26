// Mảnh ghép dùng chung của cảnh 3D: màu theo mùa, cây, đèn, xe, nhà, quầy, phòng, sàn.
import { CylinderGeometry, SphereGeometry, IcosahedronGeometry, CircleGeometry, RepeatWrapping, MeshLambertMaterial } from 'three';
import { R, write, canvasTexture, FONT, rnd } from './kit.js';
import { CAR_SCALE } from '../lib/objects.js';

// ---- Bảng màu theo mùa

const SEASONS = {
  spring: { pave: '#e4dac9', grout: '#cdbfa9', road: '#6a7079', leaf: ['#f6bccb', '#f3a9bd', '#fbd3dc'], hedge: '#7fae62', far: '#d9cfc6', grass: '#a5c987', walk: '#e2d3b2' },
  summer: { pave: '#dcd8c6', grout: '#c3beaa', road: '#666d75', leaf: ['#5fa858', '#4b9550', '#7bbb66'], hedge: '#4f9150', far: '#cfd6cf', grass: '#7fb870', walk: '#ddd0ad' },
  autumn: { pave: '#e0d0b8', grout: '#c8b496', road: '#6b6c70', leaf: ['#e69a45', '#d9793a', '#f0b858'], hedge: '#a8964c', far: '#dccbb8', grass: '#bdb271', walk: '#dfcba6' },
  winter: { pave: '#d9dfe6', grout: '#cdd2d6', road: '#727a83', leaf: ['#ffffff', '#eef4f8', '#ffffff'], hedge: '#6d9076', far: '#d5dce3', grass: '#e6edf2', walk: '#c5c8c6' },
};
export const SNOW = '#fbfdff';
export const seasonOf = s => SEASONS[s] || SEASONS.spring;

// Số giả ngẫu nhiên cố định theo vị trí, để mỗi lần mở cảnh giống hệt nhau.

// ---- Đồ vật ngoài phố

/** `fine`: độ mịn tán lá (cây làm nền ở xa dùng 1 cho nhẹ). */
export function tree(k, x, y, season, fine = 2) {
  const { leaf } = seasonOf(season), bark = '#8a6248';
  k.put(new CylinderGeometry(3, 4.6, 46, 8), bark, x, y, 16, { shade: 0.25 });
  if (season === 'winter') {
    for (const [a, len, z] of [[0.75, 30, 40], [-0.7, 28, 38], [0.25, 32, 47], [-0.3, 26, 48], [1.1, 18, 34], [-1.15, 18, 33]]) {
      k.put(new CylinderGeometry(1.3, 2.4, len, 6), bark, x - Math.sin(a) * len * 0.45, y, z, { rot: [0, 0, a] });
      k.put(new SphereGeometry(4.6, 10, 8), SNOW, x - Math.sin(a) * len * 0.92, y + 0.5, z + (Math.cos(a) * len * 0.46) / R, { s: [1.25, 0.72, 1] });
    }
    k.put(new SphereGeometry(12, 16, 8), SNOW, x, y, 0, { s: [1.3, 0.28, 1] });
    return;
  }
  for (const [dx, dy, z, r, c] of [[0, 0, 50, 21, 0], [-15, 3, 39, 15, 1], [15, 2, 41, 16, 1], [3, 9, 37, 14, 2], [-5, -5, 61, 13, 2]]) {
    k.put(new IcosahedronGeometry(r, fine), leaf[c], x + dx, y + dy, z, { shade: 0.16, s: [1, 0.92, 1] });
  }
  if (season !== 'summer') for (let i = 0; i < 12; i++) {
    k.put(new CircleGeometry(1.7, 5), leaf[i % 3], x + (rnd(x + i) - 0.5) * 66, y + (rnd(x * 2 + i) - 0.35) * 40, 0.4 + i * 0.02, { rot: [-Math.PI / 2, 0, i] });
  }
}

/** Ghế dài gỗ, chân sắt. */
export function seatBench(k, [x, y, w, d], snow) {
  const wood = '#c98c58';
  for (let i = 0; i < 3; i++) k.box(x, y + 2 + i * 6.6, w, 5.6, 2.6, wood, { z: 12, r: 0.8, shade: 0 });
  for (let i = 0; i < 2; i++) k.box(x, y + 0.4, w, 2, 5, wood, { z: 18 + i * 6.6, r: 0.8, shade: 0 });
  for (const lx of [8, w / 2 - 2, w - 12]) { k.box(x + lx, y + 1, 4, d - 3, 12, '#4c5763', { r: 1 }); k.box(x + lx, y, 4, 2, 30, '#4c5763', { r: 0.8 }); }
  if (snow) k.box(x + 1, y + 2, w - 2, 9, 2, SNOW, { z: 14.2, r: 1.2, shade: 0 });
}

export function lamp(k, x, y, side = 1) {
  const pole = '#4c5763';
  k.put(new CylinderGeometry(1.5, 2.3, 118, 8), pole, x, y, 41);
  k.put(new CylinderGeometry(4, 5, 8, 10), pole, x, y, 2);
  k.box(x + (side > 0 ? 0 : -20), y - 1, 20, 2, 2, pole, { z: 82, r: 0.6 });
  k.box(x + (side > 0 ? 10 : -23), y - 2.5, 13, 5, 2.4, '#fff3d6', { z: 79.4, r: 1, glow: true });
  k.pool(x + 16 * side, y + 4, 62);
}

export function car(k, x, y, { body, taxi = false, long = 74, right = true }) {
  const S = CAR_SCALE, flip = v => (right ? x + v * S : x + (long - v) * S);
  const part = (a, w, dy, d, h, z, c, o) => k.box(Math.min(flip(a), flip(a + w)), y + dy * S, w * S, d * S, h * S, c, { z: z * S, r: 6, ...o });
  part(0, long, 0, 25, 11, 4, body, { shade: 0.1 });
  part(13, long - 34, 2, 21, 11, 13, '#33414f', { r: 7 });
  part(16, long - 40, 1.6, 21.8, 3, 21.5, body, { r: 3 });
  part(long * 0.42, 2.6, 1.2, 22.6, 10, 13, body, { r: 1 });
  for (const wx of [15, long - 16]) for (const dy of [1, 24.4]) {
    const at = [flip(wx), y + dy * S, 4 * S, { rot: [Math.PI / 2, 0, 0], s: S }];
    k.put(new CylinderGeometry(7.4, 7.4, 4, 16), '#262a30', ...at);
    k.put(new CylinderGeometry(3.4, 3.4, 4.6, 12), '#cfd5db', ...at);
  }
  for (const dy of [3, 17]) {
    part(long - 2, 2.6, dy, 5, 4, 8, '#fff2c4', { r: 1, glow: true });
    part(-0.6, 2.6, dy, 5, 4, 8, '#d8473d', { r: 1 });
  }
  if (taxi) k.panel(flip(long * 0.42) - 13, y + 13 * S, 26, 10, 24 * S, (g, w, h) => { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, w, h, 2); g.fill(); write(g, '택시', w / 2, h / 2 + 0.4, 7.6, '#b3541e'); });
}

/** Mái hiên sọc dốc xuống phía trước. */
export function awning(k, x, y, w, z, colors) {
  const n = Math.round(w / 13), sw = w / n;
  for (let i = 0; i < n; i++) k.box(x + i * sw, y - 2, sw + 0.1, 13, 1.6, colors[i % 2], { z, r: 0.3, shade: 0, rot: [0.62, 0, 0] });
}

/** Toà nhà: thân, bệ, lan can mái, cửa kính ở `door`, dãy cửa sổ, biển hiệu; `roof(k, x, y, w, d, h)` bày đồ trên mái. */
export function building(k, [x, y, w, d], h, o, snow) {
  const front = y + d;
  k.box(x, y, w, d, h, o.wall, { r: 3, shade: 0.1 });
  k.box(x - 2, y, w + 4, d + 2, 7, o.base, { r: 1.5 });
  k.box(x + 3, y + 3, w - 6, d - 6, 1.4, snow ? SNOW : o.roof, { z: h - 0.2, r: 0.5, shade: 0 });
  for (const b of [[x - 2, y - 1, w + 4, 6], [x - 2, front - 4, w + 4, 6.5], [x - 2, y, 6, d], [x + w - 4, y, 6, d]]) {
    k.box(...b, 8, o.trim, { z: h - 2, r: 1.5, shade: 0 });
    if (snow) k.box(b[0] - 0.6, b[1] - 0.4, b[2] + 1.2, b[3] + 0.8, 2.4, SNOW, { z: h + 5.4, r: 1.6, shade: 0 });
  }
  // Biển hiệu.
  k.box(x + 9, front, w - 18, 3, 25, o.signBg, { z: h - 33, r: 2, shade: 0 });
  k.panel(x + 10, front + 3.3, w - 20, 23, h - 32, (g, gw, gh) => { g.fillStyle = o.signBg; g.fillRect(0, 0, gw, gh); write(g, o.sign, gw / 2, gh / 2 + 0.6, 15.5, o.signFg || '#fff'); });
  // Cửa ra vào hai cánh kính, đèn trên cửa, bậc và thảm.
  const dx = o.door;
  k.box(dx - 25, front, 50, 2.4, 58, o.frame, { r: 1.2, shade: 0 });
  for (const s of [-1, 1]) {
    k.box(dx + (s < 0 ? -21 : 1.2), front + 0.6, 19.8, 2.4, 51, '#a9d3e2', { z: 3, r: 0.8, shade: 0.12, glow: true });
    k.box(dx + s * 5 - 1, front + 2.6, 2, 1.4, 14, '#f2d9a0', { z: 20, r: 0.6 });
  }
  k.box(dx - 28, front, 56, 7, 1.6, '#b9bec4', { r: 0.6 });
  k.box(dx - 19, front + 7, 38, 9, 0.5, o.mat, { r: 0.2, shade: 0 });
  if (o.closed) k.panel(dx - 24, front + 3.6, 48, 17, 27, (g, gw, gh) => {
    g.fillStyle = '#c0392b'; g.beginPath(); g.roundRect(0, 0, gw, gh, 4); g.fill();
    g.fillStyle = '#fff6e0'; g.beginPath(); g.roundRect(1.6, 1.6, gw - 3.2, gh - 3.2, 3); g.fill();
    write(g, '준비 중', gw / 2, gh / 2 + 0.4, 10.5, '#c0392b');
  });
  // Cửa sổ có khung, thanh giữa, bệ (mùa đông đọng tuyết); vài ô không bật đèn.
  o.windows.forEach(([wx, wz, ww, wh], i) => {
    k.box(wx - 2, front - 0.6, ww + 4, 2.4, wh + 4, o.frame, { z: wz - 2, r: 0.8, shade: 0 });
    k.box(wx, front + 0.4, ww, 2, wh, o.glass, { z: wz, r: 0.4, shade: 0.16, glow: i % 4 !== 2 });
    if (ww > 16) k.box(wx + ww / 2 - 0.8, front + 1.2, 1.6, 1.8, wh, o.frame, { z: wz, r: 0.2, shade: 0 });
    k.box(wx - 3.5, front + 0.4, ww + 7, 4, 2.2, snow ? SNOW : o.trim, { z: wz - 4, r: 0.8, shade: 0 });
  });
}
export const flowers = (k, x, y, w, z, snow) => {
  k.box(x, y, w, 4.5, 5, '#8d5a3a', { z, r: 1 });
  for (let i = 0; i * 6 < w - 4; i++) k.put(new IcosahedronGeometry(3.4, 1), snow ? '#6f9a72' : ['#e8606b', '#f4b63f', '#f08aa8', '#6fa95c'][i % 4], x + 4 + i * 6, y + 2.6, z + 6);
};
export const acUnit = (k, x, y, z, snow) => {
  k.box(x, y, 24, 13, 13, '#dfe4e8', { z, r: 1.6 });
  k.put(new CylinderGeometry(6.2, 6.2, 1, 18), '#6d7883', x + 9, y + 13.2, z + 6.6, { rot: [Math.PI / 2, 0, 0] });
  k.put(new CylinderGeometry(2, 2, 1.4, 10), '#cfd6dc', x + 9, y + 13.3, z + 6.6, { rot: [Math.PI / 2, 0, 0] });
  if (snow) k.box(x - 0.6, y - 0.4, 25, 14, 2.6, SNOW, { z: z + 12.4, r: 1.6, shade: 0 });
};

// ---- Đồ vật trong nhà

/** Biển nhỏ có chữ gắn mặt trước ở (x, y), cao từ z. */
export const label3 = (k, x, y, w, h, z, text, bg, size = 10, fg = '#fff') => k.panel(x, y, w, h, z, (g, gw, gh) => {
  g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, gw, gh, 3); g.fill();
  write(g, text, gw / 2, gh / 2 + 0.4, size, fg);
}, { res: 5 });
export function counterTop(k, [x, y, w, d], h, front, top) {
  k.box(x, y + 1, w, d - 1, h, front, { r: 1.6 });
  k.box(x - 1.6, y, w + 3.2, d + 2.4, 3, top, { z: h - 0.6, r: 1.2, shade: 0 });
}
/** Máy tính tiền trên quầy. */
export function till(k, x, y, z) {
  k.box(x, y + 4, 24, 14, 5, '#39414b', { z, r: 1.4 });
  k.box(x + 2, y + 5, 20, 3, 13, '#2b3037', { z: z + 4, r: 1.2 });
  k.box(x + 4, y + 8, 16, 0.8, 8, '#9fe2bf', { z: z + 6.6, r: 0.2, shade: 0, glow: true });
}
/** Kệ bậc thang hai tầng (tầng dưới nhô ra trước): `item(k toạ độ x, y, cao z, thứ tự, tầng)` bày hàng. */
export function rack(k, x, y, w, d, h, item) {
  k.box(x, y, w, 4, h, '#cfd9e0', { r: 1 });
  for (const s of [0, w - 3]) k.box(x + s, y, 3, d, h * 0.42, '#b9c6cf', { r: 0.8 });
  for (const [r, z, depth] of [[0, h * 0.6, d * 0.52], [1, h * 0.2, d]]) {
    k.box(x + 1, y + 1, w - 2, depth - 1, r ? h * 0.2 : 2.4, '#eef3f6', { z: r ? 0 : z - 2.4, r: 0.6, shade: 0 });
    k.box(x + 1, y + depth - 0.6, w - 2, 1.2, 3, '#ffcf33', { z: z - 3, r: 0.2, shade: 0 });
    const n = Math.floor((w - 8) / 12.4);
    for (let i = 0; i < n; i++) item(x + (w - n * 12.4) / 2 + 0.8 + i * 12.4, y + depth - 9, z, i, r);
  }
}
/** Phòng cắt mái: sàn, tường sau cao `h` (mặt trước ở y = h), hai tường bên thấp, chân tường. */
export function room(k, map, h, { floor, size, wall, base, side }) {
  k.floor(0, h - 4, map.w, map.h - h + 4, floor, size);
  k.box(0, h - 10, map.w, 10, h, wall, { r: 1, shade: 0.06 });
  k.box(0, h - 0.4, map.w, 1.6, 6, base, { r: 0.4, shade: 0 });
  k.box(-1, h - 11, map.w + 2, 12, 2.4, side, { z: h - 1, r: 0.8, shade: 0 });
  for (const x of [0, map.w - 10]) k.box(x, h - 6, 10, map.h - h + 6, 26, side, { r: 1.6 });
}
export const repeat = (size, draw, res = 3) => {
  const t = canvasTexture(size, size, draw, res);
  t.wrapS = t.wrapT = RepeatWrapping;
  return new MeshLambertMaterial({ map: t });
};
/** Gạch vuông (hai màu gần nhau). */
export const tiles = (a, b, line) => repeat(80, g => {
  for (let i = 0; i < 4; i++) { g.fillStyle = (i + (i >> 1)) % 2 ? a : b; g.fillRect((i % 2) * 40, (i >> 1) * 40, 40, 40); }
  g.strokeStyle = line; g.lineWidth = 0.8; for (const p of [0, 40, 80]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 80); g.moveTo(0, p); g.lineTo(80, p); g.stroke(); }
});
/** Sàn gỗ ván ngang so le. */
export const planks = (c, line) => repeat(120, g => {
  g.fillStyle = c; g.fillRect(0, 0, 120, 120);
  for (let r = 0; r < 8; r++) {
    const o = (r * 47) % 120;
    g.fillStyle = `rgba(${r % 2 ? '255,240,210' : '70,35,10'},${0.05 + rnd(r) * 0.07})`; g.fillRect(0, r * 15, 120, 15);
    g.strokeStyle = line; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, r * 15); g.lineTo(120, r * 15); g.moveTo(o, r * 15); g.lineTo(o, r * 15 + 15); g.stroke();
  }
});
/** Bảng menu treo tường: tên món và giá. */
export const board = (k, x, y, w, h, z, title, rows) => {
  k.box(x - 3, y - 1, w + 6, 2.4, h + 6, '#7a4e2d', { z: z - 3, r: 1, shade: 0 });
  k.panel(x, y + 1.8, w, h, z, (g, gw, gh) => {
    g.fillStyle = '#2f2a26'; g.fillRect(0, 0, gw, gh);
    write(g, title, gw / 2, 8.6, 10, '#ffd98a');
    g.font = `600 8.2px ${FONT}`; g.fillStyle = '#f6ead6'; g.textBaseline = 'middle';
    rows.forEach(([n, p], i) => { g.textAlign = 'left'; g.fillText(n, 6, 23 + i * 12.6); g.textAlign = 'right'; g.fillText(p, gw - 6, 23 + i * 12.6); });
  }, { res: 6 });
};

/** Khay hàng nghiêng trên sạp: `item(x, y, z)` xếp hai hàng. */
export function tray(k, x, y, w, d, z, item) {
  k.box(x, y, w, d, 4, '#8d6438', { z, r: 0.8 });
  const n = Math.max(2, Math.floor((w - 3) / 7.4));
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) item(x + (w - (n - 1) * 7.4) / 2 + i * 7.4, y + 5 + r * 8.4, z + 7.6 - r * 1.8);
}
/** Sạp chợ: quầy gỗ, cột, mái bạt sọc phía trên đầu người bán, biển tên sạp. */
export function stall(k, p, { snow }, name, color, stripes) {
  const [x, y, w, d] = p.box;
  k.box(x, y, w, d, 20, '#b98a55', { r: 1.4 });
  for (let i = 1; i < 4; i++) k.box(x + 1, y + d - 0.4, w - 2, 1, 1, '#8d6438', { z: i * 5, r: 0.2, shade: 0 });
  for (const px of [x + 1, x + w - 5]) k.box(px, y - 14, 4, 4, 98, '#7a5a3a', { r: 0.8 });
  const n = Math.round(w / 15), sw = w / n + 0.02;
  for (let i = 0; i < n; i++) {
    k.box(x + i * sw, y - 22, sw, 18, 2, snow ? SNOW : stripes[i % 2], { z: 96, r: 0.3, shade: 0, rot: [0.5, 0, 0] });
    k.box(x + i * sw, y - 6.4, sw, 1, 6, stripes[i % 2], { z: 85, r: 0.2, shade: 0 });
  }
  const nw = Math.min(130, w - 30), nx = x + (w - nw) / 2;
  k.box(nx - 2, y - 24, nw + 4, 3, 25, '#5f4326', { z: 101, r: 1.2 });
  label3(k, nx, y - 20.4, nw, 21, 103, name, color, 14);
}
/** Áp phích phim (tự vẽ): mèo thám tử dưới trăng. */
export function posterArt(g, w, h) {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#26315e'); sky.addColorStop(1, '#c8597a');
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(w * 0.68, h * 0.3, h * 0.13, 0, 7); g.fill();
  g.fillStyle = '#141a33';
  g.beginPath(); g.arc(w * 0.42, h * 0.52, h * 0.13, 0, 7); g.fill();
  g.beginPath(); g.ellipse(w * 0.42, h * 0.78, w * 0.24, h * 0.18, 0, 0, 7); g.fill();
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w * 0.42 + s * h * 0.12, h * 0.36); g.lineTo(w * 0.42 + s * h * 0.02, h * 0.42); g.lineTo(w * 0.42 + s * h * 0.12, h * 0.5); g.fill(); }
  g.fillStyle = '#ffd34d'; for (const s of [-1, 1]) { g.beginPath(); g.arc(w * 0.42 + s * h * 0.05, h * 0.51, h * 0.02, 0, 7); g.fill(); }
  write(g, '고양이 탐정', w / 2, h * 0.11, w * 0.17, '#fff');
}
