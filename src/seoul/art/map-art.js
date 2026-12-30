// Bản đồ vẽ phẳng SVG (máy không có WebGL): sàn, đồ vật, người đi bộ.
import { PEOPLE, person } from './people.js';

// ---- Thế giới đi lại (nhìn từ trên xuống 3/4, bản đồ ở src/seoul/lib/map.js)

/** Cỡ nhân vật khi đi lại (so với ô 100×186 có chân). */
export const WALK_SCALE = 0.4;
const FIG_H = 186;

/**
 * Nhân vật đứng/đi, chân ở (x, y). `frame`: pha bước chân (0 = đứng yên), `dir`: 'down' | 'up' | 'left' | 'right'.
 */
export function walker(who, x, y, { frame = 0, dir = 'down', mood = 'bt' } = {}) {
  const p = typeof who === 'string' ? PEOPLE[who] : who;
  if (!p) return '';
  const a = Math.sin(frame) * 16, bob = frame ? Math.abs(Math.cos(frame)) * 3 : 0;
  const legs = p.legs || '#3d4450';
  const leg = (cx, ang) => `<g transform="rotate(${ang.toFixed(1)} ${cx} 140)"><rect x="${cx - 7}" y="136" width="14" height="40" rx="6" fill="${legs}"/><rect x="${cx - 9}" y="172" width="20" height="10" rx="5" fill="#2b2b2b"/></g>`;
  const s = WALK_SCALE, flip = dir === 'left' ? -1 : 1;
  return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="15" ry="5" fill="#000" opacity=".18"/>
    <g transform="translate(${x.toFixed(1)} ${(y - FIG_H * s - bob).toFixed(1)}) scale(${flip * s} ${s}) translate(-50 0)">${leg(40, a)}${leg(60, -a)}${person(p, mood, dir === 'up')}</g>`;
}

/** Khối đồ vật nhìn 3/4: mặt trên (sáng) + mặt trước (tối), chiếm sàn `box` = [x, y, rộng, sâu], cao `h`. */
const block = ([x, y, w, d], h, top, front) => `<rect x="${x}" y="${y - h}" width="${w}" height="${d}" fill="${top}"/><rect x="${x}" y="${y + d - h}" width="${w}" height="${h}" fill="${front}"/>`;
const label = (x, y, text, size = 10, fill = '#fff') => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" font-weight="700" fill="${fill}">${text}</text>`;
const closedSign = x => `<g transform="translate(${x} 150)"><rect x="-26" y="-12" width="52" height="20" rx="4" fill="#fff6e0" stroke="#c0392b" stroke-width="2"/>${label(0, 2, '준비 중', 10, '#c0392b')}</g>`;

/** Mặt tiền một toà nhà: mái (mặt trên) + tường trước có cửa ở `door`. */
function building([x, y, w, d], h, { roof, wall, sign, signBg, signFg = '#fff', door, win = '#cfe8f7', extra = '', plain = false }) {
  const top = y - h, face = y + d - h, base = y + d;
  const wins = plain ? '' : Array.from({ length: Math.floor((w - 20) / 34) }, (_, i) => x + 14 + i * 34).filter(wx => Math.abs(wx + 11 - door) > 34)
    .map(wx => `<rect x="${wx}" y="${base - 66}" width="22" height="30" rx="2" fill="${win}" stroke="#fff" stroke-width="2"/><path d="M${wx + 4} ${base - 62} V${base - 42}" stroke="#fff" stroke-width="2" opacity=".45"/>`).join('');
  return `<ellipse cx="${x + w / 2}" cy="${base + 5}" rx="${w * .56}" ry="10" fill="#26313b" opacity=".18"/>
    <rect x="${x}" y="${top}" width="${w}" height="${d}" fill="${roof}" stroke="#34404b" stroke-opacity=".12" stroke-width="2"/><rect x="${x}" y="${top + d - 6}" width="${w}" height="6" fill="#000" opacity=".12"/>
    <rect x="${x}" y="${face}" width="${w}" height="${h}" fill="${wall}" stroke="#34404b" stroke-opacity=".16" stroke-width="2"/>
    <path d="M${x + 4} ${face + 3} H${x + w - 4}" stroke="#fff" stroke-width="3" opacity=".42"/>
    <rect x="${x + 10}" y="${face + 8}" width="${w - 20}" height="22" rx="4" fill="${signBg}"/>${label(x + w / 2, face + 24, sign, 13, signFg)}
    ${extra}${wins}
    <rect x="${door - 22}" y="${base - 58}" width="44" height="58" rx="3" fill="#9fc6dd" stroke="#5a6b7c" stroke-width="3"/><rect x="${door - 16}" y="${base - 51}" width="32" height="20" rx="2" fill="#d9eff5" opacity=".78"/><path d="M${door} ${base - 58} V${base}" stroke="#5a6b7c" stroke-width="2"/><circle cx="${door + 15}" cy="${base - 24}" r="2" fill="#f5d27a"/>`;
}

function tree(x, y, season = 'spring') {
  const crowns = {
    spring: ['#79bf77', '#60aa65'], summer: ['#3d9a56', '#2d8248'],
    autumn: ['#dc9145', '#b96d38'], winter: ['#dce7e4', '#c4d4d1'],
  }[season] || ['#79bf77', '#60aa65'];
  const trunk = `<rect x="${x - 4}" y="${y - 30}" width="8" height="32" fill="#8b5e3c"/><ellipse cx="${x}" cy="${y + 2}" rx="12" ry="4" fill="#000" opacity=".15"/>`;
  if (season === 'winter') return `${trunk}<path d="M${x} ${y - 24} V${y - 64} M${x} ${y - 46} L${x - 18} ${y - 60} M${x} ${y - 40} L${x + 18} ${y - 55} M${x} ${y - 54} L${x - 11} ${y - 68} M${x} ${y - 50} L${x + 12} ${y - 66}" fill="none" stroke="#765c4b" stroke-width="5" stroke-linecap="round"/><circle cx="${x - 14}" cy="${y - 59}" r="5" fill="#fff"/><circle cx="${x + 16}" cy="${y - 54}" r="5" fill="#fff"/>`;
  return `${trunk}<circle cx="${x}" cy="${y - 46}" r="24" fill="${crowns[0]}"/><circle cx="${x - 14}" cy="${y - 34}" r="14" fill="${crowns[1]}"/><circle cx="${x + 14}" cy="${y - 36}" r="15" fill="${crowns[1]}"/>`;
}

/** Hàng hoá vẽ trên mặt trước kệ (chỉ để trang trí; tên hàng đọc trong bảng bên dưới). */
function goodsRows(x, y, w, h, colors, shape) {
  let out = '';
  const rows = Math.max(1, Math.floor(h / 24));
  for (let r = 0; r < rows; r++) {
    const by = y + 22 + r * 24;
    out += `<rect x="${x + 2}" y="${by}" width="${w - 4}" height="3" fill="#9fb3c3"/>`;
    for (let i = 0; i < Math.floor((w - 8) / 14); i++) {
      const cx = x + 6 + i * 14, c = colors[(i + r) % colors.length];
      out += shape === 'chai' ? `<rect x="${cx}" y="${by - 17}" width="9" height="17" rx="3" fill="${c}"/>`
        : shape === 'com' ? `<path d="M${cx} ${by} L${cx + 5} ${by - 13} L${cx + 10} ${by} Z" fill="${c}"/><rect x="${cx + 2}" y="${by - 4}" width="6" height="3" fill="#1d1d1d"/>`
          : `<rect x="${cx}" y="${by - 15}" width="10" height="15" rx="2" fill="${c}"/>`;
    }
  }
  return out;
}

function propArt(p, { closed, cup, season, loc }) {
  const [x, y, w, d] = p.box, h = p.h;
  switch (p.kind) {
    case 'apt': return building(p.box, h, { roof: '#b9a382', wall: '#eadfca', sign: '행복아파트', signBg: '#5a6b7c', door: 125 });
    case 'store': return building(p.box, h, {
      roof: '#9fb3c3', wall: '#f7fafc', sign: '편의점 24', signBg: '#2a8fbd', door: 360, win: '#dff1fb',
      extra: `<rect x="${x}" y="${y + d - h + 30}" width="${w}" height="4" fill="#ffd23f"/>${closed.has('tien-loi') ? closedSign(360) : ''}`,
    });
    case 'cafe': return building(p.box, h, {
      roof: '#5a3a20', wall: '#7a4e2d', sign: '카페 봄 ☕', signBg: '#f4efe6', signFg: '#7a4e2d', door: 595, win: '#ffe8c9',
      extra: `<path d="M${x + 4} ${y + d - h + 34} H${x + w - 4} L${x + w - 12} ${y + d - h + 48} H${x + 12} Z" fill="#2f7d5b"/>${closed.has('ca-phe') ? closedSign(595) : ''}`,
    });
    case 'tree': return tree(x + w / 2, y + d, season);
    case 'pond': return `<ellipse cx="${x + w / 2}" cy="${y + d - 4}" rx="${w / 2}" ry="${d / 2 + 8}" fill="#477f9b" stroke="#e7f1e8" stroke-width="7"/><path d="M${x + 24} ${y + d - 12} Q${x + 58} ${y + d - 26} ${x + 90} ${y + d - 12}" fill="none" stroke="#9bd0d1" stroke-width="4" stroke-linecap="round"/>`;
    case 'lamp': return `<ellipse cx="${x + 4}" cy="${y + d}" rx="8" ry="3" fill="#000" opacity=".15"/><rect x="${x + 2}" y="${y + d - h}" width="4" height="${h}" fill="#4c5763"/><rect x="${x + 2}" y="${y + d - h}" width="22" height="3" fill="#4c5763"/><rect x="${x + 13}" y="${y + d - h + 3}" width="13" height="4" rx="2" fill="#fff3d6"/>`;
    case 'flowerbed': return `${block(p.box, h, season === 'winter' ? '#eef4f4' : '#6f9a55', '#a5633f')}${season === 'winter' ? '' : Array.from({ length: Math.floor(w / 9) }, (_, i) => `<circle cx="${x + 6 + i * 9}" cy="${y - h + 6 + (i % 2) * 8}" r="4" fill="${['#e8606b', '#f4b63f', '#f08aa8', '#fff'][i % 4]}"/>`).join('')}`;
    case 'pavilion': return `${block([x, y, w, d], 8, '#d8c3a0', '#9aa3ab')}${[x + 8, x + w - 14].map(px => `<rect x="${px}" y="${y + d - 60}" width="6" height="54" fill="#b5483a"/>`).join('')}<path d="M${x - 14} ${y + d - 54} Q${x + 10} ${y + d - 62} ${x + 26} ${y - h + 40} H${x + w - 26} Q${x + w - 10} ${y + d - 62} ${x + w + 14} ${y + d - 54} Z" fill="${season === 'winter' ? '#eef3f6' : '#4f5d68'}"/><rect x="${x - 4}" y="${y + d - 57}" width="${w + 8}" height="6" fill="#3f8a6d"/>`;
    case 'park-bench': return `${block(p.box, h, '#a76f43', '#70482f')}<rect x="${x + 8}" y="${y + d - 4}" width="6" height="6" fill="#596270"/><rect x="${x + w - 14}" y="${y + d - 4}" width="6" height="6" fill="#596270"/>`;
    case 'bench': return `${block(p.box, h, '#b07a4a', '#8a5a36')}<rect x="${x + 8}" y="${y + d - 4}" width="6" height="6" fill="#596270"/><rect x="${x + w - 14}" y="${y + d - 4}" width="6" height="6" fill="#596270"/>
      <rect x="${x - 14}" y="${y - 70}" width="4" height="${70 + d}" fill="#596270"/><rect x="${x - 26}" y="${y - 84}" width="40" height="18" rx="3" fill="#3d6fb6"/>${label(x - 6, y - 71, '버스', 10)}`;
    case 'subway': return `<rect x="${x}" y="${y - h}" width="${w}" height="${d}" fill="#7d8a95"/>
      ${Array.from({ length: 7 }, (_, i) => `<rect x="${x + 14}" y="${y - h + 6 + i * 10}" width="${w - 28}" height="6" fill="${['#9aa6b0', '#8d99a3', '#808c96', '#737f89', '#66727c', '#59656f', '#4c5862'][i]}"/>`).join('')}
      <rect x="${x}" y="${y - h}" width="10" height="${d + h}" fill="#5d6873"/><rect x="${x + w - 10}" y="${y - h}" width="10" height="${d + h}" fill="#5d6873"/>
      <rect x="${x}" y="${y + d - h}" width="${w}" height="${h}" fill="#5d6873"/>
      <rect x="${x + w + 4}" y="${y - 120}" width="5" height="${120 + d - h}" fill="#596270"/>
      <rect x="${x + w - 64}" y="${y - 136}" width="86" height="30" rx="5" fill="#2e7d4f"/><circle cx="${x + w - 50}" cy="${y - 121}" r="9" fill="#fff"/>${label(x + w - 50, y - 117, '2', 10, '#2e7d4f')}
      ${label(x + w - 6, y - 123, p.sign || '강남역', 10)}${label(x + w - 6, y - 111, p.exit || '3번 출구', 8, '#dff3e6')}`;
    case 'office': return building(p.box, h, {
      roof: '#7d8fa3', wall: '#c9d6e3', sign: '서울무역', signBg: '#24476b', door: 145, win: '#9cc3e6',
      extra: Array.from({ length: 2 }, (_, r) => Array.from({ length: 6 }, (_, i) => `<rect x="${x + 16 + i * 38}" y="${y + d - h + 40 + r * 28}" width="26" height="18" rx="2" fill="#9cc3e6" stroke="#fff" stroke-width="2"/>`).join('')).join(''),
    });
    case 'restaurant': return building(p.box, h, {
      roof: '#a0522d', wall: '#f6e7cf', sign: '엄마손 식당', signBg: '#c0392b', door: 400, win: '#ffe1b3',
      extra: `<path d="M${x + 4} ${y + d - h + 34} H${x + w - 4} L${x + w - 12} ${y + d - h + 46} H${x + 12} Z" fill="#c0392b"/>${closed.has('quan-an') ? closedSign(400) : ''}`,
    });
    case 'bank': return building(p.box, h, { roof: '#8a94a0', wall: '#eef1f4', sign: '은행 · 우체국', signBg: '#2e7d4f', door: 570 });
    case 'hospital': return building(p.box, h, {
      roof: '#93a9b4', wall: '#f4f8fa', sign: '병원 · 약국', signBg: '#2a8f9b', door: 835, win: '#bfe3ea',
      extra: `${[746, 786, 858, 898].map(wx => `<rect x="${wx}" y="94" width="28" height="24" rx="2" fill="#bfe3ea" stroke="#fff" stroke-width="2"/>`).join('')}<g fill="#d8473d"><rect x="832" y="86" width="8" height="26" rx="1"/><rect x="823" y="95" width="26" height="8" rx="1"/></g>`,
    });
    case 'villa-new': return building(p.box, h, {
      roof: '#9aabb8', wall: '#e6ebef', sign: '한빛원룸', signBg: '#2f6f8f', door: 796, plain: true,
      extra: [[738, 88, 20], [770, 88, 20], [802, 88, 20], [834, 88, 20], [738, 142, 24], [830, 142, 24]].map(([wx, wy, ww]) => `<rect x="${wx}" y="${wy}" width="${ww}" height="26" rx="2" fill="#b5dbea" stroke="#fff" stroke-width="2"/>`).join(''),
    });
    case 'villa-old': return building(p.box, h, {
      roof: '#8aa694', wall: '#cf9a7a', sign: '언덕빌라', signBg: '#6b4a3a', door: 1106, plain: true,
      extra: [[1056, 100, 20], [1090, 100, 20], [1124, 100, 20], [1054, 142, 28], [1136, 142, 28]].map(([wx, wy, wh]) => `<rect x="${wx}" y="${wy}" width="22" height="${wh}" rx="2" fill="#bcd7df" stroke="#f1e4d3" stroke-width="2"/>`).join(''),
    });
    case 'agency': return building(p.box, h, {
      roof: '#c2a68a', wall: '#f7efe2', sign: '부동산', signBg: '#c9566b', door: 956, plain: true,
      extra: [902, 988].map((wx, s) => `<rect x="${wx}" y="130" width="22" height="44" rx="2" fill="#cfe6ee" stroke="#a8475a" stroke-width="2"/>${Array.from({ length: 6 }, (_, i) => `<rect x="${wx + 3 + (i % 2) * 9}" y="${134 + Math.floor(i / 2) * 13}" width="7" height="9" fill="${['#fffdf6', '#fff0a8', '#ffd9d9'][(i + s) % 3]}"/>`).join('')}`).join(''),
    });
    case 'agency-desk': return `${block(p.box, h, '#cda274', '#a97c50')}<rect x="${x + 6}" y="${y - h - 20}" width="30" height="22" rx="2" fill="#2b2f36"/><rect x="${x + 9}" y="${y - h - 17}" width="24" height="14" fill="#cfeef2"/><rect x="${x + w - 34}" y="${y - h + 8}" width="20" height="14" fill="#fff" stroke="#b9c3ce"/><rect x="${x + w - 60}" y="${y - h + 8}" width="14" height="12" rx="2" fill="#c9566b"/>`;
    case 'low-table': return `${w < 82 ? '' : [[x - 14, y + d / 2], [x + w + 14, y + d / 2], [x + w / 2, y + d + 8]].map(([cx, cy]) => `<ellipse cx="${cx}" cy="${cy}" rx="12" ry="8" fill="#e2a64a"/>`).join('')}${block(p.box, h, '#b98556', '#8f6040')}<circle cx="${x + 18}" cy="${y - h + d / 2}" r="4" fill="#fbf6ec"/><circle cx="${x + w - 18}" cy="${y - h + d / 2}" r="4" fill="#fbf6ec"/>`;
    case 'bed': return `${block(p.box, h, '#fbf8f1', '#a9794f')}<rect x="${x + 6}" y="${y - h + 8}" width="20" height="${d - 16}" rx="5" fill="#fff" stroke="#dcd6c8"/><rect x="${x + 34}" y="${y - h}" width="${w - 34}" height="${d + 8}" rx="4" fill="#7f9fc4"/><rect x="${x + 34}" y="${y - h}" width="12" height="${d + 8}" rx="4" fill="#e8eef6"/>`;
    case 'wardrobe': { const c = loc === 'phong-re' ? ['#a06f48', '#8b5e3c', '#6d472c'] : ['#f7f4ee', '#e4ded2', '#c4bcab']; return `${block(p.box, h, c[0], c[1])}<path d="M${x + w / 2} ${y + d - h + 4} V${y + d - 4}" stroke="${c[2]}" stroke-width="2"/><rect x="${x + w / 2 - 6}" y="${y + d - h / 2}" width="3" height="12" fill="#c8a24a"/><rect x="${x + w / 2 + 3}" y="${y + d - h / 2}" width="3" height="12" fill="#c8a24a"/>`; }
    case 'kitchenette': return `${block(p.box, h, '#f4f6f7', loc === 'phong-re' ? '#cbb48d' : '#d3dce2')}<rect x="${x + 8}" y="${y - h + 6}" width="30" height="13" rx="3" fill="#aab5be"/><rect x="${x + 56}" y="${y - h + 5}" width="32" height="15" rx="2" fill="#2f343a"/><ellipse cx="${x + 72}" cy="${y - h + 8}" rx="9" ry="5" fill="#c9566b"/><path d="M${x + w / 3} ${y + d - h + 5} V${y + d - 3} M${x + w * 2 / 3} ${y + d - h + 5} V${y + d - 3}" stroke="#a5b0b8"/>`;
    case 'washer': return `${block(p.box, h, '#fbfcfd', '#e6ebef')}<circle cx="${x + w / 2}" cy="${y + d - 18}" r="11" fill="#9aa7b2"/><circle cx="${x + w / 2}" cy="${y + d - 18}" r="8" fill="#5f8fb0"/>`;
    case 'boiler': return `<rect x="${x + w / 2 - 4}" y="0" width="8" height="${y + d - h + 6}" fill="#c3ccd4"/><rect x="${x}" y="${y + d - h + 4}" width="${w}" height="46" rx="3" fill="#efe9dc" stroke="#cfc6b2"/><rect x="${x + 7}" y="${y + d - h + 10}" width="${w - 14}" height="10" fill="#4a525b"/><rect x="${x + 10}" y="${y + d - h + 13}" width="6" height="4" fill="#e0533f"/>${label(x + w / 2, y + d - h + 36, '보일러', 8, '#6b4a3a')}${[6, 16, 26].map(a => `<rect x="${x + a}" y="${y + d - h + 50}" width="3" height="${h - 50}" fill="#c07f4e"/>`).join('')}`;
    case 'bank-counter': return `${block(p.box, h, '#dfe9e2', '#2e7d4f')}<rect x="${x + 10}" y="${y - h - 18}" width="32" height="22" rx="2" fill="#2b2f36"/><rect x="${x + 13}" y="${y - h - 15}" width="26" height="15" fill="#9fe2bf"/>${label(x + w / 2, y + d - h + 26, '은행', 13)}`;
    case 'post-counter': return `${block(p.box, h, '#f6e3df', '#d8473d')}<rect x="${x + 132}" y="${y - h + 4}" width="30" height="14" rx="2" fill="#aeb8c1"/><rect x="${x + 138}" y="${y - h + 16}" width="18" height="6" fill="#9fe2bf"/>${label(x + w / 2, y + d - h + 26, '우체국', 13)}`;
    case 'clinic-desk': return `${block(p.box, h, '#e3f1f3', '#2a8f9b')}<rect x="${x + 10}" y="${y - h - 18}" width="32" height="22" rx="2" fill="#2b2f36"/><rect x="${x + 13}" y="${y - h - 15}" width="26" height="15" fill="#cfeef2"/>${label(x + w / 2, y + d - h + 26, '접수', 13)}`;
    case 'pharmacy-counter': return `${block(p.box, h, '#e6f3e4', '#4c9a56')}${label(x + w / 2, y + d - h + 26, '약국', 13)}<rect x="${x + 12}" y="${y - h + 4}" width="20" height="14" rx="2" fill="#fff" stroke="#4c9a56"/><rect x="${x + 98}" y="${y - h - 4}" width="12" height="20" rx="3" fill="#f39a3d"/>`;
    case 'doctor-desk': return `${block(p.box, h, '#e9dcc6', '#c5ab85')}<rect x="${x + 6}" y="${y - h - 20}" width="30" height="22" rx="2" fill="#2b2f36"/><rect x="${x + 9}" y="${y - h - 17}" width="24" height="14" fill="#cfeef2"/><rect x="${x + w - 28}" y="${y - h + 6}" width="18" height="14" fill="#fff" stroke="#b9c3ce"/>`;
    case 'exam-bed': return `${block(p.box, h, '#bfe0e6', '#e8eef1')}<rect x="${x + 4}" y="${y - h + 4}" width="18" height="${d - 8}" rx="4" fill="#fff"/>`;
    case 'wall-clinic': return block(p.box, h, '#b9cfd4', '#d9e8eb');
    case 'wait-chairs': return Array.from({ length: 4 }, (_, i) => `<rect x="${x + i * (w / 4) + 2}" y="${y - h}" width="${w / 4 - 4}" height="20" rx="4" fill="#4c8fb0"/><rect x="${x + i * (w / 4) + 2}" y="${y + 2}" width="${w / 4 - 4}" height="14" rx="3" fill="#6bb0cf"/>`).join('') + `<rect x="${x}" y="${y + 16}" width="${w}" height="4" fill="#59656f"/><rect x="${x + 8}" y="${y + 18}" width="4" height="8" fill="#59656f"/><rect x="${x + w - 12}" y="${y + 18}" width="4" height="8" fill="#59656f"/>`;
    case 'atm': return `${block(p.box, h, '#dfe5ea', '#3d6fb6')}<rect x="${x + 7}" y="${y + d - h + 16}" width="${w - 14}" height="18" rx="2" fill="#cfeaf6"/><rect x="${x + 11}" y="${y + d - h + 40}" width="${w - 22}" height="4" fill="#1c2b44"/>${label(x + w / 2, y + d - h + 12, 'ATM', 10)}`;
    case 'number-machine': return `${block(p.box, h, '#eef2f5', '#c2ccd4')}<rect x="${x + 4}" y="${y + d - h + 5}" width="${w - 8}" height="12" rx="2" fill="#2b3037"/>${label(x + w / 2, y + d - h + 14, '번호표', 7, '#ffcf33')}<rect x="${x + 8}" y="${y + d - h + 21}" width="${w - 16}" height="9" fill="#fff"/>`;
    case 'form-table': return `${block([x, y + 6, w, d - 12], h, '#e3cba2', '#b98f5c')}${[12, 38, 64].map(a => `<rect x="${x + a}" y="${y - h + 11}" width="15" height="11" fill="#fff" stroke="#c9ced6"/>`).join('')}`;
    case 'mailbox': return `<rect x="${x + 4}" y="${y + d - 8}" width="${w - 8}" height="8" fill="#7a2620"/><rect x="${x}" y="${y + d - h}" width="${w}" height="${h - 6}" rx="8" fill="#d8362f"/><rect x="${x + 6}" y="${y + d - h + 12}" width="${w - 12}" height="4" fill="#4a1411"/>${label(x + w / 2, y + d - h + 30, '우편', 9)}`;
    case 'parcel': return `${block([x, y + 4, 34, d - 6], 26, '#d9b27c', '#c0935a')}${block([x + 34, y + 6, 28, d - 8], 18, '#e2c090', '#caa06a')}<rect x="${x + 14}" y="${y - 22}" width="6" height="${d + 20}" fill="#f3e6c8" opacity=".8"/>${block([x + 6, y + 6, 24, 14], 40, '#e6c79a', '#d0a670')}`;
    case 'ticket': return `${block(p.box, h, '#d0d6dd', '#3d6fb6')}<rect x="${x + 10}" y="${y + d - h + 8}" width="${w - 20}" height="18" rx="2" fill="#9fe2bf"/>${label(x + w / 2, y + d - h + 42, '충전', 10)}`;
    case 'gate': return `${block(p.box, h, '#9aa4ae', '#c2c9d0')}<rect x="${x + 4}" y="${y - h + 4}" width="${w - 8}" height="8" rx="2" fill="#ffd23f"/>`;
    // Màn hình đặt ở mép trái bàn để không che mặt người ngồi sau bàn.
    case 'desk': return `${block(p.box, h, '#d9c4a5', '#b8996f')}<rect x="${x + 6}" y="${y - h - 22}" width="36" height="24" rx="2" fill="#2b2f36"/><rect x="${x + 9}" y="${y - h - 19}" width="30" height="16" fill="${p.boss ? '#9cc3e6' : '#9fe2bf'}"/><rect x="${x + 21}" y="${y - h + 2}" width="6" height="4" fill="#2b2f36"/>
      ${p.boss ? label(x + w / 2, y + d - h + 20, '팀장', 10, '#5a3a20') : ''}`;
    case 'cabinet': return `${block(p.box, h, '#b5bec7', '#cfd6dd')}<path d="M${x} ${y + d - h + h / 2} H${x + w}" stroke="#9aa4ae" stroke-width="2"/><rect x="${x + w / 2 - 6}" y="${y + d - h + 12}" width="12" height="3" fill="#596270"/><rect x="${x + w / 2 - 6}" y="${y + d - h + h / 2 + 12}" width="12" height="3" fill="#596270"/>`;
    case 'printer': return `${block(p.box, h, '#e4e8ec', '#c2c9d0')}<rect x="${x + 8}" y="${y - h - 2}" width="${w - 16}" height="6" fill="#fff" stroke="#9aa4ae"/>${label(x + w / 2, y + d - h + 22, '프린터', 9, '#3d4652')}`;
    case 'water': return `${block([x, y, w, d], 32, '#f3f6f8', '#dfe5ea')}<rect x="${x + 4}" y="${y + d - 52}" width="${w - 8}" height="26" rx="6" fill="#8cc8ea"/><rect x="${x + 4}" y="${y + d - 25}" width="${w - 8}" height="11" rx="1" fill="#3a4048"/>`;
    case 'food-counter': return `${block(p.box, h, '#d8b48a', '#a0522d')}<rect x="${x + 14}" y="${y - h + 4}" width="28" height="18" rx="3" fill="#2b2f36"/><rect x="${x + 17}" y="${y - h + 7}" width="22" height="8" fill="#9fe2bf"/>${label(x + w / 2, y + d - h + 26, '계산', 12, '#fff')}`;
    case 'wall-lift': return `<rect x="${x}" y="${y}" width="150" height="${d}" fill="#596270"/><rect x="210" y="${y}" width="${w - 210}" height="${d}" fill="#596270"/><rect x="152" y="${y + 2}" width="56" height="${d - 2}" fill="#9aa4ae"/>`;
    case 'fridge': return `${block(p.box, h, '#c9d6e0', '#e3edf4')}<rect x="${x}" y="${y + d - h}" width="${w}" height="${h}" fill="none" stroke="#9fb3c3" stroke-width="3"/>
      ${goodsRows(x, y + d - h, w, h - 8, ['#fff', '#ffe08a', '#c7ecff', '#ffb3c1', '#b5e48c'], 'chai')}<path d="M${x + w / 2} ${y + d - h} V${y + d}" stroke="#9fb3c3" stroke-width="2"/>
      <rect x="${x + w / 2 - 24}" y="${y - h - 4}" width="48" height="16" rx="3" fill="#2a8fbd"/>${label(x + w / 2, y - h + 8, '음료')}`;
    case 'shelf-com': case 'shelf-mi': {
      const com = p.kind === 'shelf-com';
      return `${block(p.box, h, '#d5dde4', '#e9eef2')}${goodsRows(x, y + d - h, w, h, com ? ['#2d6a4f', '#40916c', '#e9c46a', '#f4a261'] : ['#e63946', '#f4a261', '#ffd166', '#8338ec', '#06d6a0'], com ? 'com' : 'hop')}
        <rect x="${x + w / 2 - 36}" y="${y - h - 4}" width="72" height="16" rx="3" fill="#2a8fbd"/>${label(x + w / 2, y - h + 8, com ? '김밥·도시락' : '라면·과자')}`;
    }
    case 'counter': return `${block(p.box, h, '#e1e8ee', '#2a8fbd')}<rect x="${x}" y="${y + d - h}" width="${w}" height="5" fill="#ffd23f"/>
      <rect x="${x + 12}" y="${y - h + 4}" width="34" height="22" rx="3" fill="#2b2f36"/><rect x="${x + 15}" y="${y - h + 7}" width="28" height="9" fill="#9fe2bf"/>
      ${label(x + w / 2 + 20, y + d - h + 26, '계산대', 12)}`;
    case 'cafe-counter': return `${block(p.box, h, '#c49a6c', '#8a5a36')}<rect x="${x + 80}" y="${y - h + 4}" width="28" height="22" rx="3" fill="#c8ccd2"/><rect x="${x + 83}" y="${y - h + 7}" width="22" height="8" fill="#2b2b2b"/>
      ${label(x + w / 2, y + d - h + 26, '주문하는 곳', 11, '#f4efe6')}`;
    case 'pickup': return `${block(p.box, h, '#c49a6c', '#8a5a36')}${label(x + w / 2, y + d - h + 26, '픽업', 11, '#f4efe6')}
      ${cup === 1 ? `<rect x="${x + 8}" y="${y - h + 8}" width="18" height="14" rx="4" fill="#ff7a59"/><circle cx="${x + 17}" cy="${y - h + 15}" r="3" fill="#fff"/><rect x="${x + 36}" y="${y - h - 6}" width="14" height="24" rx="2" fill="#e8d6bf"/><rect x="${x + 36}" y="${y - h + 2}" width="14" height="6" fill="#2f7d5b"/>` : ''}`;
    case 'table': return `<ellipse cx="${x + w / 2}" cy="${y + d - h + 8}" rx="${w / 2}" ry="${d / 2}" fill="#d9b88f"/><rect x="${x + w / 2 - 4}" y="${y + d - h + 8}" width="8" height="${h}" fill="#7a4e2d"/>
      <rect x="${x - 12}" y="${y + 4}" width="14" height="22" rx="3" fill="#2f7d5b"/><rect x="${x + w - 2}" y="${y + 4}" width="14" height="22" rx="3" fill="#2f7d5b"/>`;
    case 'plant': return `<rect x="${x + 4}" y="${y + d - 18}" width="${w - 8}" height="18" rx="3" fill="#b07a4a"/><circle cx="${x + w / 2}" cy="${y + d - 30}" r="16" fill="#2f7d5b"/><circle cx="${x + w / 2 - 8}" cy="${y + d - 40}" r="10" fill="#3f9b6a"/>`;
    case 'wall-bottom': {
      const [a, b] = p.gap || [60, 120];
      return `<rect x="${x}" y="${y}" width="${a}" height="${d}" fill="#596270"/><rect x="${b}" y="${y}" width="${w - b}" height="${d}" fill="#596270"/><rect x="${a + 2}" y="${y + 4}" width="${b - a - 4}" height="${d - 4}" fill="#8d6e63" opacity=".6"/>`;
    }
    case 'stall-fruit': return stall(p, '과일 가게', '#d8473d', ['#d8362f', '#f59331', '#e6cf6a', '#f7d23e', '#8a6b3d']);
    case 'stall-veg': return stall(p, '채소 가게', '#3f8f4e', ['#b98d5a', '#d9924a', '#ef7f2e', '#4f9a4a', '#dd3b32']);
    case 'stall-food': return stall(p, '이모네 분식', '#e07b2a', ['#c93a22', '#c93a22', '#d99a4e', '#e2b877']);
    case 'crate': return `${block(p.box, h, '#8cc46a', '#b98a55')}<path d="M${x} ${y + d - h / 2} H${x + w}" stroke="#8d6438" stroke-width="2"/>`;
    case 'handcart': return `${block([x + 6, y, w - 12, d], h, '#e0bd88', '#c99a62')}<rect x="${x}" y="${y + d - 8}" width="${w}" height="4" fill="#4f7cac"/>${[16, w - 18].map(a => `<circle cx="${x + a}" cy="${y + d}" r="6" fill="#2b3037"/>`).join('')}`;
    case 'market-sign': return `<rect x="${x + 5}" y="${y + d - h}" width="4" height="${h}" fill="#7a4e2d"/><rect x="${x + w - 9}" y="${y + d - h}" width="4" height="${h}" fill="#7a4e2d"/><rect x="${x}" y="${y + d - h}" width="${w}" height="28" rx="3" fill="${p.color || '#c0392b'}"/><rect x="${x + 3}" y="${y + d - h + 3}" width="${w - 6}" height="22" rx="2" fill="#fff3d6"/>${label(x + w / 2, y + d - h + 19, p.text || '행복시장', 13, '#b23222')}`;
    case 'ticket-counter': return `${block(p.box, h, '#efe6f7', '#4a2f6b')}<rect x="${x + 40}" y="${y + d - h + 12}" width="64" height="18" rx="3" fill="#ffcf33"/>${label(x + w / 2, y + d - h + 25, '매표소', 11, '#3a2457')}<rect x="${x + 12}" y="${y - h + 4}" width="26" height="18" rx="2" fill="#2b2f36"/>`;
    case 'snack-counter': return `${block(p.box, h, '#fbeedd', '#b8332b')}<rect x="${x + 34}" y="${y + d - h + 12}" width="56" height="18" rx="3" fill="#ffcf33"/>${label(x + w / 2, y + d - h + 25, '매점', 11, '#7a1f18')}
      <rect x="${x + 6}" y="${y - h - 14}" width="32" height="38" rx="3" fill="#d8362f"/><rect x="${x + 9}" y="${y - h - 6}" width="26" height="22" fill="#fff1c4"/>`;
    case 'stall-ramen': return stall(p, '한강 편의점', '#2c6e9b', ['#e2483d', '#f39a3d', '#f7cf4d', '#3fae7a', '#e2483d']);
    case 'railing': return `<rect x="${x}" y="${y + d - h}" width="${w}" height="3" fill="#e9eef2"/><rect x="${x}" y="${y + d - 7}" width="${w}" height="2" fill="#c3ccd4"/>${Array.from({ length: Math.floor(w / 20) + 1 }, (_, i) => `<rect x="${x + i * 20}" y="${y + d - h}" width="3" height="${h}" fill="#aeb9c3"/>`).join('')}`;
    case 'ramen-machine': return `${block(p.box, h, '#dfe5ea', '#aeb7bf')}${[0, 1].map(i => `<rect x="${x + 5 + i * 31}" y="${y + d - h + 5}" width="25" height="14" rx="2" fill="#2b3037"/><circle cx="${x + 11 + i * 31}" cy="${y + d - h + 12}" r="2.4" fill="#e2483d"/><rect x="${x + 16 + i * 31}" y="${y + d - h + 9}" width="11" height="6" fill="#9fe2bf"/>`).join('')}${label(x + w / 2, y + d - 6, '라면', 11, '#c0392b')}`;
    case 'picnic-table': return `${block([x, y + 8, w, d - 16], h, '#d8a46c', '#a9774a')}<rect x="${x + 4}" y="${y + d - 8}" width="${w - 8}" height="6" rx="2" fill="#b98a55"/>`;
    case 'bike': return [0, 62].map(o => `<g transform="translate(${o} 0)"><g fill="none" stroke="#2b3037" stroke-width="2.4"><circle cx="${x + 16}" cy="${y + d - 10}" r="10"/><circle cx="${x + 56}" cy="${y + d - 10}" r="10"/></g><path d="M${x + 16} ${y + d - 10} L${x + 28} ${y + d - 26} H${x + 48} L${x + 36} ${y + d - 10} Z M${x + 48} ${y + d - 26} L${x + 56} ${y + d - 10} M${x + 46} ${y + d - 32} h8" fill="none" stroke="${o ? '#e2704a' : '#2f9e77'}" stroke-width="3"/></g>`).join('');
    case 'sofa': return `<rect x="${x}" y="${y - h}" width="${w}" height="${h + 6}" rx="6" fill="#b0483f"/><rect x="${x + 8}" y="${y - 4}" width="${w - 16}" height="${d - 6}" rx="4" fill="#c65b50"/><rect x="${x}" y="${y - 10}" width="9" height="${d + 10}" rx="4" fill="#9c3d35"/><rect x="${x + w - 9}" y="${y - 10}" width="9" height="${d + 10}" rx="4" fill="#9c3d35"/>`;
    case 'poster': return `<rect x="${x}" y="${y + d - h}" width="${w}" height="${h}" rx="3" fill="#2b2438"/><rect x="${x + 3}" y="${y + d - h + 4}" width="${w - 6}" height="${h - 12}" fill="#26315e"/><circle cx="${x + w * 0.68}" cy="${y + d - h + 26}" r="8" fill="#ffe9a8"/><path d="M${x + 12} ${y + d - 9} Q${x + 22} ${y + d - 42} ${x + 32} ${y + d - 9} Z" fill="#141a33"/>${label(x + w / 2, y + d - h + 14, '고양이 탐정', 8)}`;
    default: return '';
  }
}

/** Sạp chợ: quầy gỗ có các khay hàng, mái bạt sọc và biển tên cao hơn đầu người bán. */
function stall({ box: [x, y, w, d], h }, name, color, goods) {
  const n = Math.round(w / 15), sw = w / n, gw = (w - 8) / goods.length, nw = Math.min(130, w - 30);
  return `${block([x, y, w, d], h, '#caa06c', '#a87b4c')}
    ${goods.map((c, i) => `<rect x="${x + 5 + i * gw}" y="${y - h + 4}" width="${gw - 3}" height="${d - 8}" rx="2" fill="#8d6438"/>${Array.from({ length: Math.floor((gw - 6) / 8) * 3 }, (_, k) => { const per = Math.floor((gw - 6) / 8); return `<circle cx="${x + 10 + i * gw + (k % per) * 8}" cy="${y - h + 10 + Math.floor(k / per) * 8}" r="4" fill="${c}"/>`; }).join('')}`).join('')}
    <rect x="${x + 1}" y="${y - 112}" width="4" height="${112}" fill="#7a5a3a"/><rect x="${x + w - 5}" y="${y - 112}" width="4" height="${112}" fill="#7a5a3a"/>
    ${Array.from({ length: n }, (_, i) => `<path d="M${x + i * sw} ${y - 114} h${sw} v18 q${-sw / 2} 9 ${-sw} 0 Z" fill="${i % 2 ? '#fdf6ea' : color}"/>`).join('')}
    <rect x="${x + (w - nw) / 2}" y="${y - 142}" width="${nw}" height="24" rx="4" fill="${color}"/>${label(x + w / 2, y - 125, name, 13)}`;
}

/** Sàn, tường, mặt đường (vẽ dưới mọi thứ). */
function floorArt(loc, map, season = 'spring') {
  const street = {
    spring: { sky: '#b7c7db', paving: '#ddd5c8', grout: '#cbc2b2', road: '#5b6470' },
    summer: { sky: '#9dc8dd', paving: '#d1d2c2', grout: '#bec5b8', road: '#59636a' },
    autumn: { sky: '#d7b99f', paving: '#d8cdb8', grout: '#c6baa3', road: '#5d6268' },
    winter: { sky: '#c4d1dc', paving: '#e1e4e4', grout: '#c9d1d4', road: '#59616b' },
  }[season] || { sky: '#b7c7db', paving: '#ddd5c8', grout: '#cbc2b2', road: '#5b6470' };
  if (loc === 'ga') {
    return `<rect width="${map.w}" height="${map.h}" fill="#d9dde2"/>
      <g stroke="#c6ccd3">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40 + 20} 60 V240"/>`).join('')}${Array.from({ length: 5 }, (_, j) => `<path d="M0 ${80 + j * 40} H${map.w}"/>`).join('')}</g>
      <rect width="${map.w}" height="60" fill="#8b95a1"/><g fill="#a4adb8">${Array.from({ length: 6 }, (_, i) => `<rect x="140" y="${4 + i * 10}" width="80" height="5"/>`).join('')}</g>
      <rect x="230" y="12" width="110" height="30" rx="5" fill="#2e7d4f"/>${label(285, 32, '강남역', 13)}
      <rect x="0" y="200" width="130" height="24" fill="#7d8a95"/><rect x="230" y="200" width="130" height="24" fill="#7d8a95"/>
      <rect x="60" y="240" width="240" height="280" fill="#c9ccd1"/><rect x="60" y="240" width="6" height="280" fill="#ffd23f"/><rect x="294" y="240" width="6" height="280" fill="#ffd23f"/>
      ${[0, 300].map(tx => `<rect x="${tx}" y="240" width="60" height="280" fill="#3b3f46"/><path d="M${tx + 16} 240 V520 M${tx + 44} 240 V520" stroke="#8d939b" stroke-width="3"/>
        <rect x="${tx + 6}" y="300" width="48" height="200" rx="8" fill="#e8ecef"/><rect x="${tx + 6}" y="300" width="48" height="12" fill="#2e7d4f"/>
        ${[330, 390, 450].map(dy => `<rect x="${tx + (tx ? 6 : 44)}" y="${dy}" width="10" height="34" fill="#8fb8d8"/>`).join('')}`).join('')}
      <rect x="62" y="244" width="96" height="18" rx="3" fill="#1f5c3a"/>${label(110, 257, '← 교대·서초 방면', 9)}
      <rect x="202" y="244" width="96" height="18" rx="3" fill="#1f5c3a"/>${label(250, 257, '역삼·선릉 방면 →', 9)}
      <rect x="138" y="458" width="84" height="30" rx="4" fill="#3f7d3a"/>${label(180, 472, '주말 노선', 10)}${label(180, 483, '공원·시장·영화관·한강', 7, '#dcefd6')}`;
  }
  if (loc === 'cho') {
    return `<rect width="${map.w}" height="${map.h}" fill="${street.paving}"/>
      <g stroke="${street.grout}">${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 40} 150 V${map.h}"/>`).join('')}<path d="M0 232 H640 M0 294 H640 M0 356 H640"/></g>
      <rect width="${map.w}" height="150" fill="${street.sky}"/>
      ${Array.from({ length: 6 }, (_, i) => `<rect x="${-30 + i * 118}" y="${28 - (i % 3) * 10}" width="114" height="${122 + (i % 3) * 10}" fill="${['#e7d3b4', '#d6c3b0', '#ead9c4'][i % 3]}"/><rect x="${-18 + i * 118}" y="96" width="90" height="54" fill="#8c959e"/>`).join('')}
      <rect x="284" y="406" width="72" height="22" rx="4" fill="#2e7d4f"/>${label(320, 421, '🚇 강남역', 10)}`;
  }
  if (loc === 'song-han') {
    const grass = { spring: '#a9c98f', summer: '#82b878', autumn: '#c4b17b', winter: '#d4e0df' }[season] || '#a9c98f';
    return `<rect width="${map.w}" height="${map.h}" fill="${grass}"/>
      <rect width="${map.w}" height="50" fill="${street.sky}"/>
      ${Array.from({ length: 13 }, (_, i) => `<rect x="${i * 50 - 4}" y="${10 + ((i * 7) % 5) * 5}" width="44" height="40" fill="${['#b7c4d0', '#c8d2db', '#a9b8c6'][i % 3]}"/><rect x="${i * 50 + 6}" y="${22 + ((i * 7) % 5) * 4}" width="7" height="8" fill="#ffe2a8"/><rect x="${i * 50 + 22}" y="${22 + ((i * 7) % 5) * 4}" width="7" height="8" fill="#ffe2a8"/>`).join('')}
      <rect y="46" width="${map.w}" height="78" fill="${season === 'winter' ? '#8fb3c7' : '#5a9fc2'}"/>
      <g stroke="#cfe6f1" stroke-width="2" opacity=".6">${Array.from({ length: 14 }, (_, i) => `<path d="M${(i * 97) % 620} ${88 + (i % 4) * 8} h26"/>`).join('')}</g>
      ${Array.from({ length: 6 }, (_, i) => `<rect x="${40 + i * 112}" y="62" width="12" height="26" fill="#aab4bd"/><path d="M${46 + i * 112} 58 q56 -34 112 0" fill="none" stroke="#e2704a" stroke-width="4"/>`).join('')}
      <rect y="56" width="${map.w}" height="9" fill="#e5e9ec"/><g fill="#ffcf33">${Array.from({ length: 16 }, (_, i) => `<circle cx="${20 + i * 40}" cy="60" r="2.4"/>`).join('')}</g>
      <rect y="124" width="${map.w}" height="24" fill="#d9cba9"/><path d="M0 238 H640 V262 H0 Z M296 262 H344 V440 H296 Z" fill="#d9cba9"/>
      <rect x="284" y="406" width="72" height="22" rx="4" fill="#2e7d4f"/>${label(320, 421, '🚇 강남역', 10)}`;
  }
  if (loc === 'rap-phim') {
    return `<rect width="${map.w}" height="${map.h}" fill="#5b4a6e"/>
      <g stroke="#4d3e5e">${Array.from({ length: 10 }, (_, i) => `<path d="M${i * 42 + 20} 90 V${map.h} M0 ${100 + i * 40} H${map.w}"/>`).join('')}</g>
      <rect x="182" y="96" width="56" height="348" fill="#a5342f"/><rect x="176" y="96" width="216" height="40" fill="#a5342f"/>
      <rect width="${map.w}" height="90" fill="#3d3152"/><rect y="85" width="${map.w}" height="5" fill="#ffcf33"/>
      <rect x="18" y="4" width="128" height="48" rx="3" fill="#15111f"/>${label(82, 15, '상영 시간표', 9, '#ffcf33')}
      <g font-size="8" fill="#f3ecff"><text x="26" y="27">고양이 탐정</text><text x="26" y="37">우주 식당</text><text x="26" y="47">마지막 편지</text></g><g fill="#9fe2bf">${[21, 31, 41].map(ty => `<rect x="94" y="${ty}" width="18" height="6"/><rect x="118" y="${ty}" width="18" height="6"/>`).join('')}</g>
      ${[1, 2, 3].map(n => `<rect x="${110 + n * 72}" y="28" width="52" height="62" fill="#1f1830"/><rect x="${113 + n * 72}" y="34" width="22" height="56" fill="#8f3b36"/><rect x="${137 + n * 72}" y="34" width="22" height="56" fill="#8f3b36"/><rect x="${116 + n * 72}" y="7" width="40" height="18" rx="3" fill="#ffcf33"/>${label(136 + n * 72, 21, `${n}관`, 13, '#2f2640')}`).join('')}
      <rect x="290" y="176" width="118" height="42" fill="#5a4a70"/>
      <rect width="10" height="${map.h}" fill="#2f2640"/><rect x="${map.w - 10}" width="10" height="${map.h}" fill="#2f2640"/>
      <rect x="184" y="420" width="52" height="20" rx="4" fill="#ffcf33"/>${label(210, 434, '영화관', 11, '#3a2457')}`;
  }
  if (loc === 'pho-cty') {
    return `<rect width="${map.w}" height="${map.h}" fill="${street.paving}"/>
      <g stroke="${street.grout}">${Array.from({ length: 24 }, (_, i) => `<path d="M${i * 40} 196 V330"/>`).join('')}<path d="M0 260 H${map.w}"/></g>
      <rect x="0" y="0" width="${map.w}" height="196" fill="${street.sky}"/>
      <rect x="0" y="326" width="${map.w}" height="6" fill="#a89f90"/><rect x="0" y="330" width="${map.w}" height="90" fill="${street.road}"/>
      <g fill="#e9e3d6">${Array.from({ length: 24 }, (_, i) => `<rect x="${i * 40 + 6}" y="374" width="24" height="4"/>`).join('')}</g>`;
  }
  if (loc === 'cong-ty') {
    return `<rect width="${map.w}" height="${map.h}" fill="#c8cfd8"/>
      <g stroke="#bcc4ce">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40 + 20} 80 V${map.h}"/>`).join('')}${Array.from({ length: 10 }, (_, j) => `<path d="M0 ${100 + j * 40} H${map.w}"/>`).join('')}</g>
      <rect width="${map.w}" height="80" fill="#eef1f4"/><rect y="74" width="${map.w}" height="6" fill="#24476b"/>
      ${[20, 100].map(wx => `<rect x="${wx}" y="12" width="64" height="48" rx="3" fill="#9cc3e6" stroke="#fff" stroke-width="4"/>`).join('')}
      <rect x="262" y="10" width="80" height="64" fill="#d9c4a5" stroke="#8a5a36" stroke-width="3"/>${label(302, 34, '회의실', 11, '#5a3a20')}
      <rect width="10" height="${map.h}" fill="#596270"/><rect x="${map.w - 10}" width="10" height="${map.h}" fill="#596270"/>
      <rect x="150" y="440" width="60" height="24" fill="#b5bec7"/>${label(180, 456, '엘리베이터', 9, '#3d4652')}`;
  }
  if (loc === 'pho') {
    return `<rect width="${map.w}" height="${map.h}" fill="${street.paving}"/>
      <g stroke="${street.grout}">${Array.from({ length: 30 }, (_, i) => `<path d="M${i * 40} 196 V300 M${i * 40} 420 V600"/>`).join('')}<path d="M0 248 H${map.w} M0 470 H${map.w} M0 530 H${map.w}"/></g>
      <rect x="0" y="0" width="${map.w}" height="196" fill="${street.sky}"/>
      <rect x="0" y="296" width="${map.w}" height="6" fill="#a89f90"/><rect x="0" y="300" width="${map.w}" height="120" fill="${street.road}"/><rect x="0" y="418" width="${map.w}" height="6" fill="#a89f90"/>
      <g fill="#e9e3d6">${Array.from({ length: 30 }, (_, i) => `<rect x="${i * 40 + 6}" y="358" width="24" height="4"/>`).join('')}</g>
      <rect x="316" y="300" width="88" height="120" fill="#5b6470"/><g fill="#f4f1ea">${Array.from({ length: 6 }, (_, i) => `<rect x="320" y="${304 + i * 20}" width="80" height="11"/>`).join('')}</g>`;
  }
  if (loc === 'quan-an') {
    return `<rect width="${map.w}" height="${map.h}" fill="#d8b48a"/>
      <g stroke="#c9a273">${Array.from({ length: 10 }, (_, j) => `<path d="M0 ${92 + j * 34} H${map.w}"/>`).join('')}</g>
      <rect width="${map.w}" height="72" fill="#f6efe3"/><rect y="66" width="${map.w}" height="6" fill="#c0392b"/>
      <rect x="30" y="8" width="150" height="58" rx="5" fill="#2f2a26"/>${label(105, 22, '메뉴', 10, '#f3e3cc')}
      <g font-size="8" fill="#f3e3cc"><text x="38" y="36">김치찌개</text><text x="172" y="36" text-anchor="end">9,000</text><text x="38" y="48">된장찌개</text><text x="172" y="48" text-anchor="end">9,000</text><text x="38" y="60">비빔밥</text><text x="172" y="60" text-anchor="end">10,000</text></g>
      <rect x="222" y="12" width="120" height="22" rx="4" fill="#c0392b"/>${label(282, 27, '엄마손 식당', 11)}
      <rect width="10" height="${map.h}" fill="#596270"/><rect x="${map.w - 10}" width="10" height="${map.h}" fill="#596270"/>`;
  }
  if (loc === 'ngan-hang' || loc === 'benh-vien') {
    const bank = loc === 'ngan-hang';
    return `<rect width="${map.w}" height="${map.h}" fill="${bank ? '#e4e2da' : '#e3edef'}"/>
      <g stroke="${bank ? '#d3d0c5' : '#cfdfe2'}">${Array.from({ length: 13 }, (_, i) => `<path d="M${i * 40 + 20} 84 V${map.h}"/>`).join('')}${Array.from({ length: 9 }, (_, j) => `<path d="M0 ${104 + j * 40} H${map.w}"/>`).join('')}</g>
      <rect width="${map.w}" height="84" fill="${bank ? '#f5f3ec' : '#f4f9fa'}"/>
      ${bank ? `<rect y="78" width="220" height="6" fill="#2e7d4f"/><rect x="220" y="78" width="220" height="6" fill="#d8473d"/>
        <rect x="112" y="12" width="72" height="24" rx="3" fill="#2e7d4f"/>${label(148, 28, '예금·통장', 11)}<rect x="262" y="12" width="72" height="24" rx="3" fill="#d8473d"/>${label(298, 28, '우편·소포', 11)}
        <circle cx="220" cy="22" r="13" fill="#fff" stroke="#59656f" stroke-width="3"/><path d="M220 22 V13 M220 22 L227 25" stroke="#2b3037" stroke-width="2"/>
        <rect x="350" y="12" width="70" height="40" rx="2" fill="#fff" stroke="#c9ced6"/>${label(385, 26, '항공편', 8, '#3d6fb6')}${label(385, 42, '배편', 8, '#3d6fb6')}`
    : `<rect y="78" width="${map.w}" height="6" fill="#2a8f9b"/><rect x="100" y="12" width="48" height="22" rx="3" fill="#2a8f9b"/>${label(124, 27, '접수', 11)}
        <rect x="176" y="12" width="60" height="22" rx="3" fill="#24476b"/>${label(206, 27, '진료실', 11)}
        <rect x="296" y="14" width="34" height="46" rx="2" fill="#fff" stroke="#c9ced6"/>${label(313, 27, 'ㄱ', 12, '#2b3037')}${label(313, 39, 'ㅂ 3', 8, '#2b3037')}${label(313, 50, 'ㅅ 5 ㅎ', 6, '#2b3037')}
        <rect x="392" y="12" width="110" height="46" fill="#cfe3cc"/>${[0, 1].map(r => `<rect x="392" y="${32 + r * 23}" width="110" height="3" fill="#8fb48a"/>${Array.from({ length: 9 }, (_, i) => `<rect x="${396 + i * 12}" y="${19 + r * 23}" width="8" height="13" rx="1" fill="${['#fff', '#f39a3d', '#4c8fd0', '#e8606b'][(i + r) % 4]}"/>`).join('')}`).join('')}`}
      <rect width="10" height="${map.h}" fill="#7f98a0"/><rect x="${map.w - 10}" width="10" height="${map.h}" fill="#7f98a0"/>`;
  }
  if (loc === 'nha-dat' || loc === 'phong-gan' || loc === 'phong-re') {
    const [floor, line, wall, base, side] = { 'nha-dat': ['#d1ae86', '#bf9a70', '#f4efe4', '#c9566b', '#9c8a78'], 'phong-gan': ['#e6cba4', '#d6b88d', '#f8f6f1', '#d8cbb6', '#b8c4cc'], 'phong-re': ['#c4966a', '#b08257', '#efe4cc', '#8a6b4a', '#a58c6c'] }[loc];
    const pane = (wx, wy, ww, wh, curtain) => `<rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" fill="#bfe0f0" stroke="#fff" stroke-width="4"/><path d="M${wx + ww / 2} ${wy} v${wh}" stroke="#fff" stroke-width="3"/><rect x="${wx - 6}" y="${wy - 4}" width="14" height="${wh + 12}" rx="3" fill="${curtain}"/><rect x="${wx + ww - 8}" y="${wy - 4}" width="14" height="${wh + 12}" rx="3" fill="${curtain}"/>`;
    const rug = (rx, c1, c2) => `<rect x="${rx}" y="210" width="128" height="108" rx="6" fill="${c1}"/><rect x="${rx + 6}" y="216" width="116" height="96" rx="4" fill="${c2}"/>`;
    const wallArt = {
      'nha-dat': () => `<rect x="18" y="10" width="104" height="58" fill="#d9b88a" stroke="#8b5e3c" stroke-width="4"/>${['월세 40', '월세 60', '전세', '원룸', '투룸', '월세 55'].map((t, i) => `<rect x="${24 + (i % 3) * 32}" y="${16 + Math.floor(i / 3) * 24}" width="28" height="20" fill="${['#fffdf6', '#fff3b8', '#e6f3ff'][i % 3]}"/>${label(38 + (i % 3) * 32, 28 + Math.floor(i / 3) * 24, t, 7, '#8d2f43')}`).join('')}
        <rect x="172" y="4" width="70" height="20" rx="4" fill="#c9566b"/>${label(207, 18, '부동산', 12)}
        <rect x="250" y="12" width="84" height="50" fill="#eef3ea" stroke="#b9c0c8"/><rect x="255" y="17" width="22" height="16" fill="#cfe3c4"/><path d="M250 40 H334 M286 12 V62" stroke="#fff" stroke-width="5"/><rect x="294" y="48" width="36" height="10" fill="#9fc7e6"/><circle cx="306" cy="28" r="4" fill="#c9566b"/>`,
      'phong-gan': () => pane(242, 14, 88, 44, '#8fb7d6') + rug(184, '#b9cfd8', '#d5e3e8'),
      'phong-re': () => pane(40, 16, 54, 38, '#c9a36b') + rug(214, '#a5533f', '#c97a5d'),
    }[loc]();
    return `<rect width="${map.w}" height="${map.h}" fill="${floor}"/>
      <g stroke="${line}">${Array.from({ length: 11 }, (_, j) => `<path d="M0 ${108 + j * 28} H${map.w}"/>`).join('')}</g>
      <rect width="${map.w}" height="84" fill="${wall}"/><rect y="78" width="${map.w}" height="6" fill="${base}"/>${wallArt}
      <rect width="10" height="${map.h}" fill="${side}"/><rect x="${map.w - 10}" width="10" height="${map.h}" fill="${side}"/>`;
  }
  if (loc === 'cong-vien') {
    const grass = { spring: '#a9c98f', summer: '#82b878', autumn: '#c4b17b', winter: '#d4e0df' }[season] || '#a9c98f';
    const specks = season === 'spring' ? '<g fill="#f4c6d2"><circle cx="128" cy="142" r="4"/><circle cx="288" cy="78" r="4"/><circle cx="504" cy="236" r="4"/><circle cx="112" cy="354" r="4"/></g>'
      : season === 'autumn' ? '<g fill="#d9823b"><path d="M126 139q8-6 11 2-5 9-11-2z"/><path d="M290 77q8-6 11 2-5 9-11-2z"/><path d="M500 235q8-6 11 2-5 9-11-2z"/><path d="M108 352q8-6 11 2-5 9-11-2z"/></g>'
        : season === 'winter' ? '<g fill="#fff" opacity=".85"><circle cx="128" cy="142" r="4"/><circle cx="288" cy="78" r="4"/><circle cx="504" cy="236" r="4"/><circle cx="112" cy="354" r="4"/></g>'
          : '<g fill="#e9dc9c"><circle cx="128" cy="142" r="3"/><circle cx="288" cy="78" r="3"/><circle cx="504" cy="236" r="3"/><circle cx="112" cy="354" r="3"/></g>';
    return `<rect width="${map.w}" height="${map.h}" fill="${grass}"/>
      <path d="M0 282 Q120 250 210 286 T420 282 T560 270 V350 Q430 364 310 340 T80 354 T0 342 Z" fill="#d9cba9"/>
      <path d="M0 392 Q140 362 280 392 T560 382 V420 H0 Z" fill="${season === 'winter' ? '#f3f6f4' : '#829e73'}"/>
      ${specks}
      <rect x="244" y="388" width="72" height="22" rx="4" fill="#2e7d4f"/>${label(280, 403, '🚇 강남역', 10)}`;
  }
  const cafe = loc === 'ca-phe';
  const wallH = cafe ? 72 : 92;
  const tile = cafe ? '#b98b5e' : '#dfe6ec', line = cafe ? '#a87b50' : '#cfd8e0';
  return `<rect width="${map.w}" height="${map.h}" fill="${tile}"/>
    <g stroke="${line}">${Array.from({ length: 9 }, (_, i) => `<path d="M${i * 40 + 20} ${wallH} V${map.h}"/>`).join('')}${Array.from({ length: 9 }, (_, j) => `<path d="M0 ${wallH + j * 40 + 20} H${map.w}"/>`).join('')}</g>
    <rect width="${map.w}" height="${wallH}" fill="${cafe ? '#f3e3cc' : '#f4f7fa'}"/><rect y="${wallH - 6}" width="${map.w}" height="6" fill="${cafe ? '#7a4e2d' : '#2a8fbd'}"/>
    <rect width="10" height="${map.h}" fill="#596270"/><rect x="${map.w - 10}" width="10" height="${map.h}" fill="#596270"/>
    ${cafe ? `<rect x="40" y="8" width="116" height="58" rx="5" fill="#2f2a26"/>${label(98, 22, 'MENU 메뉴', 10, '#f3e3cc')}
      <g font-size="8" fill="#f3e3cc"><text x="46" y="36">아이스 아메리카노</text><text x="150" y="36" text-anchor="end">4,500</text><text x="46" y="48">카페라테</text><text x="150" y="48" text-anchor="end">5,000</text><text x="46" y="60">녹차라테</text><text x="150" y="60" text-anchor="end">5,500</text></g>
      <rect x="296" y="10" width="46" height="20" rx="4" fill="#f4efe6" stroke="#7a4e2d" stroke-width="2"/>${label(319, 24, '픽업', 10, '#7a4e2d')}`
    : `<rect x="246" y="10" width="100" height="22" rx="4" fill="#dff1fb" stroke="#2a8fbd" stroke-width="2"/>${label(296, 25, '편의점 24시', 11, '#2a8fbd')}`}`;
}

/**
 * Hình một nơi: { floor (dưới cùng), props: [{ y, svg }] (đồ vật, xếp chồng theo y cùng nhân vật) }.
 * `opts`: { closed: Set cửa còn khoá, cup: trạng thái ly cà phê }.
 */
export function mapArt(loc, map, { closed = new Set(), cup = 0, season = 'spring' } = {}) {
  return {
    floor: floorArt(loc, map, season),
    props: map.props.map(p => ({ y: p.box[1] + p.box[3], svg: propArt(p, { closed, cup, season, loc }) })),
  };
}
