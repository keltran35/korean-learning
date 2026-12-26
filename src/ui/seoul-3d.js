// "Một năm ở Seoul", bản vẽ 3D (three.js, tải lười khi mở Seoul). Chỉ lo phần hình: luật chơi, va chạm, vùng chạm
// vẫn tính trên bản đồ phẳng của src/lib/town.js. Nơi chưa dựng 3D (không có trong PLACES_3D), máy không có WebGL
// hoặc mất WebGL giữa chừng thì src/views/seoul.js vẽ bằng SVG (seoul-art.js) như cũ.
//
// Camera trực giao nghiêng 45°: điểm bản đồ (x, y) cao h đặt ở thế giới (x, h·√2, y·√2) thì hiện đúng ở (x, y − h)
// trên khung nhìn, y như bản SVG. Nhờ vậy chạm, bong bóng lời nói, dấu 💬 không phải tính lại.
import {
  AmbientLight, BoxGeometry, CapsuleGeometry, CircleGeometry, Color, CylinderGeometry, DirectionalLight, Group, HemisphereLight,
  Mesh, MeshBasicMaterial, MeshLambertMaterial, OrthographicCamera, PCFShadowMap, Scene, SphereGeometry, TorusGeometry, WebGLRenderer, WebGLRenderTarget,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PEOPLE, SKIN } from './seoul-art.js';
import { BUILD, INDOOR, PLACES_3D, R, dropGlow, glowTexture, isGlow, kit, paint, place, puddles, rounded } from './seoul-3d-places.js';

/** Nơi đã có bản 3D. */
export const has3d = loc => Object.hasOwn(PLACES_3D, loc);
/** Loại đồ vật đã có cách dựng (test kiểm tra nơi 3D không thiếu loại nào). */
export const KINDS_3D = Object.keys(BUILD);

// ---- Nhân vật

const FACE = { bt: 0, vui: 1, ngac: 2, buc: 3 };
/** Tay theo tâm trạng (người đứng yên): [nghiêng ra ngoài, đưa ra trước] của tay trái, tay phải. */
const ARMS = { bt: [[-0.2, 0], [0.2, 0]], vui: [[-0.3, 0], [2.45, 0]], ngac: [[-0.2, 0], [0.1, -2.2]], buc: [[-0.75, 0], [0.75, 0]] };
const UMBRELLAS = ['#f4b63f', '#d8574a', '#4c8fd0', '#58a36b', '#b57edc'];
/**
 * Dựng một người từ bộ mô tả trong PEOPLE; trả về nhóm có tay chân cử động được (`pose`).
 * `still`: người đứng yên, gộp thành một lưới để đỡ tốn lệnh vẽ (không có `pose`). `umb`: màu ô đang che, '' là không có.
 */
function figure(p, mood, mat, { still = false, umb = '' } = {}) {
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
  // Ô che lệch ra sau để nhìn từ trên vẫn thấy mặt.
  if (umb) {
    torso.push(g(new CylinderGeometry(0.8, 0.8, 62, 6), '#5a5048', [13, 64, 9]), g(new CylinderGeometry(1, 25, 11, 10), umb, [7, 96, -5], [-0.08, 0, 0], 1, 0.14));
    torso.push(g(new SphereGeometry(1.6, 8, 6), '#5a5048', [7, 102.6, -5.4]));
  }
  piece(torso);

  const arm = s => piece([
    g(new CapsuleGeometry(3.9, 13, 4, 10), coat, [0, -8, 0], [0, 0, 0]),
    g(new SphereGeometry(3.7, 12, 10), skin, [0, -18, 0]),
  ], body, [s * 12, 45, 0]);
  const armL = arm(-1), armR = arm(1);
  const [l, r0] = ARMS[mood] || ARMS.bt;
  armL.rotation.set(l[1], 0, l[0]);
  if (umb) armR.rotation.set(-0.95, 0, 0.05); else armR.rotation.set(r0[1], 0, r0[0]);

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
    // Phật ý: lông mày chau vào giữa.
    if (FACE[mood] === 3) head.push(g(new BoxGeometry(6.4, 1.5, 1.2), '#2a2322', on(s * 0.37, 0.3, 1.02), [-0.3, s * 0.37, s * 0.42]));
    if (has('kinh')) head.push(g(new TorusGeometry(3.7, 0.55, 6, 20), '#33302e', on(s * 0.37, 0.02, 1.08), [0, s * 0.3, 0]));
  }
  if (has('kinh')) head.push(g(new BoxGeometry(3.4, 0.9, 0.9), '#33302e', [0, 0.6, 16.4]));
  head.push(FACE[mood] === 2
    ? g(new SphereGeometry(1.9, 10, 8), '#8d3b3b', on(0, -0.36, 0.985), [0, 0, 0], [1, 1.2, 0.5])
    : FACE[mood] === 3 ? g(new TorusGeometry(2.6, 0.7, 6, 14, Math.PI), '#9a4040', on(0, -0.46, 1.0), [0.3, 0, 0])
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
  piece(head, body, [0, 64, 0]).rotation.set(-0.3, 0, mood === 'ngac' ? 0.2 : 0);

  // Bóng mờ dưới chân, vẫn có khi máy yếu phải tắt bóng đổ.
  const blob = new Mesh(new CircleGeometry(16, 20), new MeshBasicMaterial({ map: glowTexture(), color: '#1a2433', transparent: true, opacity: 0.5, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.9;
  root.add(blob);
  root.scale.setScalar(0.72);
  if (still) {
    const parts = body.children.map(m => { m.updateMatrix(); return m.geometry.applyMatrix4(m.matrix); });
    const one = new Mesh(mergeGeometries(parts), mat);
    one.castShadow = true;
    root.remove(body); root.add(one);
    return root;
  }
  root.userData.pose = f => {
    const a = f ? Math.sin(f) : 0;
    legL.rotation.x = a * 0.75; legR.rotation.x = -a * 0.75;
    armL.rotation.x = -a * 0.7; if (!umb) armR.rotation.x = a * 0.7;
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
/** Trời xấu: [màu mây, pha bao nhiêu, còn bao nhiêu nắng, độ tối tối thiểu (đèn đường, cửa sổ sáng lên)]. */
const CLOUD = { mua: ['#8593a5', 0.62, 0.3, 0.38], tuyet: ['#c3ccd8', 0.6, 0.45, 0.12] };
/** Ánh sáng lúc `t` phút: nội suy giữa hai mốc của DAY; mưa, tuyết thì nắng yếu, trời xám. */
export function lightAt(t, weather = 'quang') {
  let i = DAY.findIndex(d => d[0] > t);
  if (i < 1) i = i === 0 ? 1 : DAY.length - 1;
  const a = DAY[i - 1], b = DAY[i], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0])));
  const col = j => new Color(a[j]).lerp(new Color(b[j]), k), num = j => a[j] + (b[j] - a[j]) * k;
  const l = { sun: col(1), sunPower: num(2), sky: col(3), ground: col(4), skyPower: num(5), night: num(6) }, c = CLOUD[weather];
  if (!c) return l;
  // Ban đêm mây không còn làm trời sáng xám lên.
  const cloud = new Color(c[0]).multiplyScalar(1 - l.night * 0.72);
  l.sky.lerp(cloud, c[1]); l.sun.lerp(cloud, c[1] * 0.6);
  l.sunPower *= c[2] + (1 - c[2]) * l.night * 0.6;
  l.skyPower *= 1.12;
  l.night = Math.max(l.night, c[3]);
  return l;
}

/** Ánh sáng trong nhà: đèn trần sáng đều, không đổi theo giờ. */
const ROOM = { sun: new Color('#fff2df'), sunPower: 1.75, sky: new Color('#ffffff'), ground: new Color('#d8c9b8'), skyPower: 2.05, back: new Color('#232a38') };

// Mức vẽ, giữ cho cả lần mở app: 4 đủ nét, bóng tính lại mỗi khung hình; 3 bóng chỉ tính lại khi cần, người đang đi chỉ có
// bóng mờ dưới chân; 2 và 1 giảm độ nét; 0 bỏ bóng. Điện thoại bắt đầu ở mức 3 cho đỡ nóng máy, hao pin.
const NET = [1, 1, 1.5, 2, 2];
let level = -1;
/** Số nơi đã dựng được giữ lại; quá số này thì bỏ nơi lâu không tới để nhẹ bộ nhớ. */
const KEEP = 5;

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
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 1.2; sun.shadow.radius = 3;
  scene.add(sun, sun.target, hemi, fill);
  const personMat = new MeshLambertMaterial({ vertexColors: true });

  if (level < 0) level = matchMedia('(pointer: coarse)').matches ? 3 : 4;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const built = new Map(); // nơi → { key, group, night }, nơi vừa tới nằm cuối
  let warming = 0, wx = 'quang', act = 0, snap = '';
  let world = null, night = [], people = new Map(), hero = null, heroDef = null, turn = 0, minute = -1, size = [0, 0], raf = 0, dead = false, indoor = false, shadowHalf = 0, walking = false;
  const free = o => o.traverse(m => {
    m.geometry?.dispose();
    if (m.material && m.material !== personMat) { if (!isGlow(m.material.map)) m.material.map?.dispose(); m.material.dispose(); }
  });
  const lost = e => { e.preventDefault(); if (!dead) { dead = true; cancelAnimationFrame(raf); onLost(); } };
  canvas.addEventListener('webglcontextlost', lost);

  const redoShadow = () => { renderer.shadowMap.needsUpdate = true; };
  const fitLevel = () => {
    renderer.shadowMap.autoUpdate = level > 3;
    sun.castShadow = level > 0;
    hero?.traverse(m => { if (m.isMesh && m.material === personMat) m.castShadow = level > 3; });
    if (size[0]) { renderer.setPixelRatio(Math.min(NET[level], devicePixelRatio || 1)); renderer.setSize(...size, false); }
    redoShadow();
  };
  // Máy vẽ không kịp lúc đang đi (trung bình dưới ~28 hình/giây) thì hạ dần từng mức.
  let lastDraw = 0, slow = [];
  const watch = () => {
    const now = performance.now(), dt = now - lastDraw;
    lastDraw = now;
    if (dt > 250 || !level) { slow = []; return; }
    slow.push(dt);
    if (slow.length < 50) return;
    const avg = slow.reduce((a, b) => a + b) / slow.length;
    slow = [];
    if (avg < 36) return;
    level -= 1;
    fitLevel();
  };
  // Dựng một nơi tốn vài trăm mili giây trên máy yếu: giữ lại để lần sau qua cửa không khựng, chỉ dựng lại khi đổi
  // cửa đóng/mở, mùa hay ly cà phê.
  const build = (loc, map, opts) => {
    // Chỉ tính những gì nơi đó thật sự vẽ khác đi: ly cà phê ở quán, mùa và cửa đóng ở ngoài phố.
    const key = loc === 'ca-phe' ? `ly ${opts.cup}` : INDOOR.has(loc) ? '' : [opts.season, opts.weather, ...(opts.closed || [])].join(), old = built.get(loc);
    if (old?.key === key) { built.delete(loc); built.set(loc, old); return old; }
    const inside = INDOOR.has(loc), lights = [];
    const k = kit(lights, inside), o = { closed: new Set(), season: 'spring', ...opts, loc, snow: !inside && opts.season === 'winter', wet: !inside && opts.weather === 'mua' };
    PLACES_3D[loc](k, map, o);
    for (const p of map.props) BUILD[p.kind]?.(k, p, o);
    if (o.wet) puddles(k, map, loc);
    const made = { key, group: k.done(), night: lights };
    made.group.traverse(m => { if (m.material?.map) renderer.initTexture(m.material.map); });
    if (old) { scene.remove(old.group); free(old.group); }
    built.delete(loc);
    built.set(loc, made);
    for (const [id, b] of built) {
      if (built.size <= KEEP) break;
      if (b !== made && b.group !== world) { free(b.group); built.delete(id); }
    }
    return made;
  };
  // Vẽ thử một nơi ra ảnh 1×1 (không hiện lên màn hình) để dữ liệu của nó nằm sẵn trên card màn hình.
  const upload = ({ group }) => {
    const tiny = new WebGLRenderTarget(1, 1), all = [];
    group.traverse(m => { if (m.isMesh) { all.push(m); m.frustumCulled = false; } });
    if (world) scene.remove(world);
    scene.add(group);
    renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
    try { renderer.setRenderTarget(tiny); renderer.render(scene, camera); } finally {
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = level > 3;
      redoShadow();
      for (const m of all) m.frustumCulled = true;
      scene.remove(group);
      if (world) scene.add(world);
      tiny.dispose();
    }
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
    // Đang đi thì màn chơi gọi `view` ở mỗi khung hình rồi, tự hẹn thêm sẽ vẽ hai lần.
    if (!walking) raf = requestAnimationFrame(ease);
  };

  // Phản ứng ngắn khi đổi tâm trạng: vui thì nhún nhảy, phật ý thì lắc người, không hiểu thì nghiêng đầu.
  const react = (f, mood) => {
    cancelAnimationFrame(act);
    const t0 = performance.now();
    const step = now => {
      const k = Math.min(1, (now - t0) / 700), a = 1 - k;
      if (dead || !f.parent) return;
      f.position.y = mood === 'vui' ? Math.abs(Math.sin(k * Math.PI * 2)) * 9 * a : 0;
      f.rotation.y = mood === 'buc' ? Math.sin(k * Math.PI * 5) * 0.32 * a : 0;
      f.rotation.z = mood === 'ngac' ? Math.sin(k * Math.PI) * 0.12 : 0;
      draw();
      if (k < 1) act = requestAnimationFrame(step);
    };
    act = requestAnimationFrame(step);
  };
  const umbOf = i => (wx === 'mua' && !indoor ? UMBRELLAS[i % UMBRELLAS.length] : '');

  return {
    /** Mở một nơi: `opts` như mapArt ({ closed, season, cup }), thêm `weather` ('quang' | 'mua' | 'tuyet'). */
    place(loc, map, opts) {
      const made = build(loc, map, opts);
      if (world) scene.remove(world);
      ({ group: world, night } = made);
      indoor = INDOOR.has(loc);
      scene.add(world);
      wx = opts.weather || 'quang';
      minute = -1;
      redoShadow();
    },
    /** Dựng sẵn các nơi kế bên ([mã, bản đồ]) lúc người chơi đứng yên, để lần đầu qua cửa không khựng. */
    warm(list, opts) {
      clearTimeout(warming);
      const next = () => {
        warming = 0;
        if (dead || !list.length) return;
        if (performance.now() - lastDraw > 500) {
          const [loc, map] = list.shift(), had = built.get(loc);
          try { const made = build(loc, map, opts); if (made !== had && made.group !== world) upload(made); } catch { return; /* lỗi thật sẽ hiện khi mở nơi đó, view tự về SVG */ }
        }
        warming = setTimeout(next, 400);
      };
      list = [...list];
      warming = setTimeout(next, 900);
    },
    /** Người trong cảnh: [{ id, who, x, y, mood }]. */
    people(list) {
      // Chỉ dựng lại người có gì đó đổi (chỗ đứng, tâm trạng, ô).
      const next = new Map();
      list.forEach((n, i) => {
        const umb = umbOf(i + 1), spot = [n.who, n.x, n.y, umb].join(), old = people.get(n.id);
        if (old && old.spot === spot && old.mood === n.mood) { next.set(n.id, old); return; }
        const f = figure(PEOPLE[n.who], n.mood, personMat, { still: true, umb });
        f.position.set(n.x, 0, n.y * R);
        scene.add(f);
        next.set(n.id, { f, spot, mood: n.mood });
        if (!calm && n.mood !== 'bt' && old?.spot === spot) react(f, n.mood);
      });
      for (const [id, p] of people) if (next.get(id) !== p) { scene.remove(p.f); free(p.f); redoShadow(); }
      if (next.size !== people.size) redoShadow();
      people = next;
    },
    /** Người chơi: vị trí, pha bước chân, hướng; `talking`: gập ô lại để không che mặt người đối diện. */
    hero(def, x, y, { frame, dir, talking = false }) {
      const umb = talking ? '' : umbOf(0);
      if (def !== heroDef || hero.userData.umb !== umb) {
        const was = hero?.rotation.y || 0;
        if (hero) { scene.remove(hero); free(hero); }
        hero = figure(def, 'bt', personMat, { umb });
        hero.userData.umb = umb; hero.rotation.y = was; heroDef = def;
        hero.traverse(m => { if (m.isMesh && m.material === personMat) m.castShadow = level > 3; });
        scene.add(hero);
      }
      const dx = x - hero.position.x, dy = y - hero.position.z / R;
      const dirAngle = { down: 0, up: Math.PI, left: -Math.PI / 2, right: Math.PI / 2 }[dir] ?? 0;
      turn = frame && Math.hypot(dx, dy) > 0.05 && Math.hypot(dx, dy) < 40 ? Math.atan2(dx, dy) : dirAngle;
      hero.position.set(x, 0, y * R);
      walking = frame > 0;
      hero.userData.pose(frame);
    },
    /** Ánh sáng theo phút trong game (chỉ tính lại khi sang phút khác, rồi tự vẽ lại ở khung hình sau). */
    light(t) {
      if (Math.floor(t) === minute) return;
      minute = Math.floor(t);
      const { night: dark, ...now } = lightAt(t, wx), l = indoor ? ROOM : now, n = indoor ? 0 : dark;
      sun.color.copy(l.sun); sun.intensity = l.sunPower;
      hemi.color.copy(l.sky); hemi.groundColor.copy(l.ground); hemi.intensity = l.skyPower;
      scene.background = indoor ? ROOM.back : l.sky;
      for (const f of night) f(dark);
      redoShadow();
      // Trời tối thì người sáng hơn cảnh một chút để vẫn thấy mặt.
      personMat.color.setRGB(1 + n * 0.9, 1 + n * 0.6, 1 + n * 0.3);
      if (!raf && !walking) raf = requestAnimationFrame(ease);
    },
    /** Đặt camera theo góc trên trái `cam` và khung nhìn `vw` của màn chơi, rồi vẽ. */
    view([cx, cy], vw, t) {
      this.light(t);
      const x = cx + vw.w / 2, z = (cy + vw.h / 2) * R;
      Object.assign(camera, { left: -vw.w / 2, right: vw.w / 2, top: vw.h / 2, bottom: -vw.h / 2 });
      camera.position.set(x, 1500, z + 1500);
      camera.lookAt(x, 0, z);
      camera.updateProjectionMatrix();
      // Vùng tính bóng vừa đủ khung nhìn (cộng phần bóng của vật nằm ngoài mép); màn hẹp thì bản đồ bóng nhỏ theo.
      const half = Math.ceil((vw.w / 2 + 170) / 40) * 40;
      if (half !== shadowHalf) {
        shadowHalf = half;
        Object.assign(sun.shadow.camera, { left: -half, right: half, top: 520, bottom: -520, near: 10, far: 2400 });
        sun.shadow.camera.updateProjectionMatrix();
        sun.shadow.mapSize.set(half > 400 ? 2048 : 1536, half > 400 ? 2048 : 1536);
        sun.shadow.map?.dispose(); sun.shadow.map = null;
        redoShadow();
      }
      // Nắng đi từ phải (đông) sang trái (tây) trong ngày, luôn hơi chếch về phía trước để mặt tiền sáng.
      const a = indoor ? -0.4 : Math.max(-1, Math.min(1, (t - 750) / 340));
      const sx = Math.round(x / 40) * 40, sz = Math.round(z / 40) * 40;
      if (snap !== `${sx},${sz}`) { snap = `${sx},${sz}`; redoShadow(); }
      sun.target.position.set(sx, 0, sz);
      sun.position.set(sx - a * 520, 820, sz + 400);
      watch();
      cancelAnimationFrame(raf);
      ease();
    },
    resize(w, h) {
      if (w === size[0] && h === size[1]) return;
      size = [w, h];
      fitLevel();
    },
    close() {
      dead = true;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(act);
      clearTimeout(warming);
      canvas.removeEventListener('webglcontextlost', lost);
      for (const b of built.values()) free(b.group);
      for (const p of people.values()) free(p.f);
      if (hero) free(hero);
      dropGlow();
      personMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
