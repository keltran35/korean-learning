// "Một năm ở Seoul", bản vẽ 3D (three.js, tải lười khi mở Seoul). Chỉ lo phần hình: luật chơi, va chạm, vùng chạm
// vẫn tính trên bản đồ phẳng của src/seoul/lib/map.js. Nơi chưa dựng 3D (không có trong PLACES_3D), máy không có WebGL
// hoặc mất WebGL giữa chừng thì src/seoul/view/town.js vẽ bằng SVG (seoul-art.js) như cũ.
//
// Camera trực giao nghiêng 45°: điểm bản đồ (x, y) cao h đặt ở thế giới (x, h·√2, y·√2) thì hiện đúng ở (x, y − h)
// trên khung nhìn, y như bản SVG. Nhờ vậy chạm, bong bóng lời nói, dấu 💬 không phải tính lại.
import { PLACES_3D, INDOOR, puddles } from './places.js';
import { BUILD } from './props.js';
import {
  WebGLRenderer, PCFShadowMap, Scene, OrthographicCamera, DirectionalLight, HemisphereLight, AmbientLight, MeshLambertMaterial, WebGLRenderTarget,
} from 'three';
import { isGlow, kit, R, dropGlow } from './kit.js';
import { UMBRELLAS, figure } from './figure.js';
import { PEOPLE } from '../art/people.js';
import { lightAt, ROOM } from './light.js';

/** Nơi đã có bản 3D. */
export const has3d = loc => Object.hasOwn(PLACES_3D, loc);
/** Loại đồ vật đã có cách dựng (test kiểm tra nơi 3D không thiếu loại nào). */
export const KINDS_3D = Object.keys(BUILD);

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
