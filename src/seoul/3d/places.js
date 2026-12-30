// Cảnh 3D của "Một năm ở Seoul": bộ dựng khối (`kit`), từng loại đồ vật (`BUILD`) và từng nơi (`PLACES_3D`).
// Sân khấu, nhân vật, ánh sáng ở src/seoul/3d/stage.js; vị trí đồ vật lấy từ MAP (src/seoul/lib/map.js) và DECOR (src/seoul/lib/objects.js).
import { canvasTexture, R, write, FONT, rnd } from './kit.js';
import { SNOW, seasonOf, repeat, tree, room, tiles, label3, lamp, car, planks, board } from './parts.js';
import {
  RepeatWrapping, MeshLambertMaterial, Color, IcosahedronGeometry, SphereGeometry, Shape, ShapeGeometry, CircleGeometry, CylinderGeometry, Mesh,
  MeshBasicMaterial,
} from 'three';
import { blocked } from '../lib/move.js';
import { DECOR } from '../lib/objects.js';

// ---- Các nơi đã dựng 3D: mặt đất và phần trang trí quanh nơi đó

const paving = c => {
  const t = canvasTexture(80, 80, g => {
    g.fillStyle = c.pave; g.fillRect(0, 0, 80, 80);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) {
      const o = r % 2 ? 20 : 0;
      for (const ox of [o, o - 80]) { g.fillStyle = `rgba(${rnd(r * 3 + i) > 0.5 ? '255,255,255' : '90,70,50'},${0.03 + rnd(r + i * 5) * 0.05})`; g.fillRect(ox + i * 40, r * 20, 40, 20); }
    }
    g.strokeStyle = c.grout; g.lineWidth = 0.9; g.beginPath();
    for (let r = 0; r < 4; r++) { g.moveTo(0, r * 20); g.lineTo(80, r * 20); for (let i = 0; i < 2; i++) { const px = i * 40 + (r % 2 ? 20 : 0); g.moveTo(px, r * 20); g.lineTo(px, r * 20 + 20); } }
    g.stroke();
  }, 3);
  t.wrapS = t.wrapT = RepeatWrapping;
  return new MeshLambertMaterial({ map: t });
};
const asphalt = c => {
  const t = canvasTexture(64, 64, g => {
    g.fillStyle = c.road; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '0,0,0'},.07)`; g.fillRect(rnd(i) * 64, rnd(i + 500) * 64, 1.2, 1.2); }
  }, 2);
  t.wrapS = t.wrapT = RepeatWrapping;
  return new MeshLambertMaterial({ map: t });
};

/** Dãy nhà phía sau phố, lấp phần trên khung hình. */
function skyline(k, c, snow, W, base = 70) {
  for (let i = 0; i < Math.ceil((W + 116) / 76); i++) {
    const bx = -50 + i * 76, h = base + rnd(i) * 95, by = -128 + rnd(i + 9) * 34;
    k.box(bx, by, 68, 74, h, new Color(c.far).multiplyScalar(0.88 + rnd(i + 3) * 0.18), { r: 3, shade: 0.2 });
    k.box(bx - 1.4, by - 1, 71, 76, 5, snow ? SNOW : '#a9b2ba', { z: h - 1, r: 1.6, shade: 0 });
    for (let r = 0; r * 26 < h - 34; r++) for (let j = 0; j < 3; j++) k.box(bx + 9 + j * 19, by + 74, 12, 1.4, 14, '#b4ccd9', { z: h - 24 - r * 26, r: 0.4, shade: 0, glow: rnd(i * 9 + r * 3 + j) > 0.45 });
  }
}
/** Hàng rào cây ở mép dưới; `gap` [từ, tới]: chừa lối đi; `W`: bề ngang bản đồ. */
function hedge(k, c, snow, y, gap = [0, 0], W = 720) {
  for (let i = 0; i < (W + 80) / 20; i++) {
    const r = 13 + rnd(i) * 6, x = -30 + i * 20;
    if (x > gap[0] && x < gap[1]) continue;
    k.put(new IcosahedronGeometry(r, 1), new Color(c.hedge).multiplyScalar(0.9 + rnd(i + 40) * 0.2), x, y + rnd(i + 7) * 8, 7, { shade: 0.25 });
    if (snow && i % 2) k.put(new SphereGeometry(r * 0.72, 10, 6), SNOW, x, y, 16, { s: [1.1, 0.45, 1] });
  }
}

/** Cửa sổ có rèm trên tường sau (y = 84) của phòng ở. */
function bigWindow(k, x, w, z, h, curtain) {
  k.box(x, 83.4, w, 2, h, '#fdfdfb', { z, r: 0.6, shade: 0 });
  k.outside(x + 3, 85.7, w - 6, h - 6, z + 3);
  k.box(x + w / 2 - 1, 85.2, 2, 1.6, h - 4, '#fdfdfb', { z: z + 2, r: 0.2, shade: 0 });
  for (const cx of [x - 5, x + w - 9]) k.box(cx, 85.4, 14, 3, h + 8, curtain, { z: z - 5, r: 1.4 });
  k.box(x - 8, 85, w + 16, 2.4, 2, '#8a7a68', { z: z + h + 3, r: 0.6, shade: 0 });
}

/** Mảng màu phẳng trên mặt đất, viền là các điểm bản đồ `pts`. */
function patch(k, pts, color, z) {
  const s = new Shape();
  pts.forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x, -y * R));
  k.put(new ShapeGeometry(s), color, 0, 0, z, { rot: [-Math.PI / 2, 0, 0] });
}
/** Vũng nước đọng ngày mưa, chỉ ở chỗ trống trên mặt đất. */
export function puddles(k, map, loc) {
  // Công viên, bờ sông: cỏ thấm nước, chỉ lối đi đọng vũng.
  const path = { 'cong-vien': [300, 34], 'song-han': [240, 14] }[loc], [top, deep] = path || [20, map.h - 40];
  for (let i = 0; i < (path ? 9 : 15); i++) {
    const x = 20 + rnd(i + 200) * (map.w - 40), y = top + rnd(i + 300) * deep, r = 9 + rnd(i + 400) * 13;
    if ([[0, 0], [-r, 0], [r, 0]].some(([dx, dy]) => blocked(map, x + dx, y + dy))) continue;
    for (const [dx, dy, s, c, z] of [[0, 0, 1, '#a3b2bb', 0.7], [r * 0.6, 3, 0.62, '#a3b2bb', 0.72], [-1, -0.6, 0.8, '#c3d3de', 0.8], [r * 0.6, 2.6, 0.44, '#c3d3de', 0.82]]) {
      k.put(new CircleGeometry(1, 24), c, x + dx, y + dy, z, { rot: [-Math.PI / 2, 0, 0], s: [r * s, r * s * 0.5 * R, 1] });
    }
  }
}

export const PLACES_3D = {
  'cong-vien'(k, map, o) {
    const c = seasonOf(o.season), { snow } = o, W = map.w;
    const lawn = repeat(80, g => {
      g.fillStyle = c.grass; g.fillRect(0, 0, 80, 80);
      for (let i = 0; i < 150; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.13)' : snow ? 'rgba(90,120,150,.08)' : 'rgba(30,70,20,.12)'; g.fillRect(rnd(i + 900) * 79, rnd(i + 1300) * 76, 0.9, 3.4); }
    });
    k.floor(-260, -420, W + 520, 1260, lawn, 80);
    // Lối đi: đường ngang uốn nhẹ, nhánh ra ga, lên đình và tới hồ.
    const wave = x => 316 + Math.sin(x / 88) * 11, edge = new Color(c.walk).multiplyScalar(0.86);
    const band = (half, dir) => Array.from({ length: 53 }, (_, i) => { const x = -240 + i * 20; return [x, wave(x) + half * dir]; });
    const lane = (x0, y0, x1, y1, half) => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [x0 + (x1 - x0) * t + Math.sin(t * Math.PI) * 9, y0 + (y1 - y0) * t, half]; });
    for (const [grow, color, z] of [[3, edge, 0.3], [0, c.walk, 0.5]]) {
      patch(k, [...band(28 + grow, -1), ...band(28 + grow, 1).reverse()], color, z);
      for (const l of [lane(280, 330, 280, 820, 34), lane(176, 82, 190, 306, 15), lane(405, 205, 392, 306, 15)]) patch(k, [...l.map(([x, y, h]) => [x - h - grow, y]), ...l.map(([x, y, h]) => [x + h + grow, y]).reverse()], color, z);
    }
    // Cánh hoa, lá rụng hay hoa dại trên cỏ.
    const bits = { spring: ['#f6bccb', '#ffffff', '#f7d774'], summer: ['#ffffff', '#f7d774'], autumn: ['#e69a45', '#d9793a', '#c8562f'] }[o.season] || [];
    if (bits.length) for (let i = 0; i < 90; i++) k.put(new CircleGeometry(1.7, 5), bits[i % bits.length], -60 + rnd(i + 31) * (W + 120), -10 + rnd(i + 77) * 440, 0.6, { rot: [-Math.PI / 2, 0, i] });
    // Phía xa: nhà cao tầng, đồi có tháp, hàng cây.
    skyline(k, c, snow, W, 26);
    const hill = new Color(snow ? '#dfe8ec' : c.hedge).multiplyScalar(0.92);
    k.put(new SphereGeometry(1, 32, 16), hill, 450, -36, 0, { s: [190, 66, 60], shade: 0.15 });
    k.put(new SphereGeometry(1, 28, 14), new Color(hill).multiplyScalar(0.93), 40, -40, 0, { s: [170, 48, 50], shade: 0.15 });
    k.put(new CylinderGeometry(2, 3.4, 60, 10), '#e9edf0', 462, -36, 64); k.put(new CylinderGeometry(7, 5.4, 11, 16), '#cfd6dc', 462, -36, 78);
    k.put(new CylinderGeometry(5, 5, 3, 16), '#ffe2a8', 462, -36, 83, { glow: true }); k.put(new CylinderGeometry(0.5, 1.2, 30, 6), '#d8574a', 462, -36, 95);
    for (let i = 0; i < 13; i++) { const x = -230 + i * 84 + rnd(i + 5) * 24; tree(k, x, -10 - rnd(i + 12) * 14, o.season, 1); }
    // Mép dưới: hàng rào chừa cổng ra ga, hai trụ đá, thảm tên ga.
    hedge(k, c, snow, 440, [214, 346]);
    for (const x of [224, 324]) { k.box(x, 414, 12, 10, 26, '#b4b9bd', { r: 1.6 }); k.box(x - 1.6, 412.4, 15.2, 13, 3, snow ? SNOW : '#8f9ba6', { z: 25.4, r: 1, shade: 0 }); }
    k.decal(236, 384, 88, 25, (g, w, h) => { g.fillStyle = '#2e7d4f'; g.beginPath(); g.roundRect(0, 0, w, h, 5); g.fill(); write(g, '🚇 강남역', w / 2, h / 2 + 0.6, 12.5, '#fff'); }, 1);
    for (const [x, y] of [[40, 500], [150, 540], [420, 505], [530, 548], [-70, 380], [636, 372], [-90, 160], [650, 150]]) tree(k, x, y, o.season, 1);
  },
  cho(k, map, o) {
    const c = seasonOf(o.season), { snow } = o, W = map.w;
    k.floor(-200, -420, W + 400, 1260, paving(c), 80);
    // Lối đi giữa lát gạch sáng, dãy cửa hàng cũ phía sau các sạp.
    k.box(-60, 232, W + 120, 3, 0.5, '#c9b48e', { r: 0, shade: 0 }); k.box(-60, 356, W + 120, 3, 0.5, '#c9b48e', { r: 0, shade: 0 });
    skyline(k, c, snow, W, 34);
    for (let i = 0; i < 6; i++) {
      const x = -30 + i * 118;
      k.box(x, 60, 114, 58, 96 + (i % 3) * 14, ['#e7d3b4', '#d6c3b0', '#ead9c4'][i % 3], { r: 2, shade: 0.12 });
      k.box(x - 1, 59, 116, 60, 5, snow ? SNOW : '#a4785a', { z: 95 + (i % 3) * 14, r: 1.4, shade: 0 });
      k.box(x + 12, 118, 90, 1.6, 48, '#8c959e', { r: 0.4, shade: 0 });
      for (let j = 0; j < 7; j++) k.box(x + 12, 119, 90, 1, 1, '#747d86', { z: 5 + j * 6.4, r: 0, shade: 0 });
      k.box(x + 14, 118, 24, 1.6, 20, '#ffe2a8', { z: 58, r: 0.6, shade: 0, glow: true }); k.box(x + 74, 118, 24, 1.6, 20, '#ffe2a8', { z: 58, r: 0.6, shade: 0, glow: i % 2 === 0 });
    }
    // Dây cờ và đèn lồng giữa hai sạp; đèn của sạp sáng khi trời tối.
    for (const [a, b] of [[388, 424]]) for (let i = 0; i < 3; i++) k.put(new SphereGeometry(4.4, 12, 9), ['#e2553f', '#f3b13c', '#e2553f'][i], a + 6 + i * ((b - a - 12) / 2), 134, 88 - (i === 1 ? 4 : 0), { s: [1, 1.2, 1], glow: true });
    for (const x of [125, 306, 517]) k.pool(x, 214, 74);
    hedge(k, c, snow, 462, [262, 378]);
    k.decal(276, 402, 88, 25, (g, w, h) => { g.fillStyle = '#2e7d4f'; g.beginPath(); g.roundRect(0, 0, w, h, 5); g.fill(); write(g, '🚇 강남역', w / 2, h / 2 + 0.6, 12.5, '#fff'); }, 1);
    for (const [x, y] of [[60, 520], [200, 556], [450, 524], [580, 560], [-70, 330], [712, 320]]) tree(k, x, y, o.season, 1);
  },
  'song-han'(k, map, o) {
    const c = seasonOf(o.season), { snow, wet } = o, W = map.w;
    const lawn = repeat(80, g => {
      g.fillStyle = c.grass; g.fillRect(0, 0, 80, 80);
      for (let i = 0; i < 150; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.13)' : 'rgba(30,70,20,.1)'; g.fillRect(rnd(i + 700) * 79, rnd(i + 1500) * 76, 0.9, 3.4); }
    });
    k.floor(-260, 114, W + 520, 760, lawn, 80);
    // Đường dạo ven sông, lối ngang và lối ra ga.
    for (const [x, y, w, d] of [[-260, 124, W + 520, 26], [-260, 236, W + 520, 24], [296, 258, 48, 500]]) {
      k.box(x, y, w, d, 0.4, new Color(c.walk).multiplyScalar(0.88), { r: 0, shade: 0 }); k.box(x + 2, y + 2, w - 4, d - 4, 0.6, c.walk, { r: 0, shade: 0 });
    }
    // Mặt sông, kè đá, gợn nước.
    k.box(-260, 34, W + 520, 80, 1, snow ? '#8fb3c7' : wet ? '#5b879d' : '#4f97bb', { z: -4, r: 0, shade: 0 });
    k.box(-260, 110, W + 520, 6, 4, '#aab1b6', { z: -3, r: 0.8, shade: 0 });
    for (let i = 0; i < 46; i++) k.box(-120 + rnd(i + 11) * (W + 240), 74 + rnd(i + 51) * 32, 12 + rnd(i + 5) * 22, 1.1, 0.3, snow ? '#cfe2ec' : '#8cc3dc', { z: -2.8, r: 0, shade: 0 });
    // Bờ bên kia: hàng cây, dãy nhà sáng đèn.
    k.box(-260, -420, W + 520, 456, 1, new Color(c.far).multiplyScalar(0.8), { z: -1, r: 0, shade: 0 });
    // Dãy nhà cao phía sau nhạt dần vào trời, lấp phần trên khung hình.
    for (let i = 0; i < 12; i++) {
      const x = -150 + i * 82, h = 62 + rnd(i + 21) * 56, back = new Color(c.far).lerp(new Color('#dfe8f0'), 0.35).multiplyScalar(0.9 + rnd(i + 33) * 0.14);
      k.box(x, -70, 78, 50, h, back, { r: 2, shade: 0.1 });
      for (let r = 0; r * 13 < h - 40; r++) for (let j = 0; j < 5; j++) k.box(x + 8 + j * 13, -20, 7, 0.8, 6, '#c6d6e0', { z: h - 12 - r * 13, r: 0, shade: 0, glow: rnd(i * 5 + r * 11 + j) > 0.55 });
    }
    for (let i = 0; i < 21; i++) {
      const x = -140 + i * 45, h = 18 + rnd(i + 2) * 34;
      k.box(x, 0, 38, 24, h, new Color(c.far).multiplyScalar(0.84 + rnd(i + 3) * 0.2), { r: 1.4, shade: 0.15 });
      for (let r = 0; r * 9 < h - 10; r++) for (let j = 0; j < 4; j++) k.box(x + 4 + j * 8.4, 24, 5, 0.8, 4.4, '#b9cfdb', { z: h - 8 - r * 9, r: 0, shade: 0, glow: rnd(i * 7 + r * 5 + j) > 0.35 });
    }
    for (let i = 0; i < 44; i++) k.put(new IcosahedronGeometry(5 + rnd(i) * 2, 0), snow ? '#e3ecf0' : new Color(c.hedge).multiplyScalar(0.85 + rnd(i + 8) * 0.2), -130 + i * 20.6, 30, 3);
    // Cầu qua sông: trụ, mặt cầu, vòm màu cam, dãy đèn; ban đêm đèn màu soi xuống mặt nước.
    for (let i = -1; i < 7; i++) {
      const x = 46 + i * 112;
      k.box(x - 7, 54, 14, 16, 18, '#aab4bd', { z: -3, r: 1.4 });
      for (let j = 0; j < 8; j++) {
        const f = a => [x + a * 14, 20 + Math.sin(a / 8 * Math.PI) * 17], [x1, z1] = f(j), [x2, z2] = f(j + 1), dx = x2 - x1, dz = (z2 - z1) * R;
        k.put(new CylinderGeometry(1.6, 1.6, Math.hypot(dx, dz) + 0.8, 6), '#e2704a', (x1 + x2) / 2, 70, (z1 + z2) / 2, { rot: [0, 0, Math.atan2(-dx, dz)] });
        if (j) k.box(x1 - 0.4, 69.6, 0.8, 0.8, z1 - 20, '#f0b49c', { z: 20, r: 0, shade: 0 });
      }
      k.pool(x + 56, 88, 52, ['#ff7a6b', '#ffb347', '#ffe066', '#7be08a', '#6bb8ff', '#b58cff'][(i + 6) % 6]);
    }
    k.box(-260, 52, W + 520, 20, 5, snow ? '#eef3f6' : '#d9dee2', { z: 15, r: 0.8 });
    for (let i = 0; i < 36; i++) k.box(-140 + i * 26, 71.6, 4, 1, 2.4, '#ffe2a8', { z: 16.4, r: 0.4, shade: 0, glow: true });
    for (const [x, col] of [[110, '#e2483d'], [262, '#f5f6f7'], [430, '#f0a43c'], [560, '#4f7cac']]) { k.box(x, 57, 18, 8, 5, col, { z: 20, r: 1.4 }); k.box(x + 4, 58, 10, 6, 3, '#39414b', { z: 25, r: 1 }); }
    k.pool(115, 226, 80);
    hedge(k, c, snow, 462, [262, 378]);
    k.decal(276, 402, 88, 25, (g, w, h) => { g.fillStyle = '#2e7d4f'; g.beginPath(); g.roundRect(0, 0, w, h, 5); g.fill(); write(g, '🚇 강남역', w / 2, h / 2 + 0.6, 12.5, '#fff'); }, 1);
    for (const [x, y] of [[60, 520], [200, 556], [450, 524], [580, 560], [-70, 330], [712, 320]]) tree(k, x, y, o.season, 1);
  },
  'rap-phim'(k, map) {
    const W = map.w;
    room(k, map, 90, { floor: tiles('#5b4a6e', '#524263', '#463856'), size: 80, wall: '#3d3152', base: '#ffcf33', side: '#2f2640' });
    // Thảm đỏ từ cửa tới các phòng chiếu.
    k.box(182, 96, 56, 346, 0.5, '#a5342f', { r: 0.2, shade: 0 }); k.box(176, 100, 216, 40, 0.6, '#a5342f', { r: 0.2, shade: 0 });
    // Bảng giờ chiếu điện tử.
    k.box(16, 89.6, 132, 2.4, 50, '#15111f', { z: 37, r: 1.2, shade: 0 });
    k.panel(18, 92.2, 128, 46, 39, (g, w, h) => {
      g.fillStyle = '#15111f'; g.fillRect(0, 0, w, h); write(g, '상영 시간표', w / 2, 8, 9, '#ffcf33');
      ['고양이 탐정', '우주 식당', '마지막 편지'].forEach((t, i) => { g.textAlign = 'left'; g.font = `600 7.6px ${FONT}`; g.fillStyle = '#f3ecff'; g.textBaseline = 'middle'; g.fillText(t, 8, 19 + i * 10); g.fillStyle = '#9fe2bf'; g.fillRect(74, 16 + i * 10, 18, 6); g.fillRect(97, 16 + i * 10, 18, 6); });
    }, { res: 6 });
    // Ba cửa phòng chiếu, số phòng phát sáng.
    for (const n of [1, 2, 3]) {
      const x = 110 + n * 72;
      k.box(x, 89.6, 52, 2.4, 62, '#1f1830', { r: 1, shade: 0 });
      for (const s of [3, 27]) { k.box(x + s, 91.4, 22, 2, 55, '#8f3b36', { r: 1 }); k.box(x + (s === 3 ? 21 : 29), 93, 2, 1.6, 12, '#f2d9a0', { z: 22, r: 0.4 }); }
      label3(k, x + 6, 92.4, 40, 17, 65, `${n}관`, '#ffcf33', 13, '#2f2640');
    }
    // Sau quầy bắp nước: tủ và máy nước ngọt.
    k.box(290, 198, 118, 18, 22, '#5a4a70', { r: 1.6 });
    k.box(376, 200, 28, 14, 24, '#c0392b', { z: 22, r: 2 }); k.box(380, 214, 20, 1, 8, '#f6efe3', { z: 32, r: 0.4, shade: 0 });
    for (let i = 0; i < 5; i++) k.put(new CylinderGeometry(3.4, 2.6, 8, 12), i % 2 ? '#fbf6ec' : '#e2483d', 298 + i * 9, 207, 26);
    k.decal(184, 408, 52, 22, (g, w, h) => { g.fillStyle = '#ffcf33'; g.beginPath(); g.roundRect(0, 0, w, h, 4); g.fill(); write(g, '영화관', w / 2, h / 2 + 0.4, 11, '#3a2457'); }, 1.4);
    k.box(W - 90, 396, 80, 26, 0.5, '#6a567f', { r: 0.2, shade: 0 });
  },
  pho(k, map, o) {
    const c = seasonOf(o.season), { snow } = o, W = map.w, stone = paving(c);
    // Vỉa hè hai bên, lòng đường thấp hơn, chừa lỗ cầu thang ga [530..670, 480..549].
    k.floor(-60, -420, W + 120, 720, stone, 80);
    k.floor(-60, 420, W + 120, 60, stone, 80);
    k.floor(-60, 480, 590, 69, stone, 80);
    k.floor(670, 480, W - 610, 69, stone, 80);
    k.floor(-60, 549, W + 120, 420, stone, 80);
    k.floor(-60, 298, W + 120, 124, asphalt(c), 64, -2.5);
    for (const y of [296, 420]) k.box(-60, y, W + 120, 4, 3.4, '#b4bac0', { z: -2.9, r: 0.8, shade: 0 });
    for (let x = -40; x < W + 60; x += 40) if (x < 292 || x > 400) k.box(x, 358, 22, 3, 0.5, '#f6f3e6', { z: -2.5, r: 0, shade: 0 });
    for (let i = 0; i < 10; i++) k.box(324, 303 + i * 11.8, 72, 6.6, 0.5, '#fbfaf4', { z: -2.5, r: 0, shade: 0 });
    for (const x of [306, 410]) k.box(x, 302, 3.4, 114, 0.5, '#fbfaf4', { z: -2.5, r: 0, shade: 0 });
    for (const y of [288, 424]) for (let i = 0; i < 8; i++) k.box(325 + i * 9, y, 8, 7, 0.6, '#f0b93a', { r: 0.3, shade: 0 });
    skyline(k, c, snow, W);
    // Ngõ giữa các toà nhà: thùng rác, hàng rào, bụi cây.
    const decor = kind => DECOR.pho.filter(t => t.kind === kind);
    for (const { x } of decor('bin')) {
      k.box(x, 150, 22, 4, 30, '#c79a6c', { r: 1 });
      k.box(x + 3, 172, 13, 11, 17, x < 300 ? '#3f8f63' : '#e0a33b', { r: 2 });
      k.box(x + 2, 171, 15, 13, 3, snow ? SNOW : '#38424c', { z: 16, r: 1.4, shade: 0 });
    }
    for (const x of [4, W - 14]) k.put(new IcosahedronGeometry(9, 1), c.hedge, x + 5, 180, 7, { shade: 0.2 });
    // Đèn đường, đèn qua đường, xe đỗ sát lề (đều nằm ngoài chỗ đi được).
    for (const t of decor('lamp')) lamp(k, t.x, t.y, t.side);
    k.put(new CylinderGeometry(1.8, 2.2, 104, 8), '#4c5763', 414, 304, 36);
    k.box(408, 303, 12, 7, 23, '#2d343c', { z: 60, r: 2, shade: 0 });
    k.put(new SphereGeometry(3.6, 12, 10), '#5a2c2c', 414, 310, 77, { s: [1, 1, 0.5] });
    const go = new Mesh(new CircleGeometry(3.6, 16), new MeshBasicMaterial({ color: '#46e08a' }));
    go.position.set(414, 66 * R, 313 * R);
    k.group.add(go);
    for (const t of [...decor('taxi'), ...decor('car')]) car(k, t.x, t.y, t);
    hedge(k, c, snow, 612, [0, 0], W);
    if (snow) for (let i = 0; i < 26; i++) {
      const x = -20 + i * 30;
      if (x > 296 && x < 420) continue;
      k.put(new SphereGeometry(10 + rnd(i) * 7, 12, 8), SNOW, x, i % 2 ? 299 : 421, -1, { s: [1.7, 0.3, 0.55] });
    }
  },
  'pho-cty'(k, map, o) {
    const c = seasonOf(o.season), { snow } = o, W = map.w, stone = paving(c);
    // Vỉa hè trước các toà nhà, chừa lỗ cầu thang ga [530..670, 256..305].
    k.floor(-60, -420, W + 120, 676, stone, 80);
    k.floor(-60, 256, 590, 49, stone, 80);
    k.floor(670, 256, W - 610, 49, stone, 80);
    k.floor(-60, 305, W + 120, 25, stone, 80);
    k.floor(-60, 328, W + 120, 94, asphalt(c), 64, -2.5);
    k.floor(-60, 420, W + 120, 500, stone, 80);
    for (const y of [326, 420]) k.box(-60, y, W + 120, 4, 3.4, '#b4bac0', { z: -2.9, r: 0.8, shade: 0 });
    for (let x = -40; x < W + 60; x += 40) k.box(x, 374, 22, 3, 0.5, '#f6f3e6', { z: -2.5, r: 0, shade: 0 });
    skyline(k, c, snow, W, 110);
    for (const { x, y, side } of DECOR['pho-cty'].filter(t => t.kind === 'lamp')) lamp(k, x, y, side);
    for (const t of DECOR['pho-cty'].filter(v => v.kind === 'car' || v.kind === 'taxi')) car(k, t.x, t.y, t);
    // Bên kia đường: hàng cây và bụi cây.
    for (let i = 0; i < 9; i++) tree(k, 30 + i * 112, 476 + (i % 2) * 14, o.season);
    hedge(k, c, snow, 520, [0, 0], W);
  },
  'ngan-hang'(k, map) {
    room(k, map, 84, { floor: tiles('#e6e3da', '#dcd8cd', '#cbc6b9'), size: 80, wall: '#f7f5ef', base: '#7d8a95', side: '#a3ada6' });
    k.box(10, 83.6, 176, 1.2, 4, '#2e7d4f', { z: 58, r: 0.3, shade: 0 }); k.box(254, 83.6, 176, 1.2, 4, '#d8473d', { z: 58, r: 0.3, shade: 0 });
    label3(k, 112, 85, 70, 18, 38, '예금 · 통장', '#2e7d4f', 10); label3(k, 260, 85, 70, 18, 38, '우편 · 소포', '#d8473d', 10);
    // Đồng hồ treo giữa hai quầy.
    k.put(new CylinderGeometry(11, 11, 2.4, 28), '#59656f', 220, 85, 56, { rot: [Math.PI / 2, 0, 0] }); k.put(new CylinderGeometry(9.4, 9.4, 2.8, 28), '#ffffff', 220, 85.2, 56, { rot: [Math.PI / 2, 0, 0] });
    k.box(219.4, 87, 1.4, 0.8, 7, '#2b3037', { z: 56, r: 0.2, shade: 0 }); k.box(220, 87, 6, 0.8, 1.4, '#2b3037', { z: 55, r: 0.2, shade: 0 });
    k.panel(352, 85.2, 68, 34, 24, (g, w, h) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); write(g, '국제 우편', w / 2, 7, 7.6, '#d8473d');
      g.fillStyle = '#3d6fb6'; g.fillRect(6, 14, w - 12, 7); g.fillRect(6, 24, w - 12, 7); write(g, '항공편', w / 2, 17.8, 6, '#fff'); write(g, '배편', w / 2, 27.8, 6, '#fff');
    }, { res: 6 });
    k.box(24, 86, 60, 14, 20, '#c3ccd5', { r: 1.4 }); k.box(274, 86, 30, 16, 14, '#d3a56b', { r: 0.8 }); k.box(280, 87, 20, 12, 9, '#e2c090', { z: 14, r: 0.8 });
    k.decal(188, 380, 64, 24, (g, w, h) => { g.fillStyle = '#7d8a95'; g.beginPath(); g.roundRect(0, 0, w, h, 4); g.fill(); write(g, '은행 · 우체국', w / 2, h / 2 + 0.4, 9, '#fff'); }, 1);
  },
  'nha-dat'(k, map) {
    room(k, map, 84, { floor: planks('#c9a57c', 'rgba(90,60,35,.32)'), size: 120, wall: '#f4efe4', base: '#c9566b', side: '#9c8a78' });
    // Bảng tin dán giá phòng và bản đồ khu phố.
    k.panel(18, 85.2, 104, 56, 16, (g, w, h) => {
      g.fillStyle = '#8b5e3c'; g.fillRect(0, 0, w, h); g.fillStyle = '#d9b88a'; g.fillRect(2.5, 2.5, w - 5, h - 5);
      ['월세 40', '월세 60', '전세', '원룸', '투룸', '월세 55'].forEach((t, i) => { const px = 6 + (i % 3) * 32, py = 6 + Math.floor(i / 3) * 24; g.fillStyle = ['#fffdf6', '#fff3b8', '#e6f3ff'][i % 3]; g.fillRect(px, py, 28, 20); write(g, t, px + 14, py + 8, 6.4, '#8d2f43'); g.fillStyle = '#b9c0c8'; g.fillRect(px + 4, py + 14, 20, 1.6); });
    }, { res: 6 });
    k.panel(250, 85.2, 84, 48, 18, (g, w, h) => {
      g.fillStyle = '#eef3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#cfe3c4'; g.fillRect(4, 4, 22, 16); g.fillStyle = '#fff'; g.fillRect(0, 24, w, 5); g.fillRect(34, 0, 5, h);
      g.fillStyle = '#9fc7e6'; g.fillRect(44, 34, 38, 10); g.fillStyle = '#c9566b'; g.beginPath(); g.arc(56, 14, 3.4, 0, 7); g.fill(); write(g, '우리 동네', 62, 7, 5.6, '#3f4a63');
    }, { res: 6 });
    label3(k, 162, 85, 80, 20, 60, '부동산', '#c9566b', 12.5);
    k.box(150, 86, 120, 12, 18, '#a98e72', { r: 1.4 });
  },
  'phong-gan'(k, map) {
    room(k, map, 84, { floor: planks('#e0c39a', 'rgba(130,90,50,.28)'), size: 120, wall: '#f8f6f1', base: '#d8cbb6', side: '#b8c4cc' });
    bigWindow(k, 238, 96, 22, 46, '#8fb7d6');
    k.box(184, 210, 128, 108, 0.8, '#b9cfd8', { r: 0.4, shade: 0 }); k.box(190, 216, 116, 96, 1, '#d5e3e8', { r: 0.4, shade: 0 });
  },
  'phong-re'(k, map) {
    room(k, map, 84, { floor: planks('#b98a5c', 'rgba(80,45,20,.4)'), size: 120, wall: '#efe4cc', base: '#8a6b4a', side: '#a58c6c' });
    bigWindow(k, 34, 62, 24, 40, '#c9a36b');
    k.box(214, 210, 128, 108, 0.8, '#a5533f', { r: 0.4, shade: 0 }); k.box(220, 216, 116, 96, 1, '#c97a5d', { r: 0.4, shade: 0 });
  },
  'benh-vien'(k, map) {
    room(k, map, 84, { floor: tiles('#e2edef', '#d6e4e7', '#c3d5d9'), size: 80, wall: '#f6fbfc', base: '#2a8f9b', side: '#93b4ba' });
    label3(k, 98, 85, 50, 18, 38, '접수', '#2a8f9b', 11); label3(k, 172, 85, 54, 18, 44, '진료실', '#24476b', 11);
    // Bảng đo thị lực.
    k.panel(296, 85.2, 34, 44, 16, (g, w, h) => {
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b9c3ce'; g.strokeRect(0.5, 0.5, w - 1, h - 1);
      [['ㄱ', 13], ['3 ㅂ', 9], ['ㅅ 5 ㅎ', 6.6], ['ㅁ 2 ㄷ 7', 4.8]].forEach(([t, s], i) => write(g, t, w / 2, [10, 21, 30, 38][i], s, '#2b3037'));
    }, { res: 6 });
    // Kệ thuốc sau quầy nhà thuốc.
    k.box(390, 84, 114, 9, 58, '#dfeedd', { r: 1, shade: 0 });
    for (let r = 0; r < 3; r++) {
      k.box(390, 90, 114, 6, 1.6, '#8fb48a', { z: 13 + r * 15, r: 0.3, shade: 0 });
      for (let i = 0; i < 10; i++) k.box(393 + i * 11, 91, 7.6, 4, 7 + rnd(i + r * 10) * 4, ['#ffffff', '#f39a3d', '#4c8fd0', '#e8606b', '#f7cf4d'][(i + r * 2) % 5], { z: 14.6 + r * 15, r: 0.6, shade: 0 });
    }
    k.box(24, 86, 56, 14, 20, '#c3dade', { r: 1.4 });
    // Vạch chỉ đường trên sàn: xanh ngọc tới quầy đăng ký, xanh lá tới nhà thuốc.
    k.box(256, 200, 3, 180, 0.5, '#2a8f9b', { r: 0.1, shade: 0 }); k.box(80, 200, 179, 3, 0.5, '#2a8f9b', { r: 0.1, shade: 0 });
    k.box(263, 200, 3, 180, 0.5, '#4c9a56', { r: 0.1, shade: 0 }); k.box(263, 200, 184, 3, 0.5, '#4c9a56', { r: 0.1, shade: 0 });
    k.decal(228, 380, 64, 24, (g, w, h) => { g.fillStyle = '#2a8f9b'; g.beginPath(); g.roundRect(0, 0, w, h, 4); g.fill(); write(g, '병원 · 약국', w / 2, h / 2 + 0.4, 9.4, '#fff'); }, 1);
  },
  'tien-loi'(k, map) {
    room(k, map, 92, { floor: tiles('#dbe4e9', '#cfdae1', '#bccad3'), size: 80, wall: '#f6f9fb', base: '#2a8fbd', side: '#8fb4c6' });
    k.box(10, 91.6, 340, 1.2, 3, '#ffcf33', { z: 84, r: 0.3, shade: 0 });
    label3(k, 246, 93, 100, 20, 66, '편의점 24시', '#2a8fbd', 12);
    // Khu sau quầy: lò vi sóng, máy cà phê.
    k.box(206, 200, 144, 18, 20, '#dfe6eb', { r: 1.6 });
    k.box(218, 202, 30, 14, 15, '#3a4048', { z: 20, r: 1.6 }); k.box(220, 216, 19, 0.8, 9, '#ffe2a8', { z: 23, r: 0.3, shade: 0, glow: true });
    k.box(318, 202, 22, 14, 22, '#b8443c', { z: 20, r: 2 }); k.box(322, 216, 14, 1, 7, '#2b3037', { z: 22, r: 0.4 });
// Thảm chào khách ngay trước cửa.
    k.box(56, 366, 68, 32, 0.8, '#1f6f99', { r: 0.4, shade: 0 });
    k.decal(58, 368, 64, 28, (g, w, h) => {
      g.strokeStyle = '#cfe9f5'; g.lineWidth = 1; g.strokeRect(1.5, 1.5, w - 3, h - 3);
      write(g, '어서오세요', w / 2, h / 2 + 0.4, 10.5, '#fff');
    }, 1.2);
  },
  'ca-phe'(k, map) {
    room(k, map, 72, { floor: planks('#c5935f', 'rgba(90,50,20,.35)'), size: 120, wall: '#f5e6cd', base: '#7a4e2d', side: '#9a6a45' });
    board(k, 40, 72.4, 116, 56, 8, 'MENU 메뉴', [['아이스 아메리카노', '4,500'], ['카페라테', '5,000'], ['녹차라테', '5,500']]);
    // Tường sau quầy: kệ ly, máy pha cà phê (chừa chỗ cho 🔔 phía trên quầy lấy đồ).
    k.box(172, 72, 112, 9, 2.4, '#8a5a36', { z: 48, r: 0.6 });
    for (let i = 0; i < 9; i++) k.put(new CylinderGeometry(3.4, 2.7, 7, 12), ['#fbf6ec', '#2f7d5b', '#f0a35e'][i % 3], 180 + i * 12, 77, 53);
    k.box(240, 74, 34, 15, 30, '#c4ccd3', { r: 2 }); k.box(243, 89, 28, 1.4, 10, '#2b3037', { z: 14, r: 0.6 });
    k.put(new CylinderGeometry(52, 52, 0.8, 40), '#2f7d5b', 200, 308, 0.4, { s: [1.25, 1, 1] });
    k.put(new CylinderGeometry(46, 46, 0.8, 40), '#e9dcc0', 200, 308, 0.7, { s: [1.25, 1, 1] });
  },
  'quan-an'(k, map) {
    room(k, map, 72, { floor: planks('#d6a871', 'rgba(110,60,25,.35)'), size: 120, wall: '#f8efdf', base: '#c0392b', side: '#a5673f' });
    board(k, 30, 72.4, 150, 56, 8, '메뉴', [['김치찌개', '9,000'], ['된장찌개', '9,000'], ['비빔밥', '10,000']]);
    label3(k, 222, 73.2, 120, 22, 44, '엄마손 식당', '#c0392b', 13);
    // Bếp sau quầy: nồi và bát.
    k.box(226, 72, 40, 14, 22, '#aeb7bf', { r: 1.4 });
    k.put(new CylinderGeometry(8, 7.4, 11, 18), '#59656f', 246, 80, 27);
    k.box(312, 72, 34, 14, 22, '#aeb7bf', { r: 1.4 });
    for (let i = 0; i < 3; i++) k.put(new CylinderGeometry(7 - i * 0.4, 5, 3, 16), '#fbfaf5', 329, 80, 24 + i * 2.6);
    k.put(new SphereGeometry(6, 14, 10), '#e2553f', 201, 78, 46, { s: [1, 1.3, 1], glow: true });
  },
  ga(k, map) {
    const W = map.w, stone = tiles('#dfe3e7', '#d6dbe0', '#c2c9d0');
    // Sảnh trên và sân ga giữa hai đường ray (ray thấp hơn sàn).
    k.floor(0, 56, W, 184, stone, 80);
    k.floor(60, 240, 240, 294, stone, 80);
    k.floor(0, 240, 60, 280, asphalt({ road: '#474c54' }), 64, -14);
    k.floor(300, 240, 60, 280, asphalt({ road: '#474c54' }), 64, -14);
    k.box(60, 240, 2, 294, 14, '#aab2ba', { z: -14, r: 0 }); k.box(298, 240, 2, 294, 14, '#aab2ba', { z: -14, r: 0 });
    for (const x of [66, 288]) for (let i = 0; i < 29; i++) k.box(x, 241 + i * 10, 6, 9, 0.6, '#f2c230', { r: 0.2, shade: 0 });
    // Tường sau và cầu thang lên phố.
    k.box(0, 50, 138, 10, 60, '#c9d1d8', { r: 1 }); k.box(222, 50, 138, 10, 60, '#c9d1d8', { r: 1 });
    for (const x of [0, 222]) k.box(x, 59.6, 138, 1.4, 6, '#2e7d4f', { z: 6, r: 0.3, shade: 0 });
    for (let i = 0; i < 9; i++) k.box(140, 57 - i * 6, 80, 6.4, 3 + i * 5, new Color('#e3e7ea').multiplyScalar(0.86 + i * 0.016), { r: 0.3, shade: 0 });
    for (let i = 0; i < 9; i++) k.box(140, 62 - i * 6, 80, 1.2, 0.6, '#f2c230', { z: 3 + i * 5, r: 0, shade: 0 });
    for (const x of [136, 220]) k.box(x, 6, 4, 56, 62, '#aab4bd', { r: 1 });
    label3(k, 230, 61, 110, 28, 20, '② 강남역', '#2e7d4f', 15);
    label3(k, 26, 61, 90, 16, 34, '나가는 곳 3 →', '#f2c230', 9.5, '#2b3037');
    // Rào kính hai bên cổng soát vé.
    for (const [x, w] of [[0, 130], [230, 130]]) {
      k.box(x, 210, w, 4, 15, '#a9cfe0', { z: 3, r: 0.8 }); k.box(x, 209, w, 6, 2.4, '#7d8a95', { z: 18, r: 0.8 }); k.box(x, 208, w, 8, 3, '#7d8a95', { r: 0.8 });
    }
    // Hai đoàn tàu (tuyến số 2 màu xanh lá).
    for (const x of [6, 306]) {
      for (const r of [8, 38]) k.box(x + r, 240, 2.4, 280, 2, '#b9c0c7', { z: -14, r: 0 });
      k.box(x, 268, 48, 232, 44, '#eef1f3', { z: -12, r: 5, shade: 0.05 });
      k.box(x + 1.6, 270, 5, 228, 1, '#2e9d58', { z: 31.4, r: 0.3, shade: 0 }); k.box(x + 41.4, 270, 5, 228, 1, '#2e9d58', { z: 31.4, r: 0.3, shade: 0 });
      for (let i = 0; i < 4; i++) { k.box(x + 13, 284 + i * 52, 22, 30, 4, '#cfd6dc', { z: 31.6, r: 1.4 }); for (let j = 0; j < 4; j++) k.box(x + 16, 289 + i * 52 + j * 6, 16, 2, 0.6, '#8d99a4', { z: 35.4, r: 0 }); }
      k.box(x + 5, 499.6, 38, 1.4, 15, '#26313c', { z: 9, r: 1.4, shade: 0 });
      k.box(x, 499.6, 48, 1.2, 4, '#2e9d58', { z: 2, r: 0.3, shade: 0 });
      for (const l of [6, 37]) k.box(x + l, 500, 6, 1.6, 4, '#fff2c4', { z: -5, r: 1, glow: true });
    }
    const way = (x, text) => { for (const px of [x + 6, x + 88]) k.box(px, 251, 2, 2, 20, '#59656f', { r: 0.4 }); label3(k, x, 254, 96, 17, 3, text, '#1f5c3a', 9.5); };
    way(62, '← 교대·서초 방면'); way(202, '역삼·선릉 방면 →');
    // Biển tuyến cuối tuần, ghế chờ, máy bán hàng tự động.
    for (const px of [146, 212]) k.box(px, 487, 2.4, 2.4, 30, '#59656f', { r: 0.4 });
    k.panel(138, 490.4, 84, 29, 3, (g, w, h) => { g.fillStyle = '#3f7d3a'; g.beginPath(); g.roundRect(0, 0, w, h, 4); g.fill(); write(g, '주말 노선', w / 2, 10.6, 11, '#fff'); write(g, '공원 · 시장 · 영화관 · 한강', w / 2, 22.2, 6.6, '#dcefd6', 600); }, { res: 5 });
    k.box(296, 88, 46, 24, 52, '#c8453c', { r: 3 });
    k.box(300, 112, 27, 1, 34, '#e8f5fb', { z: 13, r: 0.4, shade: 0, glow: true });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) k.put(new CylinderGeometry(2.1, 2.1, 9, 10), ['#f39a3d', '#4c8fd0', '#59a96a', '#f7cf4d'][(i + r) % 4], 304 + i * 6.4, 113.6, 18 + r * 11);
    k.box(331, 112, 7, 1.4, 12, '#2b3037', { z: 28, r: 0.6 }); k.box(302, 112, 23, 1.6, 6, '#7a2620', { z: 3, r: 0.6 });
  },
  'cong-ty'(k, map) {
    room(k, map, 80, { floor: tiles('#c5ced8', '#becad5', '#b1bcc8'), size: 80, wall: '#f0f3f6', base: '#24476b', side: '#8996a4' });
    for (const x of [18, 98]) {
      k.box(x - 3, 79.6, 70, 2, 54, '#ffffff', { z: 17, r: 1, shade: 0 });
      k.outside(x, 82, 64, 48, 20);
      k.box(x + 31, 81.8, 2, 1.4, 48, '#ffffff', { z: 20, r: 0.2, shade: 0 });
      k.box(x - 5, 80, 74, 6, 3, '#dfe5ea', { z: 15, r: 0.8 });
    }
    // Bảng trắng, cửa phòng họp.
    k.box(176, 79.6, 74, 2, 42, '#9aa7b3', { z: 24, r: 1, shade: 0 });
    k.panel(179, 82, 68, 36, 27, (g, w, h) => {
      g.fillStyle = '#fdfefe'; g.fillRect(0, 0, w, h); write(g, '오늘 회의', w / 2, 8, 8, '#24476b');
      [['#d8574a', 15], ['#4c8fd0', 24], ['#58a36b', 19]].forEach(([c, bh], i) => { g.fillStyle = c; g.fillRect(14 + i * 15, h - 3 - bh * 0.8, 9, bh * 0.8); });
    });
    k.box(264, 79.6, 76, 2.4, 70, '#8a5a36', { r: 1, shade: 0 }); k.box(268, 81.4, 68, 1.4, 65, '#d9bd92', { r: 0.6, shade: 0 });
    k.box(276, 82.4, 30, 1, 30, '#b9d8e6', { z: 14, r: 0.6, shade: 0 }); k.box(326, 82.6, 3, 3, 9, '#59656f', { z: 26, r: 0.8 });
    label3(k, 278, 83.6, 48, 13, 49, '회의실', '#24476b', 9.5);
    // Thảm lối đi giữa dãy bàn và tủ.
    k.box(40, 242, 280, 24, 0.5, '#aebccb', { r: 0.2, shade: 0 });
    k.decal(150, 436, 60, 24, (g, w, h) => { g.fillStyle = '#5d6b7a'; g.beginPath(); g.roundRect(0, 0, w, h, 4); g.fill(); write(g, '엘리베이터', w / 2, h / 2, 9.4, '#fff'); }, 1);
  },
};
/** Nơi trong nhà: đèn sáng cố định, không theo nắng. */
export const INDOOR = new Set(['tien-loi', 'ca-phe', 'quan-an', 'ga', 'cong-ty', 'rap-phim', 'ngan-hang', 'benh-vien', 'nha-dat', 'phong-gan', 'phong-re']);
