// Bộ dựng khối 3D: mọi khối tĩnh gộp thành một lưới để điện thoại vẽ nhẹ.
import {
  Color, Float32BufferAttribute, Matrix4, Vector3, Quaternion, Euler, BoxGeometry, CanvasTexture, SRGBColorSpace, Group, Mesh, MeshLambertMaterial,
  PlaneGeometry, MeshBasicMaterial, AdditiveBlending, CircleGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Hệ số kéo chiều cao và chiều sâu để điểm (x, y) cao h hiện đúng ở (x, y − h) (xem seoul-3d.js). */
export const R = Math.SQRT2;
export const FONT = '"Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif';
export const rnd = n => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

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

export function canvasTexture(w, h, draw, res = 4) {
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
export const write = (g, text, x, y, size, color, weight = 800) => {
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
