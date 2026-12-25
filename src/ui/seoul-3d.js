// "Một năm ở Seoul", bản vẽ 3D (three.js, tải lười khi mở Seoul). Chỉ lo phần hình: luật chơi, va chạm, vùng chạm
// vẫn tính trên bản đồ phẳng của src/lib/town.js. Nơi chưa dựng 3D (không có trong PLACES_3D), máy không có WebGL
// hoặc mất WebGL giữa chừng thì src/views/seoul.js vẽ bằng SVG (seoul-art.js) như cũ.
//
// Camera trực giao nghiêng 45°: điểm bản đồ (x, y) cao h đặt ở thế giới (x, h·√2, y·√2) thì hiện đúng ở (x, y − h)
// trên khung nhìn, y như bản SVG. Nhờ vậy chạm, bong bóng lời nói, dấu 💬 không phải tính lại.
import {
  AmbientLight, BoxGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight,
  Euler, Float32BufferAttribute, Group, HemisphereLight, IcosahedronGeometry, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, OrthographicCamera, PCFShadowMap, PlaneGeometry, Quaternion, RepeatWrapping, Scene, SphereGeometry,
  SRGBColorSpace, TorusGeometry, Vector3, WebGLRenderer, AdditiveBlending,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CAR_SCALE, DECOR } from '../lib/town.js';
import { PEOPLE, SKIN } from './seoul-art.js';

const R = Math.SQRT2;
const FONT = '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif';

// ---- Hình khối: mọi khối tĩnh gộp thành một lưới (màu nằm ở đỉnh) để điện thoại vẽ nhanh

const paint = (geo, color, shade = 0) => {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const c = new Color(color), n = g.attributes.position.count, out = new Float32Array(n * 3);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox, tall = max.y - min.y || 1;
  // Chân khối sẫm hơn đỉnh một chút: giả bóng tiếp xúc.
  for (let i = 0; i < n; i++) {
    const k = 1 - shade * (1 - (g.attributes.position.getY(i) - min.y) / tall);
    out[i * 3] = c.r * k; out[i * 3 + 1] = c.g * k; out[i * 3 + 2] = c.b * k;
  }
  g.setAttribute('color', new Float32BufferAttribute(out, 3));
  return g;
};
const place = (geo, [x, y, z], [rx, ry, rz] = [0, 0, 0], s = 1) => geo.applyMatrix4(new Matrix4().compose(
  new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s)));

const rounded = (w, h, d, r) => {
  const k = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  return k < 0.4 ? new BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, 2, k);
};

function canvasTexture(w, h, draw, res = 4) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * res); c.height = Math.ceil(h * res);
  const g = c.getContext('2d');
  g.scale(res, res);
  draw(g, w, h);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const write = (g, text, x, y, size, color, weight = 800) => {
  g.font = `${weight} ${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
  g.fillText(text, x, y);
};

/** Bộ dựng một nơi. Toạ độ theo bản đồ: (x, y) trên sàn, z và h là chiều cao trên màn hình. */
function kit(night) {
  const group = new Group(), solid = [], lit = [];
  const mesh = (geo, mat, shadow = true) => {
    const m = new Mesh(geo, mat);
    m.castShadow = shadow; m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const k = {
    group, mesh,
    box(x, y, w, d, h, color, { z = 0, r = 2, shade = 0.12, glow = false, rot } = {}) {
      const g = paint(rounded(w, h * R, d * R, r), color, shade);
      (glow ? lit : solid).push(place(g, [x + w / 2, (z + h / 2) * R, (y + d / 2) * R], rot));
    },
    /** Khối bất kỳ (cỡ thật), tâm ở (x, y) cao z. */
    put(geo, color, x, y, z, { rot, s, shade = 0, glow = false } = {}) {
      (glow ? lit : solid).push(place(paint(geo, color, shade), [x, z * R, y * R], rot, s));
    },
    /** Tấm có chữ hoặc hoa văn, đứng thẳng, quay ra phía người xem. */
    panel(x, y, w, h, z, draw, { glow = 0.9, res } = {}) {
      const t = canvasTexture(w, h, draw, res);
      const m = new MeshLambertMaterial({ map: t, emissiveMap: t, emissive: '#fff', transparent: true });
      night.push(n => { m.emissiveIntensity = 0.3 + n * (glow - 0.3); });
      const p = mesh(new PlaneGeometry(w, h * R), m, false);
      p.position.set(x + w / 2, (z + h / 2) * R, y * R);
    },
    /** Mặt sàn phẳng, hoa văn lặp theo toạ độ bản đồ (các mảnh kề nhau khớp vân). */
    floor(x, y, w, d, tex, size, z = 0) {
      const g = new PlaneGeometry(w, d * R), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / size, -(y + (1 - uv.getY(i)) * d) / size);
      const m = mesh(g, tex, false);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x + w / 2, z * R, (y + d / 2) * R);
    },
    /** Quầng sáng đèn đường trên sàn, chỉ thấy khi trời tối. */
    pool(x, y, r, color = '#ffc774') {
      const m = new MeshBasicMaterial({ map: glowTexture(), color, transparent: true, blending: AdditiveBlending, depthWrite: false });
      const c = new Mesh(new CircleGeometry(r, 32), m);
      c.rotation.x = -Math.PI / 2;
      c.position.set(x, 1.2, y * R);
      night.push(n => { m.opacity = n * 0.55; c.visible = n > 0.02; });
      group.add(c);
    },
    done() {
      const solidMat = new MeshLambertMaterial({ vertexColors: true });
      const litMat = new MeshLambertMaterial({ vertexColors: true, emissive: '#ffb75e' });
      night.push(n => { litMat.emissiveIntensity = n * 0.95; });
      if (solid.length) mesh(mergeGeometries(solid), solidMat);
      if (lit.length) mesh(mergeGeometries(lit), litMat, false);
      return group;
    },
  };
  return k;
}
let glowTex = null;
const glowTexture = () => (glowTex ??= canvasTexture(64, 64, g => {
  const a = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  a.addColorStop(0, '#fff'); a.addColorStop(0.45, 'rgba(255,255,255,.45)'); a.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = a; g.fillRect(0, 0, 64, 64);
}, 1));

// ---- Bảng màu theo mùa

const SEASONS = {
  spring: { pave: '#e4dac9', grout: '#cdbfa9', road: '#6a7079', leaf: ['#f6bccb', '#f3a9bd', '#fbd3dc'], hedge: '#7fae62', far: '#d9cfc6' },
  summer: { pave: '#dcd8c6', grout: '#c3beaa', road: '#666d75', leaf: ['#5fa858', '#4b9550', '#7bbb66'], hedge: '#4f9150', far: '#cfd6cf' },
  autumn: { pave: '#e0d0b8', grout: '#c8b496', road: '#6b6c70', leaf: ['#e69a45', '#d9793a', '#f0b858'], hedge: '#a8964c', far: '#dccbb8' },
  winter: { pave: '#d9dfe6', grout: '#cdd2d6', road: '#727a83', leaf: ['#ffffff', '#eef4f8', '#ffffff'], hedge: '#6d9076', far: '#d5dce3' },
};
const SNOW = '#fbfdff';
const seasonOf = s => SEASONS[s] || SEASONS.spring;

// Số giả ngẫu nhiên cố định theo vị trí, để mỗi lần mở cảnh giống hệt nhau.
const rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- Đồ vật ngoài phố

function tree(k, x, y, season) {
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
    k.put(new IcosahedronGeometry(r, 2), leaf[c], x + dx, y + dy, z, { shade: 0.16, s: [1, 0.92, 1] });
  }
  if (season !== 'summer') for (let i = 0; i < 12; i++) {
    k.put(new CircleGeometry(1.7, 5), leaf[i % 3], x + (rnd(x + i) - 0.5) * 66, y + (rnd(x * 2 + i) - 0.35) * 40, 0.4 + i * 0.02, { rot: [-Math.PI / 2, 0, i] });
  }
}

function lamp(k, x, y, side = 1) {
  const pole = '#4c5763';
  k.put(new CylinderGeometry(1.5, 2.3, 118, 8), pole, x, y, 41);
  k.put(new CylinderGeometry(4, 5, 8, 10), pole, x, y, 2);
  k.box(x + (side > 0 ? 0 : -20), y - 1, 20, 2, 2, pole, { z: 82, r: 0.6 });
  k.box(x + (side > 0 ? 10 : -23), y - 2.5, 13, 5, 2.4, '#fff3d6', { z: 79.4, r: 1, glow: true });
  k.pool(x + 16 * side, y + 4, 62);
}

function car(k, x, y, { body, taxi = false, long = 74, right = true }) {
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
function awning(k, x, y, w, z, colors) {
  const n = Math.round(w / 13), sw = w / n;
  for (let i = 0; i < n; i++) k.box(x + i * sw, y - 2, sw + 0.1, 13, 1.6, colors[i % 2], { z, r: 0.3, shade: 0, rot: [0.62, 0, 0] });
}

/** Toà nhà: thân, bệ, lan can mái, cửa kính ở `door`, dãy cửa sổ, biển hiệu; `roof(k, x, y, w, d, h)` bày đồ trên mái. */
function building(k, [x, y, w, d], h, o, snow) {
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
const flowers = (k, x, y, w, z, snow) => {
  k.box(x, y, w, 4.5, 5, '#8d5a3a', { z, r: 1 });
  for (let i = 0; i * 6 < w - 4; i++) k.put(new IcosahedronGeometry(3.4, 1), snow ? '#6f9a72' : ['#e8606b', '#f4b63f', '#f08aa8', '#6fa95c'][i % 4], x + 4 + i * 6, y + 2.6, z + 6);
};
const acUnit = (k, x, y, z, snow) => {
  k.box(x, y, 24, 13, 13, '#dfe4e8', { z, r: 1.6 });
  k.put(new CylinderGeometry(6.2, 6.2, 1, 18), '#6d7883', x + 9, y + 13.2, z + 6.6, { rot: [Math.PI / 2, 0, 0] });
  k.put(new CylinderGeometry(2, 2, 1.4, 10), '#cfd6dc', x + 9, y + 13.3, z + 6.6, { rot: [Math.PI / 2, 0, 0] });
  if (snow) k.box(x - 0.6, y - 0.4, 25, 14, 2.6, SNOW, { z: z + 12.4, r: 1.6, shade: 0 });
};

/** Cách dựng từng loại đồ vật của MAP (theo `kind`). */
const BUILD = {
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
    const [x, y, w, d] = p.box, wood = '#c98c58';
    for (let i = 0; i < 3; i++) k.box(x, y + 2 + i * 6.6, w, 5.6, 2.6, wood, { z: 12, r: 0.8, shade: 0 });
    for (let i = 0; i < 2; i++) k.box(x, y + 0.4, w, 2, 5, wood, { z: 18 + i * 6.6, r: 0.8, shade: 0 });
    for (const lx of [8, w / 2 - 2, w - 12]) { k.box(x + lx, y + 1, 4, d - 3, 12, '#4c5763', { r: 1 }); k.box(x + lx, y, 4, 2, 30, '#4c5763', { r: 0.8 }); }
    if (snow) k.box(x + 1, y + 2, w - 2, 9, 2, SNOW, { z: 14.2, r: 1.2, shade: 0 });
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
    for (let i = 0; i < 8; i++) {
      k.box(x + 10, y + i * 8.4, w - 20, 8.6, 60, new Color('#c9d0d6').multiplyScalar(1 - i * 0.075), { z: -60 - i * 5, r: 0.3, shade: 0 });
      k.box(x + 10, y + i * 8.4 + 7, w - 20, 1.4, 0.5, '#f2c230', { z: -i * 5, r: 0, shade: 0 });
    }
    for (const b of [[x, y, 10, d], [x + w - 10, y, 10, d], [x, y + d - 11, w, 11]]) {
      k.box(b[0], b[1], b[2], b[3], p.h - 4, stone, { r: 1.6 });
      k.box(b[0] - 1.4, b[1] - 1, b[2] + 2.8, b[3] + 2, 4, snow ? SNOW : '#b9c3cb', { z: p.h - 4, r: 1.6, shade: 0 });
    }
    k.panel(x + w / 2 - 46, y + d + 0.4, 92, 20, 5, (g, w2, h2) => {
      g.fillStyle = '#2e7d4f'; g.beginPath(); g.roundRect(0, 0, w2, h2, 4); g.fill();
      write(g, `${p.sign || '강남역'} · Gangnam`, w2 / 2, h2 / 2 + 0.5, 9.5, '#fff', 700);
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
};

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

const PLACES_3D = {
  pho(k, map, o) {
    const c = seasonOf(o.season), { snow } = o, W = map.w, stone = paving(c);
    // Vỉa hè hai bên, lòng đường thấp hơn, chừa lỗ cầu thang ga [530..670, 480..549].
    k.floor(-60, -420, W + 120, 720, stone, 80);
    k.floor(-60, 420, W + 120, 60, stone, 80);
    k.floor(-60, 480, 590, 69, stone, 80);
    k.floor(670, 480, 110, 69, stone, 80);
    k.floor(-60, 549, W + 120, 420, stone, 80);
    k.floor(-60, 298, W + 120, 124, asphalt(c), 64, -2.5);
    for (const y of [296, 420]) k.box(-60, y, W + 120, 4, 3.4, '#b4bac0', { z: -2.9, r: 0.8, shade: 0 });
    for (let x = -40; x < W + 60; x += 40) if (x < 292 || x > 400) k.box(x, 358, 22, 3, 0.5, '#f6f3e6', { z: -2.5, r: 0, shade: 0 });
    for (let i = 0; i < 10; i++) k.box(324, 303 + i * 11.8, 72, 6.6, 0.5, '#fbfaf4', { z: -2.5, r: 0, shade: 0 });
    for (const x of [306, 410]) k.box(x, 302, 3.4, 114, 0.5, '#fbfaf4', { z: -2.5, r: 0, shade: 0 });
    for (const y of [288, 424]) for (let i = 0; i < 8; i++) k.box(325 + i * 9, y, 8, 7, 0.6, '#f0b93a', { r: 0.3, shade: 0 });
    // Dãy nhà phía sau, lấp phần trên khung hình.
    for (let i = 0; i < 11; i++) {
      const bx = -50 + i * 76, h = 70 + rnd(i) * 95, by = -128 + rnd(i + 9) * 34;
      k.box(bx, by, 68, 74, h, new Color(c.far).multiplyScalar(0.88 + rnd(i + 3) * 0.18), { r: 3, shade: 0.2 });
      k.box(bx - 1.4, by - 1, 71, 76, 5, snow ? SNOW : '#a9b2ba', { z: h - 1, r: 1.6, shade: 0 });
      for (let r = 0; r * 26 < h - 34; r++) for (let j = 0; j < 3; j++) k.box(bx + 9 + j * 19, by + 74, 12, 1.4, 14, '#b4ccd9', { z: h - 24 - r * 26, r: 0.4, shade: 0, glow: rnd(i * 9 + r * 3 + j) > 0.45 });
    }
    // Ngõ giữa các toà nhà: thùng rác, hàng rào, bụi cây.
    const decor = kind => DECOR.pho.filter(t => t.kind === kind);
    for (const { x } of decor('bin')) {
      k.box(x, 150, 22, 4, 30, '#c79a6c', { r: 1 });
      k.box(x + 3, 172, 13, 11, 17, x < 300 ? '#3f8f63' : '#e0a33b', { r: 2 });
      k.box(x + 2, 171, 15, 13, 3, snow ? SNOW : '#38424c', { z: 16, r: 1.4, shade: 0 });
    }
    for (const x of [4, 703]) k.put(new IcosahedronGeometry(9, 1), c.hedge, x + 5, 180, 7, { shade: 0.2 });
    // Đèn đường, đèn qua đường, xe đỗ sát lề (đều nằm ngoài chỗ đi được).
    for (const t of decor('lamp')) lamp(k, t.x, t.y, t.side);
    k.put(new CylinderGeometry(1.8, 2.2, 104, 8), '#4c5763', 414, 304, 36);
    k.box(408, 303, 12, 7, 23, '#2d343c', { z: 60, r: 2, shade: 0 });
    k.put(new SphereGeometry(3.6, 12, 10), '#5a2c2c', 414, 310, 77, { s: [1, 1, 0.5] });
    const go = new Mesh(new CircleGeometry(3.6, 16), new MeshBasicMaterial({ color: '#46e08a' }));
    go.position.set(414, 66 * R, 313 * R);
    k.group.add(go);
    for (const t of [...decor('taxi'), ...decor('car')]) car(k, t.x, t.y, t);
    // Bờ rào cây phía dưới.
    for (let i = 0; i < 40; i++) {
      const r = 13 + rnd(i) * 6, x = -30 + i * 20;
      k.put(new IcosahedronGeometry(r, 1), new Color(c.hedge).multiplyScalar(0.9 + rnd(i + 40) * 0.2), x, 612 + rnd(i + 7) * 8, 7, { shade: 0.25 });
      if (snow && i % 2) k.put(new SphereGeometry(r * 0.72, 10, 6), SNOW, x, 612, 16, { s: [1.1, 0.45, 1] });
    }
    if (snow) for (let i = 0; i < 26; i++) {
      const x = -20 + i * 30;
      if (x > 296 && x < 420) continue;
      k.put(new SphereGeometry(10 + rnd(i) * 7, 12, 8), SNOW, x, i % 2 ? 299 : 421, -1, { s: [1.7, 0.3, 0.55] });
    }
  },
};

/** Nơi đã có bản 3D. */
export const has3d = loc => Object.hasOwn(PLACES_3D, loc);
/** Loại đồ vật đã có cách dựng (test kiểm tra nơi 3D không thiếu loại nào). */
export const KINDS_3D = Object.keys(BUILD);

// ---- Nhân vật

const FACE = { bt: 0, vui: 1, ngac: 2 };
/** Dựng một người từ bộ mô tả trong PEOPLE; trả về nhóm có tay chân cử động được (`pose`). */
function figure(p, mood, mat) {
  const skin = SKIN[p.skin] || SKIN[0], root = new Group(), body = new Group();
  root.add(body);
  const piece = (parts, parent = body, pivot = [0, 0, 0]) => {
    const m = new Mesh(mergeGeometries(parts), mat);
    m.position.set(...pivot); m.castShadow = true;
    parent.add(m);
    return m;
  };
  const g = (geo, color, pos, rot, s, shade = 0) => place(paint(geo, color, shade), pos, rot, s);
  const has = e => p.extra?.includes(e);
  const coat = has('cardigan') ? p.accent : p.top, legs = p.legs || '#3d4450';

  const leg = x => piece([
    g(new CapsuleGeometry(4.9, 13, 4, 12), legs, [0, -10, 0]),
    g(rounded(9.6, 6, 14, 2.6), '#2c2f36', [0, -20, 2]),
  ], body, [x, 23, 0]);
  const legL = leg(-5.6), legR = leg(5.6);

  const torso = [
    g(new CylinderGeometry(9.6, 13, 25, 20), coat, [0, 34, 0], [0, 0, 0], [1, 1, 0.82], 0.12),
    g(new SphereGeometry(9.7, 20, 10), coat, [0, 46, 0], [0, 0, 0], [1, 0.45, 0.82]),
    g(new CylinderGeometry(4, 4.4, 6, 12), skin, [0, 50, 0]),
  ];
  if (has('cardigan')) torso.push(g(rounded(6.4, 24, 3, 1), p.top, [0, 35, 9.4], [-0.1, 0, 0]));
  if (has('ca-vat')) torso.push(g(rounded(8, 7, 3, 1), '#fff', [0, 45, 7.4], [-0.35, 0, 0]), g(rounded(3.6, 17, 2, 0.8), p.accent, [0, 37, 9.8], [-0.12, 0, 0]));
  if (has('tap-de')) torso.push(g(rounded(17, 21, 4, 1.8), p.apron, [0, 31, 9.4], [-0.12, 0, 0]));
  if (has('the')) for (const s of [-1, 1]) torso.push(g(new BoxGeometry(1.2, 13, 1), p.accent, [s * 3, 42, 9.4], [-0.14, 0, s * 0.36]));
  if (has('the')) torso.push(g(rounded(6, 7.4, 1.6, 0.7), '#fff', [0, 33.5, 11.2], [-0.1, 0, 0]), g(new BoxGeometry(3.6, 2, 0.6), p.accent, [0, 34.6, 12.2], [-0.1, 0, 0]));
  piece(torso);

  const arm = s => piece([
    g(new CapsuleGeometry(3.9, 13, 4, 10), coat, [0, -8, 0], [0, 0, 0]),
    g(new SphereGeometry(3.7, 12, 10), skin, [0, -18, 0]),
  ], body, [s * 12, 45, 0]);
  const armL = arm(-1), armR = arm(1);
  armL.rotation.z = -0.2; armR.rotation.z = 0.2;

  // Đầu to kiểu mô hình đồ chơi, hơi ngửa để nhìn từ trên vẫn thấy mặt.
  const r = 15, on = (az, el, k = 1) => [Math.sin(az) * Math.cos(el) * r * k, Math.sin(el) * r * k, Math.cos(az) * Math.cos(el) * r * k];
  const head = [g(new SphereGeometry(r, 28, 20), skin, [0, 0, 0])];
  for (const s of [-1, 1]) {
    head.push(g(new SphereGeometry(3, 10, 8), skin, [s * 14.6, -1, 0]));
    head.push(g(new SphereGeometry(2.6, 10, 8), '#f0908a', on(s * 0.62, -0.24, 0.985), [0, s * 0.62, 0], [1.1, 0.7, 0.25]));
    // Vui thì mắt cười cong lên, bình thường mắt tròn.
    head.push(FACE[mood] === 1
      ? g(new TorusGeometry(2.2, 0.75, 6, 12, Math.PI), '#2a2322', on(s * 0.37, 0, 1.01), [0, s * 0.37, 0])
      : g(new SphereGeometry(2.1, 12, 10), '#2a2322', on(s * 0.37, 0.02, 0.985), [0, s * 0.37, 0], [0.85, FACE[mood] === 2 ? 1.4 : 1.2, 0.45]));
    if (FACE[mood] !== 1) head.push(g(new SphereGeometry(0.6, 6, 6), '#fff', on(s * 0.37 + 0.04, 0.1, 1.045), [0, 0, 0]));
    if (has('kinh')) head.push(g(new TorusGeometry(3.7, 0.55, 6, 20), '#33302e', on(s * 0.37, 0.02, 1.08), [0, s * 0.3, 0]));
  }
  if (has('kinh')) head.push(g(new BoxGeometry(3.4, 0.9, 0.9), '#33302e', [0, 0.6, 16.4]));
  head.push(FACE[mood] === 2
    ? g(new SphereGeometry(1.9, 10, 8), '#8d3b3b', on(0, -0.36, 0.985), [0, 0, 0], [1, 1.2, 0.5])
    : g(new TorusGeometry(FACE[mood] ? 3.1 : 2.2, 0.65, 6, 14, Math.PI), '#9a4040', on(0, FACE[mood] ? -0.27 : -0.3, 1.0), [0.3, 0, Math.PI]));
  const hc = p.hairColor;
  const cap = (tilt, k = 1.075) => g(new SphereGeometry(r * k, 28, 16, 0, Math.PI * 2, 0, 1.72), hc, [0, 0.4, -0.8], [tilt, 0, 0]);
  if (p.hair === 'dai') head.push(cap(-0.62), g(new SphereGeometry(r, 20, 14), hc, [0, -8, -6.5], [0, 0, 0], [1.02, 1.12, 0.62]), g(new SphereGeometry(8, 14, 10), hc, [-6, 9.6, 8.4], [0.5, 0, 0.5], [1.15, 0.55, 0.62]));
  else if (p.hair === 'bui') head.push(cap(-0.66), g(new SphereGeometry(6.6, 16, 12), hc, [0, 15.5, -6]));
  else if (p.hair === 'hoi') head.push(cap(-0.95), g(new SphereGeometry(8, 14, 10), hc, [5, 11.6, 5], [0.2, 0, -0.3], [1.2, 0.42, 0.8]));
  else if (p.hair === 'xoan') { head.push(cap(-0.66)); for (let i = 0; i < 16; i++) head.push(g(new SphereGeometry(4.7, 10, 8), hc, [Math.cos(i * 2.4) * (4 + (i % 4) * 3.3), 13 - (i % 4) * 2, Math.sin(i * 2.4) * (4 + (i % 4) * 3) - 2.6])); }
  else head.push(cap(-0.7), g(new SphereGeometry(8.4, 14, 10), hc, [4, 10.6, 8], [0.45, 0, -0.35], [1.25, 0.5, 0.6]));
  if (has('mu')) head.push(g(new SphereGeometry(r * 1.13, 24, 12, 0, Math.PI * 2, 0, 1.25), p.apron || p.accent || p.top, [0, 1.6, -0.6], [-0.28, 0, 0]), g(new CylinderGeometry(10, 10, 1.6, 20), p.apron || p.accent || p.top, [0, 8, 12], [0.1, 0, 0], [1, 1, 0.8]));
  if (has('khan')) head.push(g(new SphereGeometry(r * 1.12, 24, 12, 0, Math.PI * 2, 0, 1.3), p.apron || p.accent, [0, 1, -1], [-0.5, 0, 0]));
  piece(head, body, [0, 64, 0]).rotation.x = -0.3;

  // Bóng mờ dưới chân, vẫn có khi máy yếu phải tắt bóng đổ.
  const blob = new Mesh(new CircleGeometry(16, 20), new MeshBasicMaterial({ map: glowTexture(), color: '#1a2433', transparent: true, opacity: 0.5, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.9;
  root.add(blob);
  root.scale.setScalar(0.72);
  root.userData.pose = f => {
    const a = f ? Math.sin(f) : 0;
    legL.rotation.x = a * 0.75; legR.rotation.x = -a * 0.75;
    armL.rotation.x = -a * 0.7; armR.rotation.x = a * 0.7;
    body.position.y = f ? Math.abs(Math.cos(f)) * 2.6 : 0;
    body.rotation.z = a * 0.035;
  };
  return root;
}

// ---- Ánh sáng theo giờ trong game: [phút, màu nắng, độ nắng, màu trời, màu đất hắt, độ trời, độ tối 0–1]

const DAY = [
  [0, '#8fa6e0', 0.7, '#4a5c94', '#2b3150', 1.5, 1],
  [330, '#8fa6e0', 0.7, '#4a5c94', '#2b3150', 1.5, 1],
  [420, '#ffbf8a', 1.9, '#c9c6e6', '#a08878', 1.6, 0.35],
  [475, '#ffe0b8', 2.3, '#dfe9fb', '#c4ad93', 1.75, 0],
  [720, '#fff6e4', 2.6, '#e6f1ff', '#cbbba4', 1.85, 0],
  [930, '#ffeac6', 2.45, '#e2ebfa', '#c9b195', 1.75, 0],
  [1040, '#ffac66', 2.6, '#d6c4d8', '#b08c78', 1.55, 0.2],
  [1090, '#f58d6b', 1.5, '#9b91c0', '#6f6076', 1.5, 0.65],
  [1160, '#8fa6e0', 0.75, '#53659e', '#2f3557', 1.55, 1],
  [1440, '#8fa6e0', 0.7, '#4a5c94', '#2b3150', 1.5, 1],
];
/** Ánh sáng lúc `t` phút: nội suy giữa hai mốc của DAY. */
export function lightAt(t) {
  let i = DAY.findIndex(d => d[0] > t);
  if (i < 1) i = i === 0 ? 1 : DAY.length - 1;
  const a = DAY[i - 1], b = DAY[i], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
  const col = j => new Color(a[j]).lerp(new Color(b[j]), k), num = j => a[j] + (b[j] - a[j]) * k;
  return { sun: col(1), sunPower: num(2), sky: col(3), ground: col(4), skyPower: num(5), night: num(6) };
}

/**
 * Mở sân khấu 3D trên thẻ canvas; máy không có WebGL2 (hoặc chỉ vẽ được bằng CPU) thì trả null.
 * `onLost`: gọi khi mất WebGL giữa chừng (điện thoại thiếu bộ nhớ) để màn chơi quay về SVG.
 */
export function openStage(canvas, onLost) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const renderer = new WebGLRenderer({ canvas, context: gl, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene(), camera = new OrthographicCamera(-1, 1, 1, -1, 1, 5000);
  const sun = new DirectionalLight('#fff', 3), hemi = new HemisphereLight('#fff', '#fff', 1.8), fill = new AmbientLight('#fff', 0.25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.2; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -460, right: 460, top: 520, bottom: -520, near: 10, far: 2400 });
  scene.add(sun, sun.target, hemi, fill);
  const personMat = new MeshLambertMaterial({ vertexColors: true });

  let world = null, night = [], people = new Map(), hero = null, heroDef = null, turn = 0, minute = -1, size = [0, 0], quality = 2, raf = 0, dead = false;
  const free = o => o.traverse(m => {
    m.geometry?.dispose();
    if (m.material && m.material !== personMat) { if (m.material.map !== glowTex) m.material.map?.dispose(); m.material.dispose(); }
  });
  const lost = e => { e.preventDefault(); if (!dead) { dead = true; cancelAnimationFrame(raf); onLost(); } };
  canvas.addEventListener('webglcontextlost', lost);

  // Máy vẽ không kịp lúc đang đi (trung bình dưới ~28 hình/giây) thì hạ dần: độ nét, rồi bóng đổ.
  let lastDraw = 0, slow = [];
  const watch = () => {
    const now = performance.now(), dt = now - lastDraw;
    lastDraw = now;
    if (dt > 250 || !quality) { slow = []; return; }
    slow.push(dt);
    if (slow.length < 50) return;
    const avg = slow.reduce((a, b) => a + b) / slow.length;
    slow = [];
    if (avg < 36) return;
    quality -= 1;
    if (quality === 1) { renderer.setPixelRatio(1); renderer.setSize(...size, false); }
    else sun.castShadow = false;
  };
  const draw = () => { if (!dead && world && size[0]) { renderer.render(scene, camera); } };
  // Quay người từ từ sang hướng mới, kể cả khi đã đứng lại.
  const ease = () => {
    raf = 0;
    if (!hero || dead) return;
    const d = Math.atan2(Math.sin(turn - hero.rotation.y), Math.cos(turn - hero.rotation.y));
    if (Math.abs(d) < 0.02) { hero.rotation.y = turn; draw(); return; }
    hero.rotation.y += d * 0.3;
    draw();
    raf = requestAnimationFrame(ease);
  };

  return {
    /** Dựng một nơi: `opts` như mapArt ({ closed, season, cup }). */
    place(loc, map, opts) {
      if (world) { scene.remove(world); free(world); }
      night = [];
      const k = kit(night), o = { closed: new Set(), season: 'spring', ...opts, snow: opts.season === 'winter' };
      PLACES_3D[loc](k, map, o);
      for (const p of map.props) BUILD[p.kind]?.(k, p, o);
      world = k.done();
      scene.add(world);
      minute = -1;
    },
    /** Người trong cảnh: [{ id, who, x, y, mood }]. */
    people(list) {
      for (const f of people.values()) { scene.remove(f); free(f); }
      people = new Map(list.map(n => {
        const f = figure(PEOPLE[n.who], n.mood, personMat);
        f.position.set(n.x, 0, n.y * R);
        scene.add(f);
        return [n.id, f];
      }));
    },
    /** Người chơi: vị trí, pha bước chân, hướng. */
    hero(def, x, y, { frame, dir }) {
      if (def !== heroDef) { if (hero) { scene.remove(hero); free(hero); } hero = figure(def, 'bt', personMat); heroDef = def; scene.add(hero); }
      const dx = x - hero.position.x, dy = y - hero.position.z / R;
      const dirAngle = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[dir] ?? 0;
      turn = frame && Math.hypot(dx, dy) > 0.05 && Math.hypot(dx, dy) < 40 ? Math.atan2(dx, dy) : dirAngle;
      hero.position.set(x, 0, y * R);
      hero.userData.pose(frame);
    },
    /** Ánh sáng theo phút trong game (chỉ tính lại khi sang phút khác, rồi tự vẽ lại ở khung hình sau). */
    light(t) {
      if (Math.floor(t) === minute) return;
      minute = Math.floor(t);
      const l = lightAt(t);
      sun.color.copy(l.sun); sun.intensity = l.sunPower;
      hemi.color.copy(l.sky); hemi.groundColor.copy(l.ground); hemi.intensity = l.skyPower;
      scene.background = l.sky;
      for (const f of night) f(l.night);
      // Trời tối thì người sáng hơn cảnh một chút để vẫn thấy mặt.
      personMat.color.setRGB(1 + l.night * 0.9, 1 + l.night * 0.6, 1 + l.night * 0.3);
      if (!raf) raf = requestAnimationFrame(ease);
    },
    /** Đặt camera theo góc trên trái `cam` và khung nhìn `vw` của màn chơi, rồi vẽ. */
    view([cx, cy], vw, t) {
      this.light(t);
      const x = cx + vw.w / 2, z = (cy + vw.h / 2) * R;
      Object.assign(camera, { left: -vw.w / 2, right: vw.w / 2, top: vw.h / 2, bottom: -vw.h / 2 });
      camera.position.set(x, 1500, z + 1500);
      camera.lookAt(x, 0, z);
      camera.updateProjectionMatrix();
      // Nắng đi từ phải (đông) sang trái (tây) trong ngày, luôn hơi chếch về phía trước để mặt tiền sáng.
      const a = Math.max(-1, Math.min(1, (t - 750) / 340));
      const sx = Math.round(x / 40) * 40, sz = Math.round(z / 40) * 40;
      sun.target.position.set(sx, 0, sz);
      sun.position.set(sx - a * 520, 820, sz + 400);
      watch();
      if (!raf) ease();
    },
    resize(w, h) {
      if (w === size[0] && h === size[1]) return;
      size = [w, h];
      renderer.setPixelRatio(quality < 2 ? 1 : Math.min(2, devicePixelRatio || 1));
      renderer.setSize(w, h, false);
    },
    close() {
      dead = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('webglcontextlost', lost);
      if (world) free(world);
      for (const f of people.values()) free(f);
      if (hero) free(hero);
      glowTex?.dispose(); glowTex = null;
      personMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
