// Ánh sáng theo giờ trong game và thời tiết.
import { Color } from 'three';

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
export const ROOM = { sun: new Color('#fff2df'), sunPower: 1.75, sky: new Color('#ffffff'), ground: new Color('#d8c9b8'), skyPower: 2.05, back: new Color('#232a38') };
