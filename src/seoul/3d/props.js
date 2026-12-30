// Cách dựng từng loại đồ vật (`kind` của `props` trong bản đồ) bằng 3D.
import { building, flowers, SNOW, acUnit, awning, tree, seatBench, lamp, label3, rack, counterTop, till, stall, tray, posterArt } from './parts.js';
import { CylinderGeometry, IcosahedronGeometry, Color, SphereGeometry, CircleGeometry, TorusGeometry } from 'three';
import { write, R, rnd } from './kit.js';
import { DECOR } from '../lib/objects.js';

/** Cách dựng từng loại đồ vật của MAP (theo `kind`). */
export const BUILD = {
  apt(k, p, { snow }) {
    const [x, y, w, d] = p.box, h = p.h, f = y + d;
    building(k, p.box, h, {
      wall: '#f1e3ca', base: '#b79f80', trim: '#fff7e8', roof: '#6fa386', frame: '#fffaf0', glass: '#9cc9df', mat: '#a4594a',
      sign: '행복아파트', signBg: '#4d6076', door: 125, windows: [[34, 32, 20, 32], [64, 32, 20, 32], [164, 32, 20, 32], [194, 32, 20, 32]],
    }, snow);
    for (const wx of [30, 60, 160, 190]) flowers(k, wx, f + 0.5, 28, 22, snow);
    // Mái nhà kiểu Seoul: bồn nước xanh, cục nóng, dây phơi.
    k.put(new CylinderGeometry(15, 15, 26, 20), '#4f8fc4', x + 32, y + 32, h + 12, { shade: 0.15 });
    k.put(new CylinderGeometry(11, 15.6, 5, 20), snow ? SNOW : '#78b0dc', x + 32, y + 32, h + 23);
    acUnit(k, x + 66, y + 16, h + 1, snow);
    for (const px of [120, 186]) k.box(x + px, y + 30, 2, 2, 26, '#8b949c', { z: h, r: 0.4 });
    k.box(x + 120, y + 30.6, 68, 0.8, 0.8, '#5f6870', { z: h + 25, r: 0.1 });
    ['#e9806e', '#f6f1e6', '#7fb0d6', '#f2c55c'].forEach((c, i) => k.box(x + 126 + i * 15, y + 30.4, 11, 1.2, 15 - (i % 2) * 3, c, { z: h + 10 + (i % 2) * 3, r: 0.4, shade: 0 }));
  },
  store(k, p, { snow, closed }) {
    const [x, y, w, d] = p.box, h = p.h, f = y + d;
    building(k, p.box, h, {
      wall: '#f7fafb', base: '#2f86b5', trim: '#ffffff', roof: '#b7c2cb', frame: '#2f86b5', glass: '#c5e6f0', mat: '#2f86b5',
      sign: '편의점 24', signBg: '#1f86bd', door: 360, closed: closed.has('tien-loi'), windows: [[268, 14, 56, 46], [396, 14, 56, 46]],
    }, snow);
    k.box(x + 9, f, w - 18, 3.4, 3.4, '#ffcf33', { z: h - 37, r: 0.6, shade: 0, glow: true });
    // Hàng bày sau kính.
    for (const sx of [271, 399]) for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 6; i++) k.box(sx + 1 + i * 8.6, f + 2.2, 6, 1.4, 9 + rnd(i + r * 7 + sx) * 4, ['#e8604c', '#f7c948', '#59a96a', '#4c8fd0', '#f39a5b', '#b57edc'][(i + r * 2) % 6], { z: 18 + r * 21, r: 0.8, shade: 0 });
      k.box(sx, f + 2, 51, 2, 1.2, '#ffffff', { z: 16.6 + r * 21, r: 0.2, shade: 0 });
    }
    acUnit(k, x + 26, y + 14, h + 1, snow); acUnit(k, x + 62, y + 14, h + 1, snow);
    k.box(x + 130, y + 14, 50, 34, 12, '#cfd7dd', { z: h, r: 2 });
    if (snow) k.box(x + 129, y + 13.4, 52, 35, 2.6, SNOW, { z: h + 11.6, r: 1.6, shade: 0 });
  },
  cafe(k, p, { snow, closed }) {
    const [x, y, w, d] = p.box, h = p.h, f = y + d;
    building(k, p.box, h, {
      wall: '#a8704a', base: '#5f3d28', trim: '#c89468', roof: '#7c5238', frame: '#5f3d28', glass: '#ffe2b0', mat: '#2f7d5b',
      sign: '카페 봄 ☕', signBg: '#fbf3e3', signFg: '#7a4526', door: 595, closed: closed.has('ca-phe'), windows: [[504, 20, 48, 34], [638, 20, 48, 34]],
    }, snow);
    awning(k, 500, f, 56, 60, ['#2f7d5b', '#fbf3e3']);
    awning(k, 634, f, 56, 60, ['#2f7d5b', '#fbf3e3']);
    flowers(k, 504, f + 0.5, 48, 9, snow); flowers(k, 638, f + 0.5, 48, 9, snow);
    // Vườn nhỏ trên mái: sàn gỗ, bàn, dù, chậu cây.
    for (let i = 0; i < 6; i++) k.box(x + 22, y + 12 + i * 7.6, 96, 6.8, 1.6, snow ? '#eef3f6' : '#c08a5c', { z: h + 0.6, r: 0.4, shade: 0 });
    k.put(new CylinderGeometry(1.2, 1.2, 52, 8), '#f4ecdc', x + 70, y + 38, h + 19);
    k.put(new CylinderGeometry(1.4, 31, 15, 8), snow ? SNOW : '#e9695a', x + 70, y + 38, h + 38, { shade: 0.08 });
    k.put(new CylinderGeometry(13, 13, 2.4, 20), '#f4ecdc', x + 70, y + 38, h + 12);
    for (const px of [150, 172, 190]) {
      k.put(new CylinderGeometry(7, 5.4, 11, 12), '#d9824f', x + px, y + 30, h + 4);
      k.put(new IcosahedronGeometry(10, 1), snow ? '#e8f0ec' : '#5c9c5c', x + px, y + 30, h + 15, { shade: 0.15 });
    }
  },
  tree(k, p, { season }) { const [x, y, w, d] = p.box; tree(k, x + w / 2, y + d / 2, season); },
  bench(k, p, { snow }) {
    const [x, y] = p.box;
    seatBench(k, p.box, snow);
    // Trạm xe buýt.
    k.put(new CylinderGeometry(1.7, 1.7, 146, 8), '#4c5763', x - 12, y + 20, 50);
    k.put(new CylinderGeometry(5, 6, 4, 14), '#4c5763', x - 12, y + 20, 1);
    k.box(x - 28, y + 20.6, 44, 3, 23, '#2f62ad', { z: 82, r: 2.4, shade: 0 });
    k.panel(x - 27, y + 24, 42, 21, 83, (g, w2, h2) => { g.fillStyle = '#2f62ad'; g.fillRect(0, 0, w2, h2); write(g, '버스', w2 / 2, h2 / 2 + 0.5, 13, '#fff'); });
    k.panel(x - 24, y + 23, 24, 26, 50, (g, w2, h2) => {
      g.fillStyle = '#fff'; g.beginPath(); g.roundRect(0, 0, w2, h2, 2); g.fill();
      ['#2f62ad', '#3a9a55', '#d64541'].forEach((c, i) => { g.fillStyle = c; g.fillRect(3, 4 + i * 7, 18, 4); });
    });
  },
  subway(k, p, { snow }) {
    const [x, y, w, d] = p.box, stone = '#8f9ba6';
    // Bậc thang đi xuống lòng đất (sàn phố chừa lỗ ở đây), đèn vàng hắt lên từ dưới.
    const sd = (d - 12.8) / 8;
    for (let i = 0; i < 8; i++) {
      k.box(x + 10, y + i * sd, w - 20, sd + 0.2, 60, new Color('#c9d0d6').multiplyScalar(1 - i * 0.075), { z: -60 - i * 5, r: 0.3, shade: 0 });
      k.box(x + 10, y + (i + 1) * sd - 1.4, w - 20, 1.4, 0.5, '#f2c230', { z: -i * 5, r: 0, shade: 0 });
    }
    for (const b of [[x, y, 10, d], [x + w - 10, y, 10, d], [x, y + d - 11, w, 11]]) {
      k.box(b[0], b[1], b[2], b[3], p.h - 4, stone, { r: 1.6 });
      k.box(b[0] - 1.4, b[1] - 1, b[2] + 2.8, b[3] + 2, 4, snow ? SNOW : '#b9c3cb', { z: p.h - 4, r: 1.6, shade: 0 });
    }
    k.panel(x + w / 2 - 46, y + d + 0.4, 92, 20, 5, (g, w2, h2) => {
      g.fillStyle = '#2e7d4f'; g.beginPath(); g.roundRect(0, 0, w2, h2, 4); g.fill();
      write(g, `${p.sign || '강남역'} · ${p.sign ? 'Yeoksam' : 'Gangnam'}`, w2 / 2, h2 / 2 + 0.5, 9.5, '#fff', 700);
    });
    // Cột biển ga.
    k.put(new CylinderGeometry(2, 2.6, 240, 10), '#5d6873', x + w + 7, y + 44, 85);
    k.box(x + w - 65, y + 45, 88, 5, 33, '#2e7d4f', { z: 148, r: 3, shade: 0 });
    k.panel(x + w - 64, y + 50.4, 86, 31, 149, (g, w2, h2) => {
      g.fillStyle = '#2e7d4f'; g.fillRect(0, 0, w2, h2);
      g.fillStyle = '#fff'; g.beginPath(); g.arc(15, h2 / 2, 10, 0, 7); g.fill();
      write(g, '2', 15, h2 / 2 + 0.8, 14, '#2e7d4f');
      write(g, p.sign || '강남역', 56, 10.5, 14, '#fff');
      write(g, p.exit || '3번 출구', 56, 23.5, 9.5, '#e2f5e8', 600);
    });
  },
  office(k, p, { snow }) {
    const [x, y, w, d] = p.box, h = p.h, f = y + d;
    building(k, p.box, h, {
      wall: '#c3d2e0', base: '#4a5f78', trim: '#e9eff5', roof: '#8c9bab', frame: '#eef3f7', glass: '#8fbfdf', mat: '#24476b',
      sign: '서울무역', signBg: '#24476b', door: 145,
      windows: [0, 1].flatMap(r => Array.from({ length: 6 }, (_, i) => [x + 14 + i * 38.6, 84 - r * 40, 29, 28]).filter(v => r === 0 || Math.abs(v[0] + 14 - 145) > 40)),
    }, snow);
    for (const s of [-1, 1]) {
      k.box(145 + s * 44 - 8, f + 1, 16, 9, 8, '#5d6b7a', { r: 1.6 });
      k.put(new IcosahedronGeometry(9, 1), snow ? '#e8f0ec' : '#5c9c5c', 145 + s * 44, f + 5, 14, { shade: 0.2 });
    }
    for (let i = 0; i < 3; i++) acUnit(k, x + 24 + i * 34, y + 18, h + 1, snow);
    k.box(x + 176, y + 14, 46, 30, 16, '#aab7c4', { z: h, r: 2 });
  },
  restaurant(k, p, { snow, closed }) {
    const [x, y, w, d] = p.box, h = p.h, f = y + d;
    building(k, p.box, h, {
      wall: '#f3dfbf', base: '#8d4a2c', trim: '#fff3dd', roof: '#a85a3c', frame: '#8d4a2c', glass: '#ffdca0', mat: '#8d3b2c',
      sign: '엄마손 식당', signBg: '#c0392b', door: 400, closed: closed.has('quan-an'), windows: [[314, 16, 46, 32], [440, 16, 46, 32]],
    }, snow);
    awning(k, 310, f, 54, 54, ['#c0392b', '#fff3dd']); awning(k, 436, f, 54, 54, ['#c0392b', '#fff3dd']);
    // Đèn lồng hai bên cửa, chum tương trên mái.
    for (const lx of [370, 430]) k.put(new SphereGeometry(6, 16, 12), '#e2553f', lx, f + 6, 50, { s: [1, 1.25, 1], glow: true });
    for (let i = 0; i < 5; i++) {
      k.put(new SphereGeometry(9, 16, 12), '#7a4630', x + 34 + i * 25, y + 34, h + 6, { shade: 0.25 });
      k.put(new CylinderGeometry(6.4, 6.4, 2.4, 16), snow ? SNOW : '#93583d', x + 34 + i * 25, y + 34, h + 13);
    }
  },
  bank(k, p, { snow }) {
    const [x, y, w] = p.box, h = p.h;
    building(k, p.box, h, {
      wall: '#eef1f2', base: '#2e7d4f', trim: '#ffffff', roof: '#9aa6b0', frame: '#8e9aa5', glass: '#b9d8e2', mat: '#2e7d4f',
      sign: '은행 · 우체국', signBg: '#2e7d4f', door: 570, windows: [[608, 14, 34, 48], [654, 14, 34, 48]],
    }, snow);
    acUnit(k, x + 30, y + 16, h + 1, snow); acUnit(k, x + w - 60, y + 16, h + 1, snow);
  },
  hospital(k, p, { snow }) {
    const [x, y, w, d] = p.box, h = p.h, f = y + d;
    building(k, p.box, h, {
      wall: '#f6fafb', base: '#2a8f9b', trim: '#ffffff', roof: '#a3b7c0', frame: '#2a8f9b', glass: '#c3e8ee', mat: '#2a8f9b',
      sign: '병원 · 약국', signBg: '#2a8f9b', door: 835, windows: [...[746, 786, 858, 898].map(wx => [wx, 72, 28, 26]), [748, 16, 40, 34], [882, 16, 40, 34]],
    }, snow);
    // Chữ thập đỏ trên cửa và trên mái.
    k.box(831, f, 8, 2, 26, '#d8473d', { z: 71, r: 0.8, shade: 0, glow: true }); k.box(822, f, 26, 2, 8, '#d8473d', { z: 80, r: 0.8, shade: 0, glow: true });
    k.box(x + w / 2 - 22, y + 20, 44, 28, 10, '#dbe5e9', { z: h, r: 2 });
    acUnit(k, x + 26, y + 18, h + 1, snow); acUnit(k, x + w - 54, y + 18, h + 1, snow);
  },

  // ---- Công viên
  'park-bench'(k, p, { snow }) { seatBench(k, p.box, snow); },
  lamp(k, p) { const [x, y, w, d] = p.box; lamp(k, x + w / 2, y + d / 2, x > 280 ? -1 : 1); },
  flowerbed(k, p, { season, snow }) {
    const [x, y, w, d] = p.box, leaf = { spring: '#7fae62', summer: '#4f9150', autumn: '#9c9148', winter: SNOW }[season] || '#7fae62';
    k.box(x, y, w, d, 6, '#b26a45', { r: 1.6 });
    k.box(x + 2.4, y + 2.4, w - 4.8, d - 4.8, 2.4, leaf, { z: 5, r: 1, shade: 0 });
    const blooms = season === 'autumn' ? ['#e0a22e', '#c8562f', '#f3e3b0'] : ['#e8606b', '#f7c948', '#f08aa8', '#ffffff', '#b57edc'];
    for (let i = 0; i < w / 7 - 1; i++) for (const r of [0, 1]) {
      if (snow && (i + r) % 3) continue;
      k.put(new IcosahedronGeometry(snow ? 4 : 3.1, 1), snow ? '#6d9076' : blooms[(i * 2 + r) % blooms.length], x + 6 + i * 7 + r * 3, y + 6.5 + r * (d - 13), 10 + rnd(i + r * 9 + x) * 2);
    }
  },
  pavilion(k, p, { snow }) {
    const [x, y, w, d] = p.box, red = '#b5483a', roof = snow ? SNOW : '#56646f';
    // Bệ đá, sàn gỗ, cột đỏ, lan can, mái ngói hai tầng.
    k.box(x - 3, y - 2, w + 6, d + 6, 6, '#b4b9bd', { r: 1.6 });
    k.box(x, y, w, d, 3, '#c99a66', { z: 5.4, r: 0.8, shade: 0 });
    for (const px of [x + 6, x + w / 2, x + w - 6]) for (const py of [y + 5, y + d - 5]) k.put(new CylinderGeometry(2.8, 3.2, 50 * R, 10), red, px, py, 33);
    for (const [bx, bw] of [[x + 6, w / 2 - 22], [x + w / 2 + 16, w / 2 - 22]]) k.box(bx, y + d - 6, bw, 2, 3, red, { z: 17, r: 0.6 });
    k.box(x + 6, y + 4, w - 12, 2, 3, red, { z: 17, r: 0.6 });
    k.box(x - 2, y - 1, w + 4, d + 2, 5, '#3f8a6d', { z: 55, r: 1, shade: 0 });
    for (let i = 0; i < 8; i++) k.box(x + 3 + i * ((w - 10) / 7), y + d + 0.6, 4, 1.2, 3, '#e9b949', { z: 56, r: 0.3, shade: 0 });
    // Mái bốn mặt phẳng: cạnh đáy 1 đơn vị rồi kéo theo cỡ đình.
    const hip = (rw, rd, rh, z, top) => {
      const g = new CylinderGeometry(top * Math.SQRT1_2, Math.SQRT1_2, 1, 4, 1).rotateY(Math.PI / 4).toNonIndexed();
      g.computeVertexNormals();
      k.put(g, roof, x + w / 2, y + d / 2, z + rh / 2, { s: [rw, rh * R, rd * R], shade: 0.18 });
    };
    k.box(x - 13, y - 10, w + 26, d + 20, 2.6, snow ? SNOW : '#414d57', { z: 59.4, r: 0.8, shade: 0 });
    hip(w + 26, d + 20, 17, 62, 0.42);
    k.box(x + w / 2 - 32, y + d / 2 - 2.6, 64, 5.2, 4, snow ? SNOW : '#414d57', { z: 77, r: 1.4, shade: 0 });
  },
  pond(k, p, { season, snow, wet }) {
    const [x, y, w, d] = p.box, cx = x + w / 2, cy = y + d / 2, flat = [-Math.PI / 2, 0, 0];
    const disc = (dx, dy, rx, ry, c, z) => k.put(new CircleGeometry(1, 40), c, cx + dx, cy + dy, z, { rot: flat, s: [rx, ry * R, 1] });
    disc(0, 0, w / 2, d / 2, snow ? '#c3dbe8' : wet ? '#5f8ea6' : '#58a4c4', 0.8);
    disc(6, 3, w * 0.38, d * 0.36, snow ? '#d6e8f1' : wet ? '#6c9bb2' : '#6fb7d3', 1);
    disc(-20, -13, 19, 6, snow ? '#eef7fb' : '#93cde2', 1.2);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2, r = 5 + rnd(i + 60) * 3.4, sx = cx + Math.cos(a) * (w / 2 - 1), sy = cy + Math.sin(a) * (d / 2 - 1);
      k.put(new IcosahedronGeometry(r, 1), new Color('#a4abb0').multiplyScalar(0.86 + rnd(i + 20) * 0.24), sx, sy, 1.6, { s: [1.15, 0.72, 1], shade: 0.2 });
      if (snow) k.put(new SphereGeometry(r * 0.8, 10, 6), SNOW, sx, sy, 4, { s: [1.1, 0.4, 1] });
    }
    // Lau sậy; lá sen và vịt khi hồ không đóng băng.
    for (const [dx, dy] of [[-58, -20], [-52, -27], [56, 21], [61, 14], [50, 27]]) for (let j = 0; j < 3; j++) {
      k.put(new CylinderGeometry(0.5, 0.9, 30 + j * 5, 5), snow ? '#b9a887' : '#6d9a4c', cx + dx + j * 3.4, cy + dy + j, 11, { rot: [0, 0, (j - 1) * -0.12] });
      if (j === 1) k.put(new CylinderGeometry(1.7, 1.7, 8, 8), '#8a5a36', cx + dx + 3.4, cy + dy + 1, 24);
    }
    if (snow) return;
    for (const [dx, dy, r] of [[-40, 20, 7], [-28, 26, 5], [36, -24, 6.4], [48, -16, 5]]) disc(dx, dy, r, r * 0.62, season === 'autumn' ? '#a79a4a' : '#5da257', 1.5);
    if (season !== 'autumn') k.put(new IcosahedronGeometry(3, 1), '#f3a9bd', cx - 40, cy + 20, 3.4);
    DECOR['cong-vien'].filter(t => t.kind === 'duck').forEach((t, i) => {
      const s = t.side, body = i === 1 ? '#a87a4e' : '#fbfaf4', head = i === 1 ? '#2f7d5b' : '#fbfaf4';
      k.put(new SphereGeometry(6, 16, 12), body, t.x, t.y, 3.4, { s: [1.35, 0.8, 0.9], shade: 0.15 });
      k.put(new SphereGeometry(2.6, 10, 8), body, t.x - s * 7.4, t.y, 5.4, { s: [1.2, 0.8, 0.8] });
      k.put(new SphereGeometry(3.7, 12, 10), head, t.x + s * 6, t.y, 9.4);
      k.box(t.x + s * 9.4 - 2, t.y - 1, 4, 2.4, 1.4, '#f39a3d', { z: 8, r: 0.5, shade: 0 });
      k.put(new SphereGeometry(0.7, 6, 6), '#2a2322', t.x + s * 7.4, t.y + 3, 10.4);
    });
  },

  // ---- Cửa hàng tiện lợi
  fridge(k, p) {
    const [x, y, w, d] = p.box, h = p.h, f = y + d;
    k.box(x, y, w, d, h, '#dfe7ec', { r: 2 });
    k.box(x + 4, f - 0.4, w - 8, 1, h - 22, '#d9f0fa', { z: 5, r: 0.3, shade: 0, glow: true });
    for (let r = 0; r < 3; r++) {
      const z = 6 + r * 17;
      for (let i = 0; i < 14; i++) {
        const c = ['#f7f7f2', '#ffcf4a', '#7cc6ea', '#f28a9b', '#8fcf6b', '#c98a52'][(Math.floor(i / 2) + r) % 6], bx = x + 11 + i * 8.4;
        k.put(new CylinderGeometry(2.7, 2.7, 13, 10), c, bx, f + 1.6, z + 4.6);
        k.put(new CylinderGeometry(1.3, 1.3, 4, 8), '#f4f4f4', bx, f + 1.6, z + 11);
      }
      k.box(x + 4, f, w - 8, 4, 1, '#ffffff', { z: z - 1, r: 0.2, shade: 0 });
    }
    for (let i = 0; i < 4; i++) k.box(x + 1 + i * ((w - 5) / 3), f, 3, 5.4, h - 16, '#b8c6d0', { z: 1, r: 0.8, shade: 0 });
    for (let i = 0; i < 3; i++) k.box(x + 8 + i * ((w - 5) / 3), f + 5, 1.8, 1.8, 20, '#6e7d8a', { z: 22, r: 0.6 });
    label3(k, x + 2, f + 0.8, w - 4, 14, h - 15, '음료', '#2a8fbd', 10);
  },
  'shelf-com'(k, p) {
    const [x, y, w, d] = p.box;
    rack(k, x, y, w, d, 46, (bx, by, z, i, r) => {
      if (r === 1) { k.box(bx, by, 11, 7, 4, '#3b3f46', { z, r: 1 }); k.box(bx + 1, by + 0.6, 9, 5.8, 1.6, ['#fdfaf0', '#f0a35e', '#8fc46a'][i % 3], { z: z + 3.4, r: 0.6 }); return; }
      k.put(new CylinderGeometry(0.6, 6.4, 12, 3), ['#fbfaf4', '#fbfaf4', '#f6e2b8'][i % 3], bx + 5, by + 3.4, z + 4, { rot: [0, Math.PI, 0], s: [1, 1, 0.6] });
      k.box(bx + 2.6, by + 5.2, 5, 1.6, 4.6, '#23362c', { z, r: 0.4, shade: 0 });
    });
    label3(k, x + 24, y + 1.4, 72, 15, 48, '김밥·도시락', '#2a8fbd', 9.5);
  },
  'shelf-mi'(k, p) {
    const [x, y, w, d] = p.box;
    rack(k, x, y, w, d, 40, (bx, by, z, i, r) => {
      const c = ['#e2483d', '#f39a3d', '#f7cf4d', '#8a62c9', '#3fae7a', '#4c8fd0'][(i + r * 2) % 6];
      if (r === 1) { k.put(new CylinderGeometry(4.6, 3.6, 9, 14), c, bx + 5, by + 4, z + 3.4); k.put(new CylinderGeometry(4.8, 4.8, 1, 14), '#fbf6ea', bx + 5, by + 4, z + 7); } else k.box(bx, by, 10, 6, 11, c, { z, r: 1.8, shade: 0.1 });
    });
    for (const s of [30, w - 32]) k.box(x + s, y + 1, 2, 2, 46, '#7d8a95', { r: 0.4 });
    label3(k, x + 26, y + 3.4, w - 52, 15, 45, '라면·과자', '#2a8fbd', 9.5);
  },
  counter(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    counterTop(k, p.box, 19, '#2a8fbd', '#f4f7f9');
    k.box(x, f - 0.2, w, 1.4, 2.6, '#ffcf33', { z: 15.4, r: 0.3, shade: 0 });
    till(k, x + 16, y + 8, 21);
    label3(k, x + 74, f + 1.3, 64, 12.6, 2, '계산대', '#1f7aa6', 10.5);
    // Kẹo bày cạnh quầy.
    for (let i = 0; i < 5; i++) k.box(x + 112 + i * 7, y + 22, 5.4, 7, 6, ['#e2483d', '#f7cf4d', '#3fae7a', '#f08aa8', '#4c8fd0'][i], { z: 21, r: 1 });
  },

  // ---- Quán cà phê
  'cafe-counter'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    counterTop(k, p.box, 19, '#8a5a36', '#e2bd8f');
    label3(k, x + 12, f + 0.8, 76, 13, 3, '주문하는 곳', '#5f3d28', 10.5, '#fbf3e3');
    till(k, x + 10, y + 10, 21);
    // Tủ kính bánh ngọt.
    k.box(x + 78, y + 9, 38, 20, 3, '#5f3d28', { z: 21, r: 0.8 });
    k.box(x + 79, y + 10, 36, 14, 11, '#fff0d2', { z: 24, r: 1, glow: true });
    for (let i = 0; i < 4; i++) k.put(new CylinderGeometry(3.6, 4, 4, 12), ['#f4a7b9', '#7a4a2e', '#f7d774', '#d98a4a'][i], x + 84 + i * 8.6, y + 25.6, 27);
  },
  pickup(k, p, { cup }) {
    const [x, y, w, d] = p.box;
    counterTop(k, p.box, 19, '#8a5a36', '#e2bd8f');
    label3(k, x + 10, y + d + 0.8, 44, 13, 3, '픽업', '#2f7d5b', 10.5, '#fbf3e3');
    if (cup !== 1) return;
    k.box(x + 12, y + 11, 40, 16, 1.6, '#5f3d28', { z: 21, r: 0.6 });
    k.put(new CylinderGeometry(5, 3.8, 15, 16), '#6b4226', x + 24, y + 19, 28);
    k.put(new CylinderGeometry(5.3, 5.3, 1.6, 16), '#f8f4ec', x + 24, y + 19, 34);
    k.put(new CylinderGeometry(0.7, 0.7, 13, 6), '#2f7d5b', x + 25.6, y + 19, 38, { rot: [0, 0, -0.15] });
    k.put(new CylinderGeometry(4.6, 3.8, 8, 16), '#ff7a59', x + 41, y + 20, 25.5);
  },
  table(k, p, { loc }) {
    const [x, y, w, d] = p.box, cx = x + w / 2, cy = y + d / 2, food = loc === 'quan-an';
    const seat = (sx, sy, back) => {
      k.put(new CylinderGeometry(9, 9, 3, 18), food ? '#c0392b' : '#2f7d5b', sx, sy, 11);
      k.put(new CylinderGeometry(1.6, 1.6, 15, 8), '#5a5048', sx, sy, 5);
      k.put(new CylinderGeometry(6, 6.6, 1.4, 16), '#5a5048', sx, sy, 0.6);
      if (back) k.box(sx + back * 8 - 1.4, sy - 7, 2.8, 14, 13, '#8a5a36', { z: 12, r: 1.2 });
    };
    seat(x - 9, cy, food ? 0 : -1); seat(x + w + 9, cy, food ? 0 : 1);
    if (food) {
      for (const lx of [x + 3, x + w - 6]) for (const ly of [y + 3, y + d - 6]) k.box(lx, ly, 3, 3, 17, '#6d4630', { r: 0.6 });
      k.box(x, y, w, d, 3, '#c98f58', { z: 16, r: 2 });
      // Bếp, nồi canh và các đĩa banchan.
      k.put(new CylinderGeometry(8.4, 7.4, 6, 20), '#33302e', cx, cy, 21.5);
      k.put(new CylinderGeometry(7, 7, 1, 20), '#d8502f', cx, cy, 24);
      [[-21, -7, '#d8502f'], [-21, 7, '#7fae4e'], [21, -7, '#f2d06b'], [21, 7, '#f6f1e6']].forEach(([dx, dy, c]) => {
        k.put(new CylinderGeometry(5, 3.8, 2.4, 16), '#fbfaf5', cx + dx, cy + dy, 20);
        k.put(new CylinderGeometry(3.6, 3.6, 1, 14), c, cx + dx, cy + dy, 21.2);
      });
      return;
    }
    k.put(new CylinderGeometry(2.4, 2.4, 24, 10), '#5f3d28', cx, cy, 8.5);
    k.put(new CylinderGeometry(12, 13, 2, 20), '#5f3d28', cx, cy, 0.8);
    k.put(new CylinderGeometry(w * 0.44, w * 0.44, 3.4, 32), '#dcb283', cx, cy, 18);
    k.put(new CylinderGeometry(3.4, 2.6, 6, 12), '#fbf6ec', cx - 9, cy + 3, 21);
    k.put(new CylinderGeometry(2.8, 2.8, 0.8, 12), '#6b4226', cx - 9, cy + 3, 23);
    k.put(new CylinderGeometry(2.6, 2.2, 7, 10), '#7fb0c9', cx + 7, cy - 4, 21.5);
    k.put(new IcosahedronGeometry(4, 1), '#f3a9bd', cx + 7, cy - 4, 27);
  },
  plant(k, p) {
    const [x, y, w, d] = p.box, cx = x + w / 2, cy = y + d / 2;
    k.put(new CylinderGeometry(9.6, 7, 17, 16), '#d9824f', cx, cy, 6, { shade: 0.15 });
    for (const [dx, dy, z, r, c] of [[0, 0, 26, 13, '#4f9a5d'], [-8, 3, 19, 9, '#3f8650'], [8, 3, 20, 9, '#62ad68'], [2, -2, 36, 8, '#62ad68']]) k.put(new IcosahedronGeometry(r, 1), c, cx + dx, cy + dy, z, { shade: 0.2 });
  },
  'wall-bottom'(k, p, { loc }) {
    const [x, y, w, d] = p.box, c = { 'tien-loi': '#7fa8bd', 'rap-phim': '#3a2f4d', 'ngan-hang': '#8a978e', 'benh-vien': '#7fa3aa' }[loc] || '#7a5038';
    const [a, b] = p.gap || [60, 120];
    k.box(x, y, a - x, d, 12, c, { r: 1.6 }); k.box(b, y, w - b, d, 12, c, { r: 1.6 });
    k.box(a + 4, y + 1, b - a - 8, d - 2, 0.8, '#8d5a4a', { r: 0.3 });
  },

  // ---- Ga tàu
  ticket(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    k.box(x, y, w, d, 46, '#3d6fb6', { r: 3 });
    k.box(x - 1, y - 1, w + 2, d + 2, 5, '#e6ebf0', { z: 44, r: 2 });
    k.panel(x + 7, f + 0.4, w - 14, 19, 24, (g, gw, gh) => { g.fillStyle = '#0f3b33'; g.fillRect(0, 0, gw, gh); write(g, '교통카드', gw / 2, 6.6, 7.4, '#9fe2bf'); write(g, '충전', gw / 2, 14, 6.6, '#fff'); });
    k.box(x + 9, f, 14, 2, 7, '#24324a', { z: 10, r: 0.8 }); k.box(x + 30, f, 18, 3, 4, '#ffcf33', { z: 11, r: 0.8 });
  },
  gate(k, p) {
    const [x, y, w, d] = p.box;
    k.box(x + 4, y - 4, w - 8, d + 8, 19, '#d4dae0', { r: 3 });
    k.box(x + 5, y - 3, w - 10, d + 6, 1.6, '#4c5763', { z: 18.4, r: 0.8 });
    k.box(x + 7, y + d - 8, w - 14, 9, 1.4, '#ffcf33', { z: 19.6, r: 0.6 });
    k.put(new CircleGeometry(3, 16), '#46c07a', x + w / 2, y + d + 4.4, 11, { glow: true });
  },

  // ---- Văn phòng
  desk(k, p) {
    const [x, y, w, d] = p.box, f = y + d, mine = p.id === 'ban';
    k.box(x, y, w, d, 3, '#e0c49c', { z: 16, r: 1.4 });
    k.box(x + 2, f - 5, w - 4, 2.4, 13, p.boss ? '#8a6244' : '#c9ab82', { z: 3, r: 0.8 });
    for (const lx of [x + 2, x + w - 6]) k.box(lx, y + 2, 4, d - 5, 16, '#7d6a56', { r: 0.8 });
    // Màn hình ở mép trái để không che mặt người ngồi sau bàn; bàn của người chơi quay màn hình ra ngoài.
    const mx = x + 8;
    k.box(mx + 12, y + 14, 6, 5, 7, '#3a4048', { z: 19, r: 0.6 });
    k.box(mx, y + 13, 30, 3, 18, '#2b3037', { z: 23, r: 1.4 });
    if (mine) k.panel(mx + 1.6, y + 16.4, 26.8, 14.8, 24.6, (g, gw, gh) => {
      g.fillStyle = '#e9f3fb'; g.fillRect(0, 0, gw, gh); g.fillStyle = '#24476b'; g.fillRect(0, 0, gw, 3);
      for (let i = 0; i < 4; i++) { g.fillStyle = i ? '#a9bccb' : '#e2725b'; g.fillRect(2, 5 + i * 2.4, gw * (0.8 - i * 0.12), 1.3); }
    }); else k.put(new CircleGeometry(2, 14), '#8b97a3', mx + 15, y + 16.3, 32);
    k.box(mx + 2, y + 22, 24, 6, 1.2, '#f0f2f4', { z: 19, r: 0.4 });
    k.box(x + w - 24, y + 14, 15, 11, 3, '#4c8fd0', { z: 19, r: 0.4 }); k.box(x + w - 23, y + 13, 14, 11, 2, '#f3efe6', { z: 22, r: 0.4 });
    k.put(new CylinderGeometry(2.8, 2.4, 6, 12), p.boss ? '#24476b' : mine ? '#ff8a65' : '#f3a6b8', x + w - 34, y + 22, 21);
    if (p.boss) label3(k, x + 36, f - 2, 34, 12, 4, '팀장', '#5a3a20', 9, '#f7e6c6');
    else k.box(x, y - 1.4, 2, d + 1.4, 24, '#9fb1c2', { r: 0.6 });
    // Ghế: của đồng nghiệp ở sau bàn, của người chơi đẩy sang bên.
    if (mine) {
      k.put(new CylinderGeometry(8.6, 8.6, 3.4, 18), '#3f5876', x + w - 14, y - 10, 11);
      k.box(x + w - 22, y - 20, 16, 3, 17, '#3f5876', { z: 13, r: 2 });
      k.put(new CylinderGeometry(1.6, 1.6, 14, 8), '#3a4048', x + w - 14, y - 10, 5);
    }
  },
  cabinet(k, p) {
    const [x, y, w, d] = p.box, f = y + d, h = 44;
    k.box(x, y, w, d, h, '#c3ccd5', { r: 1.6 });
    for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) {
      const bx = x + 2 + c * (w / 2 - 0.6);
      k.box(bx, f, w / 2 - 3.4, 1.4, 12.4, '#dbe2e8', { z: 2 + r * 13.8, r: 0.6, shade: 0 });
      k.box(bx + w / 4 - 6, f + 1.2, 9, 1.4, 1.8, '#59656f', { z: 9 + r * 13.8, r: 0.4 });
    }
    ['#d8574a', '#e8b24a', '#4c8fd0', '#58a36b'].forEach((c, i) => k.box(x + 6 + i * 6, y + 6, 5, 14, 12, c, { z: h, r: 0.6 }));
  },
  printer(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    k.box(x, y, w, d, 11, '#b9c3cc', { r: 1.6 });
    k.box(x + 2, y + 2, w - 4, d - 5, 15, '#eef1f4', { z: 11, r: 2.6 });
    k.box(x + 4, y + 4, w - 8, 14, 2, '#3a4048', { z: 25.4, r: 0.8 });
    k.box(x + 9, f - 6, w - 18, 10, 1, '#ffffff', { z: 15, r: 0.2 });
    label3(k, x + 5, f + 0.4, w - 10, 9, 1, '프린터', '#4a5a69', 7.4);
  },
  water(k, p) {
    const [x, y, w, d] = p.box, f = y + d, cx = x + w / 2, cy = y + d / 2;
    k.box(x, y, w, d, 32, '#f3f6f8', { r: 2.4 }); k.box(x + 3, f - 0.4, w - 6, 1.4, 11, '#3a4048', { z: 15, r: 0.8 });
    k.put(new CylinderGeometry(7.6, 7.6, 20, 18), '#8cc8ea', cx, cy, 39); k.put(new SphereGeometry(7.6, 16, 8), '#a9d8f2', cx, cy, 46, { s: [1, 0.5, 1] });
  },
  'wall-lift'(k, p) {
    const [x, y, w, d] = p.box;
    k.box(x, y, 146, d, 12, '#7f8d9b', { r: 1.6 }); k.box(214, y, w - 214, d, 12, '#7f8d9b', { r: 1.6 });
    for (const s of [146, 209]) k.box(s, y, 5, d, 18, '#59656f', { r: 1 });
    k.box(151, y + 2, 58, d - 2, 1, '#9aa7b3', { r: 0.2 });
    k.box(179.4, y + 2, 1.2, d - 2, 1.4, '#59656f', { r: 0 });
  },

  // ---- Ngân hàng, bưu điện
  'bank-counter'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    counterTop(k, p.box, 19, '#2e7d4f', '#eef3ef');
    label3(k, x + w / 2 - 24, f + 1, 48, 14, 2.4, '은행', '#1f5c3a', 11.5);
    till(k, x + 10, y + 7, 21);
    k.box(x + 130, y + 8, 22, 14, 2, '#f7f3e4', { z: 21, r: 0.4 }); k.box(x + 134, y + 10, 14, 9, 1, '#4c8fd0', { z: 23, r: 0.4, shade: 0 });
    // Vách kính thấp hai đầu quầy.
    for (const gx of [x + 2, x + w - 6]) k.box(gx, y + 4, 3, d - 6, 16, '#bfe0e6', { z: 20, r: 0.8 });
  },
  'post-counter'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    counterTop(k, p.box, 19, '#d8473d', '#f7ecea');
    label3(k, x + w / 2 - 26, f + 1, 52, 14, 2.4, '우체국', '#a82f27', 11.5);
    // Cân bưu kiện và một gói hàng.
    k.box(x + 128, y + 6, 32, 18, 4, '#aeb8c1', { z: 21, r: 1.2 }); k.box(x + 134, y + 24.4, 20, 1, 4, '#9fe2bf', { z: 21, r: 0.3, shade: 0, glow: true });
    k.box(x + 134, y + 8, 18, 12, 9, '#d3a56b', { z: 25, r: 0.8 }); k.box(x + 141.4, y + 7.8, 3, 12.6, 9.4, '#f3e6c8', { z: 25, r: 0.2, shade: 0 });
    for (let i = 0; i < 3; i++) k.box(x + 14 + i * 1.4, y + 8 + i, 22, 13, 1.2, ['#fff', '#f3efe6', '#fff'][i], { z: 21 + i * 1.3, r: 0.2, shade: 0 });
  },
  atm(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    k.box(x, y, w, d, 54, '#3d6fb6', { r: 2.4 });
    k.box(x - 1, y - 1, w + 2, d + 2, 4, '#e6ebf0', { z: 53, r: 1.4 });
    label3(k, x + 8, f + 0.5, w - 16, 10, 41, 'ATM', '#24476b', 8.5);
    k.box(x + 9, f, w - 18, 1, 13, '#cfeaf6', { z: 24, r: 0.5, shade: 0, glow: true });
    k.box(x + 7, f, w - 14, 5, 2.4, '#e6ebf0', { z: 18, r: 0.8 }); k.box(x + 12, f + 0.2, w - 24, 1, 2.4, '#1c2b44', { z: 11, r: 0.2, shade: 0 });
  },
  'number-machine'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    k.box(x + 6, y + 5, w - 12, d - 10, 26, '#aab5be', { r: 1.4 }); k.box(x + 2, y + 2, w - 4, d - 4, 2.4, '#8b97a3', { r: 1 });
    k.box(x, y + 1, w, d - 2, 16, '#eef2f5', { z: 25, r: 2.2 });
    label3(k, x + 2, f - 0.6, w - 4, 8, 32, '번호표', '#2b3037', 7, '#ffcf33');
    k.box(x + 7, f - 1, w - 14, 4, 5, '#ffffff', { z: 25, r: 0.2, shade: 0 });
  },
  'form-table'(k, p) {
    const [x, y, w, d] = p.box;
    for (const lx of [x + 3, x + w - 7]) for (const ly of [y + 3, y + d - 7]) k.box(lx, ly, 4, 4, 19, '#8f6a3e', { r: 0.8 });
    k.box(x, y, w, d, 3, '#dcb98a', { z: 18, r: 1.6 });
    for (let i = 0; i < 3; i++) { k.box(x + 10 + i * 26, y + 10, 17, 14, 0.8, '#ffffff', { z: 21, r: 0.1, shade: 0 }); k.box(x + 29 + i * 26, y + 11, 1.4, 11, 1.2, '#24476b', { z: 21, r: 0.3 }); }
  },
  mailbox(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    k.box(x + 4, y + 3, w - 8, d - 6, 8, '#7a2620', { r: 1 });
    k.box(x, y, w, d, 34, '#d8362f', { z: 7, r: 4 });
    k.box(x + 6, f - 0.2, w - 12, 1, 2.6, '#4a1411', { z: 32, r: 0.4, shade: 0 });
    label3(k, x + 4, f + 0.4, w - 8, 10, 16, '우편', '#a3231d', 8);
  },
  parcel(k, p) {
    const [x, y, w, d] = p.box;
    const pack = (bx, by, bw, bd, z, h, c) => { k.box(bx, by, bw, bd, h, c, { z, r: 1 }); k.box(bx + bw / 2 - 1.8, by - 0.2, 3.6, bd + 0.5, h + 0.3, '#f3e6c8', { z, r: 0.2, shade: 0 }); };
    pack(x, y + 3, 34, d - 4, 0, 21, '#cfa06a'); pack(x + 35, y + 6, w - 36, d - 8, 0, 15, '#ddb780'); pack(x + 5, y + 7, 23, 16, 21, 12, '#e2c090');
  },
  'wait-chairs'(k, p) {
    const [x, y, w, d] = p.box, n = 4, s = w / n;
    k.box(x + 2, y + 9, w - 4, 3, 2.4, '#59656f', { z: 6, r: 0.6 });
    for (const lx of [x + 8, x + w - 12]) k.box(lx, y + 4, 4, d - 8, 7, '#59656f', { r: 0.8 });
    for (let i = 0; i < n; i++) {
      k.box(x + i * s + 1.6, y + 4, s - 3.2, d - 6, 3, '#5fa9c9', { z: 9, r: 1.2, shade: 0 });
      k.box(x + i * s + 1.6, y + 1, s - 3.2, 3.4, 13, '#4c8fb0', { z: 11, r: 1.4, shade: 0 });
    }
  },

  // ---- Nhà thuê: hai toà nhà, văn phòng nhà đất, đồ trong phòng
  'villa-new'(k, p, { snow }) {
    const [x, y] = p.box;
    building(k, p.box, p.h, {
      wall: '#e9edf0', base: '#5c7285', trim: '#ffffff', roof: '#8ea0ae', frame: '#4a6072', glass: '#b5dbea', mat: '#4a6072',
      sign: '한빛원룸', signBg: '#2f6f8f', door: 796, windows: [...[738, 770, 802, 834].map(wx => [wx, 72, 20, 26]), [738, 16, 22, 34], [832, 16, 22, 34]],
    }, snow);
    acUnit(k, x + 16, y + 16, p.h + 1, snow); acUnit(k, x + 96, y + 16, p.h + 1, snow);
  },
  'villa-old'(k, p, { snow }) {
    const [x, y, , d] = p.box, h = p.h, f = y + d;
    building(k, p.box, h, {
      wall: '#c98d6b', base: '#8a5f49', trim: '#e6d3bf', roof: '#7fa08c', frame: '#f1e4d3', glass: '#a9cbd6', mat: '#7a5038',
      sign: '언덕빌라', signBg: '#6b4a3a', door: 1106, windows: [...[1056, 1090, 1124].map(wx => [wx, 66, 22, 20]), [1054, 16, 20, 30], [1138, 16, 20, 30]],
    }, snow);
    // Bồn nước trên mái, ống ga chạy dọc tường, chậu hoa bên cửa sổ.
    k.put(new CylinderGeometry(14, 14, 24, 20), '#4f8fc4', x + 34, y + 32, h + 11, { shade: 0.15 }); k.put(new CylinderGeometry(10, 14.6, 5, 20), snow ? SNOW : '#78b0dc', x + 34, y + 32, h + 21);
    k.box(x + 4, f + 0.4, 2, 2, h - 34, '#e0c25a', { z: 2, r: 0.4, shade: 0 });
    for (const wx of [1050, 1134]) flowers(k, wx, f + 0.5, 28, 6, snow);
  },
  agency(k, p, { snow }) {
    const [x, y, , d] = p.box, f = y + d;
    building(k, p.box, p.h, {
      wall: '#f7efe2', base: '#a8475a', trim: '#fff8ec', roof: '#c2a68a', frame: '#a8475a', glass: '#cfe6ee', mat: '#a8475a',
      sign: '부동산', signBg: '#c9566b', door: 956, windows: [[904, 12, 22, 40], [986, 12, 22, 40]],
    }, snow);
    // Giấy ghi giá phòng dán kín cửa kính.
    for (const wx of [904, 986]) for (let i = 0; i < 6; i++) k.box(wx + 2 + (i % 2) * 10, f + 2.6, 8, 0.6, 9, ['#fffdf6', '#fff0a8', '#ffd9d9'][(i + (wx > 950 ? 1 : 0)) % 3], { z: 15 + Math.floor(i / 2) * 12, r: 0.1, shade: 0 });
    acUnit(k, x + 14, y + 16, p.h + 1, snow);
  },
  'agency-desk'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    k.box(x, y, w, d, 3, '#c79a6b', { z: 17, r: 1.4 }); k.box(x + 2, f - 5, w - 4, 2.4, 15, '#a97c50', { z: 2, r: 0.8 });
    for (const lx of [x + 2, x + w - 6]) k.box(lx, y + 2, 4, d - 5, 17, '#8f6640', { r: 0.8 });
    k.box(x + 17, y + 12, 6, 5, 6, '#3a4048', { z: 20, r: 0.6 }); k.box(x + 6, y + 11, 28, 3, 17, '#2b3037', { z: 23, r: 1.4 });
    // Tập hợp đồng, chùm chìa khoá, điện thoại bàn.
    k.box(x + w - 34, y + 12, 20, 14, 2, '#ffffff', { z: 20, r: 0.2 }); k.box(x + w - 60, y + 14, 14, 10, 4, '#c9566b', { z: 20, r: 1 });
    for (let i = 0; i < 3; i++) k.box(x + 98 + i * 3, y + 20 + i * 2, 7, 2, 1, '#e3b93f', { z: 20, r: 0.3, shade: 0 });
  },
  'low-table'(k, p) {
    const [x, y, w, d] = p.box, tea = w < 82;
    for (const lx of [x + 4, x + w - 8]) for (const ly of [y + 4, y + d - 8]) k.box(lx, ly, 4, 4, 10, '#7a5236', { r: 0.8 });
    k.box(x, y, w, d, 3, '#b27d50', { z: 9, r: 2.4 });
    k.put(new CylinderGeometry(3, 2.4, 5, 14), '#fbf6ec', x + 18, y + d / 2, 14.5); k.put(new CylinderGeometry(3, 2.4, 5, 14), '#fbf6ec', x + w - 18, y + d / 2, 14.5);
    if (!tea) for (const [cx, cy] of [[x - 14, y + d / 2], [x + w + 14, y + d / 2], [x + w / 2, y + d + 10]]) k.put(new CylinderGeometry(10, 11, 4, 20), '#e2a64a', cx, cy, 2.4);
  },
  bed(k, p) {
    const [x, y, w, d] = p.box;
    k.box(x, y, w, d, 9, '#a9794f', { r: 1.6 }); k.box(x + 2, y + 2, w - 4, d - 4, 6, '#fbf8f1', { z: 8, r: 2.4, shade: 0 });
    k.box(x + 6, y + 8, 22, d - 16, 5, '#ffffff', { z: 14, r: 2.4 });
    k.box(x + 34, y + 1, w - 35, d - 1, 5, '#7f9fc4', { z: 12, r: 2.6 }); k.box(x + 34, y + 0.6, 12, d, 5.6, '#e8eef6', { z: 12, r: 2.6 });
  },
  wardrobe(k, p, { loc }) {
    const [x, y, w, d] = p.box, f = y + d, c = loc === 'phong-re' ? ['#8b5e3c', '#a06f48'] : ['#e9e4da', '#f7f4ee'];
    k.box(x, y, w, d, p.h * 0.72, c[0], { r: 1.4 });
    for (const s of [0, 1]) { k.box(x + 2 + s * (w / 2 - 1), f, w / 2 - 3, 1.4, p.h * 0.72 - 6, c[1], { z: 3, r: 0.6, shade: 0 }); k.box(x + w / 2 - 4 + s * 6, f + 1.4, 1.6, 1.2, 9, '#c8a24a', { z: 24, r: 0.4 }); }
  },
  kitchenette(k, p, { loc }) {
    const [x, y, w, d] = p.box, f = y + d, old = loc === 'phong-re';
    counterTop(k, p.box, 22, old ? '#c8b28c' : '#dfe6ea', old ? '#e9e2d2' : '#ffffff');
    for (let i = 0; i < 3; i++) k.box(x + 3 + i * (w / 3), f + 0.4, w / 3 - 6, 1, 15, old ? '#d9c6a3' : '#f3f6f8', { z: 3, r: 0.5, shade: 0 });
    // Bồn rửa, vòi nước, bếp ga và nồi.
    k.box(x + 8, y + 6, 30, 14, 1, '#aab5be', { z: 24, r: 0.6, shade: 0 }); k.box(x + 22, y + 2, 2, 2, 10, '#8b97a3', { z: 24, r: 0.6 }); k.box(x + 22, y + 2, 2, 9, 2, '#8b97a3', { z: 33, r: 0.6 });
    k.box(x + 56, y + 5, 32, 16, 2, '#2f343a', { z: 24, r: 0.8 }); k.put(new CylinderGeometry(7, 6.4, 8, 18), old ? '#d8c04a' : '#c9566b', x + 72, y + 13, 30); k.put(new CylinderGeometry(7.3, 7.3, 1, 18), '#e9edf0', x + 72, y + 13, 34.6);
    k.box(x, y, w, 9, 16, old ? '#c8b28c' : '#dfe6ea', { z: 50, r: 1.2 });
  },
  washer(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    k.box(x, y, w, d, 27, '#f5f7f9', { r: 1.8 }); k.box(x + 3, f, w - 6, 0.8, 4, '#c9d2da', { z: 21, r: 0.3, shade: 0 });
    k.put(new CylinderGeometry(9, 9, 1.4, 24), '#9aa7b2', x + w / 2, f + 0.4, 11, { rot: [Math.PI / 2, 0, 0] }); k.put(new CylinderGeometry(7, 7, 1.8, 24), '#5f8fb0', x + w / 2, f + 0.6, 11, { rot: [Math.PI / 2, 0, 0] });
  },
  boiler(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    k.box(x, y, w, d - 3, 34, '#efe9dc', { z: 20, r: 1.6 }); k.box(x + 7, f - 3, w - 14, 0.8, 8, '#4a525b', { z: 38, r: 0.3, shade: 0 }); k.box(x + 9, f - 2.4, 6, 0.6, 3, '#e0533f', { z: 40, r: 0.1, shade: 0, glow: true });
    for (const px of [x + 6, x + 16, x + 26]) k.box(px, y + 3, 2.4, 2.4, 20, '#c07f4e', { r: 0.6 });
    k.put(new CylinderGeometry(4, 4, 26, 14), '#c3ccd4', x + w / 2, y + 5, 66);
    label3(k, x + 3, f - 2.6, w - 6, 8, 25, '보일러', '#8a6b4a', 7);
  },

  // ---- Bệnh viện, nhà thuốc
  'clinic-desk'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    counterTop(k, p.box, 19, '#2a8f9b', '#eef8f9');
    label3(k, x + w / 2 - 22, f + 1, 44, 14, 2.4, '접수', '#1d6b75', 11.5);
    till(k, x + 10, y + 7, 21);
    k.put(new CylinderGeometry(3.4, 3.4, 9, 14), '#fbfcfd', x + 122, y + 15, 26); k.put(new CylinderGeometry(1.2, 1.2, 4, 8), '#2a8f9b', x + 122, y + 15, 32);
  },
  'pharmacy-counter'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    counterTop(k, p.box, 19, '#4c9a56', '#eff7ee');
    label3(k, x + w / 2 - 22, f + 1, 44, 14, 2.4, '약국', '#2f7039', 11.5);
    [['#ffffff', 10], ['#f39a3d', 24], ['#4c8fd0', 98], ['#e8606b', 110]].forEach(([c, dx]) => { k.box(x + dx, y + 11, 10, 8, 11, c, { z: 21, r: 0.8 }); k.box(x + dx, y + 19, 10, 0.6, 3, '#fdfdfb', { z: 25, r: 0.1, shade: 0 }); });
  },
  'doctor-desk'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    k.box(x, y, w, d, 3, '#e6d2b2', { z: 16, r: 1.4 }); k.box(x + 2, f - 5, w - 4, 2.4, 14, '#cfb48c', { z: 2, r: 0.8 });
    for (const lx of [x + 2, x + w - 6]) k.box(lx, y + 2, 4, d - 5, 16, '#a88a62', { r: 0.8 });
    k.box(x + 17, y + 12, 6, 5, 6, '#3a4048', { z: 19, r: 0.6 }); k.box(x + 6, y + 11, 28, 3, 17, '#2b3037', { z: 22, r: 1.4 });
    k.box(x + w - 26, y + 14, 16, 12, 1, '#ffffff', { z: 19, r: 0.2 }); k.box(x + w - 24, y + 13, 12, 2, 1.6, '#8b97a3', { z: 20, r: 0.4 });
  },
  'exam-bed'(k, p) {
    const [x, y, w, d] = p.box;
    for (const lx of [x + 4, x + w - 8]) for (const ly of [y + 4, y + d - 8]) k.box(lx, ly, 4, 4, 11, '#aab5be', { r: 0.8 });
    k.box(x, y, w, d, 4, '#dfe7ea', { z: 10, r: 1.4 }); k.box(x + 1, y + 1, w - 2, d - 2, 4, '#a9d9e0', { z: 13.6, r: 2, shade: 0 });
    k.box(x + 4, y + 5, 16, d - 10, 4, '#ffffff', { z: 17, r: 2 }); k.box(x + 44, y + 0.6, w - 45, d - 1, 1.6, '#f3f7f8', { z: 17.2, r: 0.8, shade: 0 });
  },
  'wall-clinic'(k, p) {
    const [x, y, w, d] = p.box;
    k.box(x, y, w, d, p.h - 8, '#cfe2e6', { r: 1.2 }); k.box(x - 1, y, w + 2, d + 1, 2.4, '#2a8f9b', { z: p.h - 8, r: 0.6, shade: 0 });
  },

  // ---- Quán ăn
  'food-counter'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    counterTop(k, p.box, 18, '#a5522f', '#e0b27c');
    label3(k, x + 40, f + 0.8, 50, 13, 2.6, '계산', '#c0392b', 11);
    till(k, x + 12, y + 7, 20);
    k.put(new CylinderGeometry(5, 5, 14, 14), '#9ad0e6', x + 104, y + 15, 25); k.put(new CylinderGeometry(5.3, 5.3, 2, 14), '#4c8fd0', x + 104, y + 15, 31);
    for (let i = 0; i < 3; i++) k.put(new CylinderGeometry(3, 2.6, 6, 12), '#d7dde2', x + 86, y + 9 + i * 7, 22);
  },

  // ---- Chợ
  'stall-fruit'(k, p, o) {
    const [x, y, w, d] = p.box;
    stall(k, p, o, '과일 가게', '#d8473d', ['#e2483d', '#fdf6ea']);
    // Khay trái cây nghiêng về phía người mua: mỗi khay một loại.
    const kinds = [['#d8362f', 4.4], ['#f59331', 3.8], ['#e6cf6a', 4.8], ['#f7d23e', 3.6], ['#8a6b3d', 3.6]];
    kinds.forEach(([c, r], i) => tray(k, x + 6 + i * ((w - 50) / 5), y + 5, (w - 50) / 5 - 4, d - 8, 20, (bx, by, z) => k.put(new SphereGeometry(r, 12, 9), c, bx, by, z)));
    // Cái cân cạnh cô bán hàng.
    k.box(x + w + 3 - 10, y + 6, 20, 16, 5, '#e6ebef', { z: 20, r: 1.4 });
    k.box(x + w + 5 - 10, y + 7, 16, 12, 1.4, '#aeb8c1', { z: 27, r: 0.8 });
    k.box(x + w + 6 - 10, y + 22, 14, 0.8, 3, '#9fe2bf', { z: 21, r: 0.2, shade: 0, glow: true });
  },
  'stall-veg'(k, p, o) {
    const [x, y, w, d] = p.box, sw = (w - 30) / 5;
    stall(k, p, o, '채소 가게', '#3f8f4e', ['#4c9a56', '#fdf6ea']);
    const at = i => x + 28 + i * sw;
    tray(k, at(0), y + 5, sw - 4, d - 8, 20, (bx, by, z) => k.put(new SphereGeometry(4, 10, 8), '#b98d5a', bx, by, z, { s: [1.15, 0.85, 0.9] }));
    tray(k, at(1), y + 5, sw - 4, d - 8, 20, (bx, by, z) => { k.put(new SphereGeometry(4.2, 12, 8), '#d9924a', bx, by, z); });
    tray(k, at(2), y + 5, sw - 4, d - 8, 20, (bx, by, z) => { k.put(new CylinderGeometry(2.6, 0.7, 13, 8), '#ef7f2e', bx, by, z, { rot: [1.2, 0, 0] }); });
    tray(k, at(3), y + 5, sw - 4, d - 8, 20, (bx, by, z) => k.put(new CylinderGeometry(1.9, 1.9, 15, 8), '#4f9a4a', bx, by, z, { rot: [1.35, 0, 0] }));
    tray(k, at(4), y + 5, sw - 4, d - 8, 20, (bx, by, z) => k.put(new SphereGeometry(4.2, 12, 9), '#dd3b32', bx, by, z, { s: [1, 0.86, 1] }));
  },
  'stall-food'(k, p, o) {
    const [x, y, w, d] = p.box;
    stall(k, p, o, '이모네 분식', '#e07b2a', ['#f0a43c', '#fdf6ea']);
    // Chảo bánh gạo cay, chảo bánh hotteok, nồi chả cá xiên.
    k.box(x + 10, y + 6, 60, 24, 4, '#3a4048', { z: 21, r: 1.4 });
    k.box(x + 13, y + 9, 54, 18, 1.4, '#c93a22', { z: 24.6, r: 0.6, shade: 0 });
    for (let i = 0; i < 16; i++) k.put(new CylinderGeometry(1.5, 1.5, 9, 8), i % 5 ? '#f0603a' : '#f7e2c8', x + 18 + (i % 8) * 6.2, y + 13 + (i >> 3) * 8, 27, { rot: [Math.PI / 2, 0, rnd(i) * 2] });
    k.box(x + 118, y + 6, 26, 24, 3, '#2f343b', { z: 21, r: 1.2 });
    for (let i = 0; i < 4; i++) k.put(new CylinderGeometry(4.6, 4.6, 1.8, 16), '#d99a4e', x + 125 + (i % 2) * 12, y + 12 + (i >> 1) * 11, 25);
    k.box(x + 150, y + 6, 30, 24, 8, '#aeb7bf', { z: 21, r: 1.4 });
    k.box(x + 153, y + 9, 24, 18, 0.8, '#e2b877', { z: 28.6, r: 0.4, shade: 0 });
    for (let i = 0; i < 5; i++) k.put(new CylinderGeometry(0.6, 0.6, 18, 5), '#e9d3a6', x + 157 + i * 4.4, y + 16 + (i % 2) * 5, 34, { rot: [0.25, 0, 0] });
  },
  crate(k, p, { snow }) {
    const [x, y, w, d] = p.box;
    for (const z of [0, 12]) {
      k.box(x + z / 4, y + 1, w - z / 2, d - 2, 11, z ? '#c99a62' : '#b98a55', { z, r: 1 });
      for (const s of [3, 7]) k.box(x + z / 4 - 0.4, y + d - 1.6, w - z / 2 + 0.8, 1, 1, '#8d6438', { z: z + s, r: 0.2, shade: 0 });
    }
    if (snow) k.box(x + 2, y, w - 4, d - 1, 2.4, SNOW, { z: 22.6, r: 1.2, shade: 0 });
    else for (let i = 0; i < 8; i++) k.put(new IcosahedronGeometry(4.6, 1), i % 3 ? '#6fae55' : '#8cc46a', x + 9 + (i % 4) * 9.4, y + 9 + (i >> 2) * 11, 25);
  },
  handcart(k, p, { snow }) {
    const [x, y, w, d] = p.box;
    k.box(x + 6, y + 2, w - 12, d - 4, 3, '#4f7cac', { z: 9, r: 1 });
    for (const wx of [16, w - 18]) for (const wy of [2, d - 2]) k.put(new CylinderGeometry(5.6, 5.6, 2.6, 14), '#2b3037', x + wx, y + wy, 4.4, { rot: [Math.PI / 2, 0, 0] });
    for (const wy of [4, d - 5]) k.put(new CylinderGeometry(0.9, 0.9, 30, 6), '#8d99a4', x + 3, y + wy, 20, { rot: [0, 0, 0.35] });
    k.box(x + 20, y + 5, 24, 20, 12, '#d8b27a', { z: 12, r: 1 }); k.box(x + 47, y + 5, 22, 20, 9, '#c99a62', { z: 12, r: 1 });
    k.box(x + 24, y + 7, 18, 16, 9, '#e0bd88', { z: 24, r: 1 });
    if (snow) k.box(x + 22, y + 6, 21, 17, 2, SNOW, { z: 33, r: 1, shade: 0 });
  },
  'market-sign'(k, p, { snow }) {
    const [x, y, w, d] = p.box;
    for (const px of [x + 5, x + w - 8]) k.box(px, y + 1, 3, 3, 56, '#7a4e2d', { r: 0.6 });
    k.box(x, y, w, d - 3, 29, p.color || '#c0392b', { z: 26, r: 1.6 });
    k.box(x - 2, y - 1, w + 4, d, 3, snow ? SNOW : new Color(p.color || '#c0392b').multiplyScalar(0.7), { z: 54.4, r: 1, shade: 0 });
    label3(k, x + 3, y + d - 2.6, w - 6, 23, 29, p.text || '행복시장', '#fff3d6', 14, p.color || '#b23222');
  },

  // ---- Sông Hàn
  railing(k, p, { snow }) {
    const [x, y, w] = p.box;
    for (let i = 0; i <= w / 20 + 10; i++) k.box(x - 100 + i * 20, y + 3, 2, 2, p.h, '#aeb9c3', { r: 0.4 });
    for (const z of [5, p.h - 2]) k.box(x - 100, y + 2.6, w + 200, 2.8, 2, snow && z > 6 ? SNOW : '#e9eef2', { z, r: 0.5, shade: 0 });
  },
  'stall-ramen'(k, p, o) {
    const [x, y, w] = p.box;
    stall(k, p, o, '한강 편의점', '#2c6e9b', ['#2c6e9b', '#fdf6ea']);
    // Mì bát xếp hai bên, trứng, ấm nước; chừa giữa cho người bán.
    ['#e2483d', '#f39a3d', '#f7cf4d', '#3fae7a'].forEach((c, i) => {
      for (let r = 0; r < 2; r++) for (const z of [20, 29]) {
        const cx = x + 82 + i * 16, cy = y + 11 + r * 13;
        k.put(new CylinderGeometry(6, 4.8, 11, 14), c, cx, cy, z + 4); k.put(new CylinderGeometry(6.2, 6.2, 1.2, 14), '#fbf6ea', cx, cy, z + 8.2);
      }
    });
    k.box(x + 8, y + 10, 26, 18, 3, '#d8b27a', { z: 20, r: 0.8 });
    for (let i = 0; i < 6; i++) k.put(new SphereGeometry(3.2, 10, 8), '#f1d9bd', x + 13 + (i % 3) * 8, y + 14 + (i > 2 ? 9 : 0), 25, { s: [1, 1.25, 1] });
    k.box(x + w - 80, y + 36.4, 66, 0.8, 12, '#ffcf33', { z: 4, r: 0.4, shade: 0 });
  },
  'ramen-machine'(k, p, { snow }) {
    const [x, y, w, d] = p.box;
    k.box(x, y, w, d, 20, '#c9d2d9', { r: 1.6 });
    k.box(x, y, w, 9, p.h, '#dfe5ea', { r: 1.6 });
    k.box(x - 2, y - 2, w + 4, 16, 3, snow ? SNOW : '#c0392b', { z: p.h - 1, r: 1, shade: 0 });
    for (let i = 0; i < 2; i++) {
      const cx = x + 17 + i * 32;
      k.box(cx - 12, y + 9, 24, 1.4, 12, '#2b3037', { z: 25, r: 0.6, shade: 0 });
      k.box(cx - 2, y + 10, 11, 1.2, 6, '#9fe2bf', { z: 28, r: 0.2, shade: 0, glow: true });
      k.put(new SphereGeometry(1.8, 8, 6), '#e2483d', cx - 7, y + 10.8, 31);
      k.put(new CylinderGeometry(8, 6.4, 7, 16), '#e8c34a', cx, y + 19, 23); k.put(new CylinderGeometry(7, 7, 1, 16), '#e07b3a', cx, y + 19, 26);
    }
    label3(k, x + 12, y + d + 0.6, w - 24, 13, 3, '라면', '#fff', 10.5, '#c0392b');
  },
  'picnic-table'(k, p, { snow }) {
    const [x, y, w, d] = p.box, wood = '#d8a46c';
    for (const by of [y, y + d - 8]) { k.box(x + 4, by, w - 8, 8, 3, snow ? SNOW : '#b98a55', { z: 9, r: 1, shade: 0 }); for (const lx of [10, w - 14]) k.box(x + lx, by + 2, 4, 4, 9, '#7a5a3a', { r: 0.6 }); }
    for (const lx of [12, w - 18]) k.box(x + lx, y + d / 2 - 3, 6, 6, 18, '#7a5a3a', { r: 0.8 });
    for (let i = 0; i < 3; i++) k.box(x, y + 9 + i * 6.2, w, 5.6, 3, wood, { z: p.h - 3, r: 0.8, shade: 0 });
    if (snow) k.box(x + 3, y + 10, w - 6, 16, 2, SNOW, { z: p.h - 0.4, r: 1, shade: 0 });
  },
  bike(k, p) {
    const [x, y, , d] = p.box, cy = y + d / 2, bar = (x1, z1, x2, z2, c, r = 1.2) => {
      const dx = x2 - x1, dz = (z2 - z1) * R;
      k.put(new CylinderGeometry(r, r, Math.hypot(dx, dz), 8), c, (x1 + x2) / 2, cy, (z1 + z2) / 2, { rot: [0, 0, Math.atan2(-dx, dz)] });
    };
    const one = (ox, c) => {
      for (const wx of [12, 46]) {
        k.put(new TorusGeometry(9.5, 1.3, 8, 22), '#2b3037', x + ox + wx, cy, 8);
        for (let i = 0; i < 3; i++) k.put(new CylinderGeometry(0.3, 0.3, 18, 4), '#c3ccd4', x + ox + wx, cy, 8, { rot: [0, 0, i * Math.PI / 3] });
      }
      const X = x + ox;
      bar(X + 12, 8, X + 22, 20, c); bar(X + 22, 20, X + 41, 20, c); bar(X + 41, 20, X + 28, 8, c); bar(X + 28, 8, X + 12, 8, c); bar(X + 28, 8, X + 21, 23, c); bar(X + 46, 8, X + 40, 26, c);
      k.box(X + 16, cy - 2.4, 11, 4.8, 2, '#3a2f2a', { z: 23, r: 0.8 }); k.box(X + 38, cy - 6, 3, 12, 1.6, '#3a2f2a', { z: 26, r: 0.5 });
    };
    one(0, '#2f9e77'); one(62, '#e2704a');
  },

  // ---- Rạp phim
  'ticket-counter'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    counterTop(k, p.box, 19, '#4a2f6b', '#efe6f7');
    label3(k, x + 40, f + 0.8, 64, 13.6, 2.8, '매표소', '#ffcf33', 11, '#3a2457');
    till(k, x + 14, y + 8, 21); till(k, x + 104, y + 8, 21);
  },
  'snack-counter'(k, p) {
    const [x, y, w, d] = p.box, f = y + d;
    counterTop(k, p.box, 19, '#b8332b', '#fbeedd');
    for (let i = 0; i < Math.floor(w / 14); i += 2) k.box(x + i * 14, f + 0.4, 14, 0.8, 16, '#fbeedd', { r: 0.2, shade: 0 });
    label3(k, x + 34, f + 1.8, 56, 13.6, 2.8, '매점', '#ffcf33', 11, '#7a1f18');
    till(k, x + 88, y + 8, 21);
    // Máy bỏng ngô: tủ kính có đèn, đầy bỏng.
    k.box(x + 6, y + 6, 32, 20, 5, '#d8362f', { z: 21, r: 1 });
    k.box(x + 7, y + 7, 30, 17, 20, '#fff1c4', { z: 26, r: 1, glow: true });
    k.box(x + 5, y + 5, 34, 21, 6, '#d8362f', { z: 45, r: 1.6 });
    for (let i = 0; i < 22; i++) k.put(new IcosahedronGeometry(2.3, 0), i % 3 ? '#fff6d8' : '#f7dc8a', x + 10 + (i % 8) * 3.5, y + 24.6 + (i % 2), 28 + Math.floor(i / 8) * 3.2);
    for (let i = 0; i < 2; i++) { k.put(new CylinderGeometry(4.4, 3.4, 10, 12), '#e2483d', x + 50 + i * 12, y + 20, 26); k.put(new SphereGeometry(4.4, 10, 8), '#fff3cf', x + 50 + i * 12, y + 20, 31, { s: [1, 0.6, 1] }); }
  },
  sofa(k, p) {
    const [x, y, w, d] = p.box, c = '#b0483f';
    k.box(x, y, w, 9, 24, c, { r: 3 });
    for (const sx of [x, x + w - 9]) k.box(sx, y + 2, 9, d - 2, 16, c, { r: 3 });
    for (let i = 0; i < 2; i++) k.box(x + 9 + i * ((w - 18) / 2), y + 8, (w - 18) / 2 - 0.6, d - 9, 11, '#c65b50', { r: 3 });
  },
  poster(k, p) {
    const [x, y, w, d] = p.box;
    k.box(x + 4, y + 2, w - 8, d - 4, 4, '#3a4048', { r: 1 });
    k.box(x, y + d / 2 - 2, w, 4, 68, '#2b2438', { z: 3, r: 1.4 });
    k.panel(x + 3, y + d / 2 + 2.4, w - 6, 60, 7, posterArt, { res: 5 });
  },
};
