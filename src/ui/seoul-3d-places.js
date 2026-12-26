// Cảnh 3D của "Một năm ở Seoul": bộ dựng khối (`kit`), từng loại đồ vật (`BUILD`) và từng nơi (`PLACES_3D`).
// Sân khấu, nhân vật, ánh sáng ở src/ui/seoul-3d.js; vị trí đồ vật lấy từ MAP và DECOR của src/lib/town.js.
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, CircleGeometry, Color, CylinderGeometry, Euler, Float32BufferAttribute, Group,
  IcosahedronGeometry, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Quaternion, RepeatWrapping, Shape,
  ShapeGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { blocked, CAR_SCALE, DECOR } from '../lib/town.js';

/** Hệ số kéo chiều cao và chiều sâu để điểm (x, y) cao h hiện đúng ở (x, y − h) (xem seoul-3d.js). */
export const R = Math.SQRT2;
const FONT = '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif';

// ---- Hình khối: mọi khối tĩnh gộp thành một lưới (màu nằm ở đỉnh) để điện thoại vẽ nhanh

export const paint = (geo, color, shade = 0) => {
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
export const place = (geo, [x, y, z], [rx, ry, rz] = [0, 0, 0], s = 1) => geo.applyMatrix4(new Matrix4().compose(
  new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), Array.isArray(s) ? new Vector3(...s) : new Vector3(s, s, s)));

export const rounded = (w, h, d, r) => {
  const k = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  // Góc bo dưới 1 đơn vị không nhìn ra được: dùng hộp thường (12 tam giác thay vì 300) cho nhẹ máy.
  return k < 1 ? new BoxGeometry(w, h, d) : new RoundedBoxGeometry(w, h, d, k < 2.5 ? 1 : 2, k);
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
export function kit(night, indoor = false) {
  const group = new Group(), solid = [], small = [], lit = [];
  // Vật nhỏ hoặc mỏng dính không đổ bóng (bóng không thấy được mà phải vẽ thêm một lượt).
  const add = (geo, glow) => {
    if (glow) { lit.push(geo); return; }
    geo.computeBoundingBox();
    const { min, max } = geo.boundingBox, tall = max.y - min.y;
    (tall > 2 && Math.max(tall, max.x - min.x, max.z - min.z) > 14 ? solid : small).push(geo);
  };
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
      add(place(g, [x + w / 2, (z + h / 2) * R, (y + d / 2) * R], rot), glow);
    },
    /** Khối bất kỳ (cỡ thật), tâm ở (x, y) cao z. */
    put(geo, color, x, y, z, { rot, s, shade = 0, glow = false } = {}) {
      add(place(paint(geo, color, shade), [x, z * R, y * R], rot, s), glow);
    },
    /** Tấm có chữ hoặc hoa văn, đứng thẳng, quay ra phía người xem. */
    panel(x, y, w, h, z, draw, { glow = 0.9, res } = {}) {
      const t = canvasTexture(w, h, draw, res);
      const m = new MeshLambertMaterial({ map: t, emissiveMap: t, emissive: '#fff', transparent: true });
      if (indoor) m.emissiveIntensity = 0.42;
      else night.push(n => { m.emissiveIntensity = 0.3 + n * (glow - 0.3); });
      const p = mesh(new PlaneGeometry(w, h * R), m, false);
      p.position.set(x + w / 2, (z + h / 2) * R, y * R);
    },
    /** Chữ hoặc hình nằm trên mặt sàn. */
    decal(x, y, w, d, draw, z = 0.6) {
      const m = mesh(new PlaneGeometry(w, d * R), new MeshLambertMaterial({ map: canvasTexture(w, d, draw), transparent: true }), false);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x + w / 2, z * R, (y + d / 2) * R);
    },
    /** Ô kính nhìn ra ngoài trời (cảnh trong nhà): ngày xanh, tối thẫm dần, có dãy nhà phía xa. */
    outside(x, y, w, h, z) {
      const m = new MeshBasicMaterial({ map: canvasTexture(w, h, (g, gw, gh) => {
        const sky = g.createLinearGradient(0, 0, 0, gh);
        sky.addColorStop(0, '#a9d4f0'); sky.addColorStop(1, '#eaf5fb');
        g.fillStyle = sky; g.fillRect(0, 0, gw, gh);
        for (let i = 0; i < 7; i++) { const bh = gh * (0.25 + rnd(i + x) * 0.45); g.fillStyle = i % 2 ? '#8fa9bd' : '#a5bccd'; g.fillRect(i * gw / 7, gh - bh, gw / 7 + 0.4, bh); }
      }) });
      const day = new Color('#ffffff'), dark = new Color('#33406b');
      night.push(n => m.color.copy(day).lerp(dark, n));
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
      if (indoor) litMat.emissiveIntensity = 0.35;
      else night.push(n => { litMat.emissiveIntensity = n * 0.95; });
      if (solid.length) mesh(mergeGeometries(solid), solidMat);
      if (small.length) mesh(mergeGeometries(small), solidMat, false);
      if (lit.length) mesh(mergeGeometries(lit), litMat, false);
      return group;
    },
  };
  return k;
}
let glowTex = null;
/** Vệt tròn mờ dùng chung cho quầng đèn và bóng chân; `dropGlow` khi đóng sân khấu. */
export const dropGlow = () => { glowTex?.dispose(); glowTex = null; };
export const isGlow = t => t === glowTex;
export const glowTexture = () => (glowTex ??= canvasTexture(64, 64, g => {
  const a = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  a.addColorStop(0, '#fff'); a.addColorStop(0.45, 'rgba(255,255,255,.45)'); a.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = a; g.fillRect(0, 0, 64, 64);
}, 1));

// ---- Bảng màu theo mùa

const SEASONS = {
  spring: { pave: '#e4dac9', grout: '#cdbfa9', road: '#6a7079', leaf: ['#f6bccb', '#f3a9bd', '#fbd3dc'], hedge: '#7fae62', far: '#d9cfc6', grass: '#a5c987', walk: '#e2d3b2' },
  summer: { pave: '#dcd8c6', grout: '#c3beaa', road: '#666d75', leaf: ['#5fa858', '#4b9550', '#7bbb66'], hedge: '#4f9150', far: '#cfd6cf', grass: '#7fb870', walk: '#ddd0ad' },
  autumn: { pave: '#e0d0b8', grout: '#c8b496', road: '#6b6c70', leaf: ['#e69a45', '#d9793a', '#f0b858'], hedge: '#a8964c', far: '#dccbb8', grass: '#bdb271', walk: '#dfcba6' },
  winter: { pave: '#d9dfe6', grout: '#cdd2d6', road: '#727a83', leaf: ['#ffffff', '#eef4f8', '#ffffff'], hedge: '#6d9076', far: '#d5dce3', grass: '#e6edf2', walk: '#c5c8c6' },
};
const SNOW = '#fbfdff';
const seasonOf = s => SEASONS[s] || SEASONS.spring;

// Số giả ngẫu nhiên cố định theo vị trí, để mỗi lần mở cảnh giống hệt nhau.
const rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- Đồ vật ngoài phố

/** `fine`: độ mịn tán lá (cây làm nền ở xa dùng 1 cho nhẹ). */
function tree(k, x, y, season, fine = 2) {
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
function seatBench(k, [x, y, w, d], snow) {
  const wood = '#c98c58';
  for (let i = 0; i < 3; i++) k.box(x, y + 2 + i * 6.6, w, 5.6, 2.6, wood, { z: 12, r: 0.8, shade: 0 });
  for (let i = 0; i < 2; i++) k.box(x, y + 0.4, w, 2, 5, wood, { z: 18 + i * 6.6, r: 0.8, shade: 0 });
  for (const lx of [8, w / 2 - 2, w - 12]) { k.box(x + lx, y + 1, 4, d - 3, 12, '#4c5763', { r: 1 }); k.box(x + lx, y, 4, 2, 30, '#4c5763', { r: 0.8 }); }
  if (snow) k.box(x + 1, y + 2, w - 2, 9, 2, SNOW, { z: 14.2, r: 1.2, shade: 0 });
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

// ---- Đồ vật trong nhà

/** Biển nhỏ có chữ gắn mặt trước ở (x, y), cao từ z. */
const label3 = (k, x, y, w, h, z, text, bg, size = 10, fg = '#fff') => k.panel(x, y, w, h, z, (g, gw, gh) => {
  g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, gw, gh, 3); g.fill();
  write(g, text, gw / 2, gh / 2 + 0.4, size, fg);
}, { res: 5 });
function counterTop(k, [x, y, w, d], h, front, top) {
  k.box(x, y + 1, w, d - 1, h, front, { r: 1.6 });
  k.box(x - 1.6, y, w + 3.2, d + 2.4, 3, top, { z: h - 0.6, r: 1.2, shade: 0 });
}
/** Máy tính tiền trên quầy. */
function till(k, x, y, z) {
  k.box(x, y + 4, 24, 14, 5, '#39414b', { z, r: 1.4 });
  k.box(x + 2, y + 5, 20, 3, 13, '#2b3037', { z: z + 4, r: 1.2 });
  k.box(x + 4, y + 8, 16, 0.8, 8, '#9fe2bf', { z: z + 6.6, r: 0.2, shade: 0, glow: true });
}
/** Kệ bậc thang hai tầng (tầng dưới nhô ra trước): `item(k toạ độ x, y, cao z, thứ tự, tầng)` bày hàng. */
function rack(k, x, y, w, d, h, item) {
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
function room(k, map, h, { floor, size, wall, base, side }) {
  k.floor(0, h - 4, map.w, map.h - h + 4, floor, size);
  k.box(0, h - 10, map.w, 10, h, wall, { r: 1, shade: 0.06 });
  k.box(0, h - 0.4, map.w, 1.6, 6, base, { r: 0.4, shade: 0 });
  k.box(-1, h - 11, map.w + 2, 12, 2.4, side, { z: h - 1, r: 0.8, shade: 0 });
  for (const x of [0, map.w - 10]) k.box(x, h - 6, 10, map.h - h + 6, 26, side, { r: 1.6 });
}
const repeat = (size, draw, res = 3) => {
  const t = canvasTexture(size, size, draw, res);
  t.wrapS = t.wrapT = RepeatWrapping;
  return new MeshLambertMaterial({ map: t });
};
/** Gạch vuông (hai màu gần nhau). */
const tiles = (a, b, line) => repeat(80, g => {
  for (let i = 0; i < 4; i++) { g.fillStyle = (i + (i >> 1)) % 2 ? a : b; g.fillRect((i % 2) * 40, (i >> 1) * 40, 40, 40); }
  g.strokeStyle = line; g.lineWidth = 0.8; for (const p of [0, 40, 80]) { g.beginPath(); g.moveTo(p, 0); g.lineTo(p, 80); g.moveTo(0, p); g.lineTo(80, p); g.stroke(); }
});
/** Sàn gỗ ván ngang so le. */
const planks = (c, line) => repeat(120, g => {
  g.fillStyle = c; g.fillRect(0, 0, 120, 120);
  for (let r = 0; r < 8; r++) {
    const o = (r * 47) % 120;
    g.fillStyle = `rgba(${r % 2 ? '255,240,210' : '70,35,10'},${0.05 + rnd(r) * 0.07})`; g.fillRect(0, r * 15, 120, 15);
    g.strokeStyle = line; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, r * 15); g.lineTo(120, r * 15); g.moveTo(o, r * 15); g.lineTo(o, r * 15 + 15); g.stroke();
  }
});
/** Bảng menu treo tường: tên món và giá. */
const board = (k, x, y, w, h, z, title, rows) => {
  k.box(x - 3, y - 1, w + 6, 2.4, h + 6, '#7a4e2d', { z: z - 3, r: 1, shade: 0 });
  k.panel(x, y + 1.8, w, h, z, (g, gw, gh) => {
    g.fillStyle = '#2f2a26'; g.fillRect(0, 0, gw, gh);
    write(g, title, gw / 2, 8.6, 10, '#ffd98a');
    g.font = `600 8.2px ${FONT}`; g.fillStyle = '#f6ead6'; g.textBaseline = 'middle';
    rows.forEach(([n, p], i) => { g.textAlign = 'left'; g.fillText(n, 6, 23 + i * 12.6); g.textAlign = 'right'; g.fillText(p, gw - 6, 23 + i * 12.6); });
  }, { res: 6 });
};

/** Khay hàng nghiêng trên sạp: `item(x, y, z)` xếp hai hàng. */
function tray(k, x, y, w, d, z, item) {
  k.box(x, y, w, d, 4, '#8d6438', { z, r: 0.8 });
  const n = Math.max(2, Math.floor((w - 3) / 7.4));
  for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) item(x + (w - (n - 1) * 7.4) / 2 + i * 7.4, y + 5 + r * 8.4, z + 7.6 - r * 1.8);
}
/** Sạp chợ: quầy gỗ, cột, mái bạt sọc phía trên đầu người bán, biển tên sạp. */
function stall(k, p, { snow }, name, color, stripes) {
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
function posterArt(g, w, h) {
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
      sign: '은행', signBg: '#2e7d4f', door: 615, closed: true, windows: [[546, 14, 34, 48], [650, 14, 34, 48]],
    }, snow);
    acUnit(k, x + 30, y + 16, h + 1, snow); acUnit(k, x + w - 60, y + 16, h + 1, snow);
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
    const [x, y, w, d] = p.box, c = { 'tien-loi': '#7fa8bd', 'rap-phim': '#3a2f4d' }[loc] || '#7a5038';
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
  for (let i = 0; i < 11; i++) {
    const bx = -50 + i * 76, h = base + rnd(i) * 95, by = -128 + rnd(i + 9) * 34;
    k.box(bx, by, 68, 74, h, new Color(c.far).multiplyScalar(0.88 + rnd(i + 3) * 0.18), { r: 3, shade: 0.2 });
    k.box(bx - 1.4, by - 1, 71, 76, 5, snow ? SNOW : '#a9b2ba', { z: h - 1, r: 1.6, shade: 0 });
    for (let r = 0; r * 26 < h - 34; r++) for (let j = 0; j < 3; j++) k.box(bx + 9 + j * 19, by + 74, 12, 1.4, 14, '#b4ccd9', { z: h - 24 - r * 26, r: 0.4, shade: 0, glow: rnd(i * 9 + r * 3 + j) > 0.45 });
  }
}
/** Hàng rào cây ở mép dưới; `gap` [từ, tới]: chừa lối đi. */
function hedge(k, c, snow, y, gap = [0, 0]) {
  for (let i = 0; i < 40; i++) {
    const r = 13 + rnd(i) * 6, x = -30 + i * 20;
    if (x > gap[0] && x < gap[1]) continue;
    k.put(new IcosahedronGeometry(r, 1), new Color(c.hedge).multiplyScalar(0.9 + rnd(i + 40) * 0.2), x, y + rnd(i + 7) * 8, 7, { shade: 0.25 });
    if (snow && i % 2) k.put(new SphereGeometry(r * 0.72, 10, 6), SNOW, x, y, 16, { s: [1.1, 0.45, 1] });
  }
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
    k.floor(670, 480, 110, 69, stone, 80);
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
    hedge(k, c, snow, 612);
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
    k.floor(670, 256, 110, 49, stone, 80);
    k.floor(-60, 305, W + 120, 25, stone, 80);
    k.floor(-60, 328, W + 120, 94, asphalt(c), 64, -2.5);
    k.floor(-60, 420, W + 120, 500, stone, 80);
    for (const y of [326, 420]) k.box(-60, y, W + 120, 4, 3.4, '#b4bac0', { z: -2.9, r: 0.8, shade: 0 });
    for (let x = -40; x < W + 60; x += 40) k.box(x, 374, 22, 3, 0.5, '#f6f3e6', { z: -2.5, r: 0, shade: 0 });
    skyline(k, c, snow, W, 110);
    for (const { x, y, side } of DECOR['pho-cty'].filter(t => t.kind === 'lamp')) lamp(k, x, y, side);
    for (const t of DECOR['pho-cty'].filter(v => v.kind === 'car' || v.kind === 'taxi')) car(k, t.x, t.y, t);
    // Bên kia đường: hàng cây và bụi cây.
    for (let i = 0; i < 7; i++) tree(k, 30 + i * 112, 476 + (i % 2) * 14, o.season);
    hedge(k, c, snow, 520);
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
export const INDOOR = new Set(['tien-loi', 'ca-phe', 'quan-an', 'ga', 'cong-ty', 'rap-phim']);
