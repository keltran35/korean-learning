// Nhân vật 3D: hình dáng, nét mặt, tay, ô.
import { SKIN } from '../art/people.js';
import { Group, Mesh, CapsuleGeometry, CylinderGeometry, SphereGeometry, BoxGeometry, TorusGeometry, CircleGeometry, MeshBasicMaterial } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { place, paint, rounded, glowTexture } from './kit.js';

// ---- Nhân vật

const FACE = { bt: 0, vui: 1, ngac: 2, buc: 3 };
/** Tay theo tâm trạng (người đứng yên): [nghiêng ra ngoài, đưa ra trước] của tay trái, tay phải. */
const ARMS = { bt: [[-0.2, 0], [0.2, 0]], vui: [[-0.3, 0], [2.45, 0]], ngac: [[-0.2, 0], [0.1, -2.2]], buc: [[-0.75, 0], [0.75, 0]] };
export const UMBRELLAS = ['#f4b63f', '#d8574a', '#4c8fd0', '#58a36b', '#b57edc'];
/**
 * Dựng một người từ bộ mô tả trong PEOPLE; trả về nhóm có tay chân cử động được (`pose`).
 * `still`: người đứng yên, gộp thành một lưới để đỡ tốn lệnh vẽ (không có `pose`). `umb`: màu ô đang che, '' là không có.
 */
export function figure(p, mood, mat, { still = false, umb = '' } = {}) {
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
