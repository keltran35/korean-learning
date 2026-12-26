// Hình vẽ "Một năm ở Seoul": vector phẳng vẽ bằng SVG, không dùng file ảnh. Nhân vật ghép từ bộ phận
// (da, tóc, áo, phụ kiện), vẽ trong ô 100×150 (nửa người); `walker` thêm chân, bóng, dáng quay lưng để đi lại.
// Thế giới nhìn từ trên xuống 3/4 (`mapArt`): đồ vật là khối có mặt trên + mặt trước, xếp chồng theo y.
// PLACES là nền cảnh hội thoại cũ, giữ để kiểm tra mã nơi trong cảnh và dùng cho các nơi trong nhà ở bản sau.

export const SKIN = ['#f6d3b3', '#eec19a', '#d9a27a', '#b97f57'];

/**
 * Nhân vật: { name (tên tiếng Hàn), vi (vai trò tiếng Việt), skin (0–3), hair: kiểu ('ngan' | 'dai' | 'bui' | 'xoan' | 'hoi'),
 * hairColor, top (màu áo), extra: ['kinh', 'tap-de', 'ca-vat', 'mu', 'the', 'khan', 'cardigan'], apron, accent }.
 */
export const PEOPLE = {
  'ba-kim': { name: '김 할머니', vi: 'Bà Kim, hàng xóm', skin: 0, hair: 'bui', hairColor: '#b9b6b0', top: '#8e6bbf', extra: ['kinh'], old: true },
  'nv-cafe': { name: '바리스타', vi: 'Nhân viên quán cà phê', skin: 1, hair: 'ngan', hairColor: '#6b4428', top: '#f4f1ea', extra: ['tap-de', 'mu'], apron: '#2f7d5b' },
  'nguoi-ga': { name: '행인', vi: 'Người đi đường', skin: 1, hair: 'xoan', hairColor: '#232020', top: '#3d6fb6', extra: [] },
  minji: { name: '민지 씨', vi: 'Minji, đồng nghiệp', skin: 0, hair: 'dai', hairColor: '#2a1f1d', top: '#ffffff', extra: ['cardigan', 'the'], accent: '#f3a6b8' },
  'truong-phong': { name: '박 팀장님', vi: 'Trưởng nhóm Park', skin: 1, hair: 'hoi', hairColor: '#4a4644', top: '#5a5f6b', extra: ['kinh', 'ca-vat', 'the'], accent: '#b23a48' },
  'ban-trai-cay': { name: '과일 가게 사장님', vi: 'Cô bán trái cây, rau', skin: 1, hair: 'xoan', hairColor: '#4a3428', top: '#e8a33d', extra: ['tap-de'], apron: '#3f8f4e' },
  'ban-an-vat': { name: '분식집 이모', vi: 'Cô bán đồ ăn vặt', skin: 0, hair: 'bui', hairColor: '#5b3a2a', top: '#f6efe3', extra: ['tap-de', 'khan'], apron: '#e07b2a' },
  'nv-rap': { name: '매표소 직원', vi: 'Nhân viên bán vé', skin: 0, hair: 'ngan', hairColor: '#231d1b', top: '#4a2f6b', extra: ['the'], accent: '#ffcf33' },
  'nv-rap-bap': { name: '매점 직원', vi: 'Nhân viên quầy bắp nước', skin: 1, hair: 'dai', hairColor: '#5b3a22', top: '#fdf6ea', extra: ['tap-de', 'mu'], apron: '#c0392b' },
  'nv-song-han': { name: '편의점 직원', vi: 'Nhân viên quầy mì sông Hàn', skin: 1, hair: 'ngan', hairColor: '#2b2320', top: '#2c6e9b', extra: ['mu', 'tap-de'], apron: '#ffcf33' },
  'nv-quan-an': { name: '사장님', vi: 'Cô chủ quán ăn', skin: 2, hair: 'ngan', hairColor: '#3b2a22', top: '#f0e6d8', extra: ['khan', 'tap-de'], apron: '#c0392b' },
  'nv-tien-loi': { name: '직원', vi: 'Nhân viên cửa hàng tiện lợi', skin: 0, hair: 'xoan', hairColor: '#7a4b2a', top: '#2a8fbd', extra: ['the'], accent: '#ffd23f' },
};

/** Nhân vật người chơi theo kiểu chọn ('nu' | 'nam'). */
export const playerDef = look => (look === 'nam'
  ? { skin: 1, hair: 'ngan', hairColor: '#1f1a17', top: '#4f7cac', extra: ['the'], accent: '#ffd23f', legs: '#2f3542' }
  : { skin: 0, hair: 'dai', hairColor: '#2a1f1d', top: '#ff8a65', extra: ['the'], accent: '#3d6fb6', legs: '#3b4a6b' });

/**
 * Hình nhân vật (nhóm SVG, ô 100×150). `who`: mã trong PEOPLE hoặc một bộ nhân vật. `mood`: 'vui' | 'bt' | 'ngac' (không hiểu) | 'buc' (phật ý).
 * `rear`: quay lưng (đi lên phía trên màn hình).
 */
export function person(who, mood = 'bt', rear = false) {
  const p = typeof who === 'string' ? PEOPLE[who] : who;
  if (!p) return '';
  const skin = SKIN[p.skin] || SKIN[0], hc = p.hairColor, x = p.extra || [];
  const has = k => x.includes(k);
  // Thân: vai bo tròn, áo, phụ kiện.
  let body = `<path d="M18 150 Q18 104 50 100 Q82 104 82 150 Z" fill="${p.top}" stroke="#26313b" stroke-opacity=".2" stroke-width="2"/><path d="M31 112 Q50 120 69 112" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="2"/>`;
  if (rear) {
    // Sau lưng: áo, gáy, cả đầu là tóc (tóc dài buông xuống lưng, búi tóc, mũ).
    const cap = has('mu') ? p.apron : has('khan') ? '#d84a3a' : hc;
    return `<g>${body}<rect x="44" y="86" width="12" height="16" rx="5" fill="${skin}"/>
      <circle cx="22" cy="58" r="6" fill="${skin}"/><circle cx="78" cy="58" r="6" fill="${skin}"/>
      <ellipse cx="50" cy="54" rx="28" ry="32" fill="${skin}"/>
      <path d="M21 62 Q16 18 50 16 Q84 18 79 62 Q78 80 50 82 Q22 80 21 62 Z" fill="${hc}"/>
      ${p.hair === 'dai' ? `<path d="M22 60 Q26 100 34 112 L66 112 Q74 100 78 60 Z" fill="${hc}"/>` : ''}
      ${p.hair === 'bui' ? `<circle cx="50" cy="22" r="13" fill="${hc}"/>` : ''}
      ${cap !== hc ? `<path d="M20 44 Q22 14 50 14 Q78 14 80 44 Z" fill="${cap}"/>` : ''}</g>`;
  }
  if (has('cardigan')) body += `<path d="M18 150 Q18 104 44 100 L46 150 Z M82 150 Q82 104 56 100 L54 150 Z" fill="${p.accent}"/>`;
  if (p.top === '#5a5f6b') body += `<path d="M42 100 L50 116 L58 100 Z" fill="#fff"/>`;
  if (has('ca-vat')) body += `<path d="M48 104 L52 104 L54 128 L50 134 L46 128 Z" fill="${p.accent}"/>`;
  if (has('tap-de')) body += `<path d="M30 112 Q50 118 70 112 L72 150 L28 150 Z" fill="${p.apron}"/><path d="M36 112 L40 100 M64 112 L60 100" stroke="${p.apron}" stroke-width="3"/>`;
  if (has('the')) body += `<path d="M40 100 L50 122 L60 100" fill="none" stroke="${p.accent || '#3d6fb6'}" stroke-width="2"/><rect x="44" y="120" width="12" height="15" rx="2" fill="#fff" stroke="#c9ced6"/><rect x="46" y="123" width="8" height="5" fill="${p.accent || '#3d6fb6'}"/>`;
  // Cổ, đầu, tai.
  const head = `<rect x="44" y="86" width="12" height="16" rx="5" fill="${skin}"/>
    <circle cx="22" cy="58" r="6" fill="${skin}" stroke="#9f6f5a" stroke-opacity=".32"/><circle cx="78" cy="58" r="6" fill="${skin}" stroke="#9f6f5a" stroke-opacity=".32"/>
    <ellipse cx="50" cy="54" rx="28" ry="32" fill="${skin}" stroke="#8f6857" stroke-opacity=".24" stroke-width="1.5"/>`;
  // Tóc: phần sau đầu (vẽ trước mặt) và phần mái.
  const back = {
    dai: `<path d="M20 52 Q18 18 50 16 Q82 18 80 52 L84 100 Q66 96 64 80 L36 80 Q34 96 16 100 Z" fill="${hc}"/>`,
    bui: `<circle cx="50" cy="16" r="13" fill="${hc}"/>`,
    ngan: '', xoan: '', hoi: '',
  }[p.hair] || '';
  const fringe = {
    dai: `<path d="M22 50 Q24 20 50 20 Q76 20 78 50 Q70 34 52 32 Q40 40 22 50 Z" fill="${hc}"/>`,
    bui: `<path d="M22 50 Q24 22 50 22 Q76 22 78 50 Q64 34 50 34 Q36 34 22 50 Z" fill="${hc}"/>`,
    ngan: `<path d="M21 54 Q20 20 50 18 Q80 20 79 54 Q74 36 60 32 Q50 40 34 36 Q26 42 21 54 Z" fill="${hc}"/>`,
    xoan: `<path d="M21 52 Q16 22 40 18 Q48 10 60 16 Q84 18 79 52 Q76 36 66 34 Q60 42 50 36 Q40 42 32 34 Q24 40 21 52 Z" fill="${hc}"/>`,
    hoi: `<path d="M22 48 Q22 22 50 20 Q78 22 78 48 Q72 32 50 32 L44 26 Q34 34 22 48 Z" fill="${hc}"/>`,
  }[p.hair] || '';
  // Mặt: mắt, má, miệng theo tâm trạng.
  const eyes = mood === 'ngac'
    ? `<circle cx="39" cy="58" r="4" fill="#fff" stroke="#2b2b2b" stroke-width="2"/><circle cx="61" cy="58" r="4" fill="#fff" stroke="#2b2b2b" stroke-width="2"/>`
    : mood === 'vui'
      ? `<path d="M34 59 Q39 53 44 59 M56 59 Q61 53 66 59" stroke="#2b2b2b" stroke-width="3" fill="none" stroke-linecap="round"/>`
      : `${mood === 'buc' ? '<path d="M31 47 L45 53 M69 47 L55 53" stroke="#2b2b2b" stroke-width="3" stroke-linecap="round"/>' : ''}<ellipse cx="39" cy="58" rx="3.2" ry="4" fill="#2b2b2b"/><ellipse cx="61" cy="58" rx="3.2" ry="4" fill="#2b2b2b"/>`;
  const mouth = mood === 'ngac' ? `<ellipse cx="50" cy="74" rx="4" ry="5" fill="#8a3b3b"/>`
    : mood === 'vui' ? `<path d="M42 71 Q50 80 58 71 Z" fill="#8a3b3b"/>`
      : `<path d="${mood === 'buc' ? 'M43 76 Q50 69 57 76' : 'M44 72 Q50 77 56 72'}" stroke="#8a3b3b" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  let face = `${mood === 'buc' ? '' : `<path d="M33 49 Q39 46 44 49 M56 49 Q62 46 67 49" stroke="${hc}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`}${eyes}<circle cx="32" cy="68" r="5" fill="#f29b9b" opacity=".48"/><circle cx="68" cy="68" r="5" fill="#f29b9b" opacity=".48"/><path d="M49 62 L47 68" stroke="#b77d67" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round"/>${mouth}`;
  if (p.old) face += `<path d="M30 48 Q34 46 38 48 M62 48 Q66 46 70 48" stroke="#9a8f86" stroke-width="1.5" fill="none"/>`;
  if (has('kinh')) face += `<g fill="none" stroke="#3a3a3a" stroke-width="2"><circle cx="39" cy="58" r="8"/><circle cx="61" cy="58" r="8"/><path d="M47 58 L53 58"/></g>`;
  let hat = '';
  if (has('mu')) hat = `<path d="M22 40 Q24 16 50 16 Q76 16 78 40 Z" fill="${p.apron}"/><path d="M20 40 L86 40 Q84 46 70 44 L22 44 Z" fill="${p.apron}"/>`;
  if (has('khan')) hat = `<path d="M20 46 Q22 16 50 16 Q78 16 80 46 Q66 36 50 36 Q34 36 20 46 Z" fill="#d84a3a"/><circle cx="80" cy="38" r="5" fill="#d84a3a"/>`;
  return `<g>${back}${body}${head}${fringe}${hat}${face}</g>`;
}

// ---- Địa điểm

/** Màu trời theo khung giờ (cửa sổ, nền ngoài trời). */
const SKY = { sang: ['#bfe3ff', '#fdf1d6'], trua: ['#8ccfff', '#d6efff'], chieu: ['#ffc98b', '#ffe8c9'], toi: ['#26315c', '#4b4f86'] };

const sky = (slot, id) => {
  const [a, b] = SKY[slot] || SKY.sang;
  return `<linearGradient id="sky-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
};
const skyline = (y, night) => `<g fill="${night ? '#1b2142' : '#a9bdd6'}" opacity=".9"><rect x="0" y="${y - 30}" width="40" height="40"/><rect x="44" y="${y - 52}" width="30" height="62"/><rect x="78" y="${y - 24}" width="36" height="34"/><rect x="118" y="${y - 64}" width="22" height="74"/><path d="M125 ${y - 64} L129 ${y - 84} L133 ${y - 64} Z"/></g>`;

/**
 * Các địa điểm: { name (tiếng Hàn), vi, back(slot), front(slot) }. Lớp trước dùng cho quầy/bàn che thân dưới nhân vật.
 */
export const PLACES = {
  nha: {
    name: '아파트', vi: 'Hành lang chung cư',
    back: slot => `<defs>${sky(slot, 'nha')}</defs>
      <rect width="360" height="200" fill="#efe6d8"/><rect y="150" width="360" height="50" fill="#cdbb9f"/>
      <clipPath id="win-nha"><rect x="24" y="28" width="96" height="72" rx="4"/></clipPath>
      <rect x="24" y="28" width="96" height="72" rx="4" fill="url(#sky-nha)"/><g clip-path="url(#win-nha)" transform="translate(0 0)">${skyline(100, slot === 'toi')}</g>
      <rect x="24" y="28" width="96" height="72" rx="4" fill="none" stroke="#fff" stroke-width="6"/><path d="M72 28 V100" stroke="#fff" stroke-width="4"/>
      <rect x="130" y="40" width="70" height="110" rx="3" fill="#b5c0c9"/><rect x="134" y="44" width="30" height="106" fill="#c9d2d9"/><rect x="166" y="44" width="30" height="106" fill="#c9d2d9"/>
      <rect x="152" y="22" width="26" height="12" rx="3" fill="#2b2b2b"/><text x="165" y="31" font-size="9" fill="#ff7a59" text-anchor="middle" font-family="monospace">7▲</text>
      <circle cx="210" cy="96" r="5" fill="#e8e1d4" stroke="#9aa4ad"/><path d="M0 150 L360 150" stroke="#b39f80" stroke-width="2"/>`,
    front: () => '',
  },
  'ca-phe': {
    name: '카페', vi: 'Quán cà phê',
    back: slot => `<defs>${sky(slot, 'cf')}</defs>
      <rect width="360" height="200" fill="#f3e3cc"/><rect x="0" y="0" width="360" height="14" fill="#7a4e2d"/>
      <rect x="20" y="30" width="120" height="70" rx="6" fill="#2f2a26"/>
      <text x="80" y="48" font-size="11" fill="#f3e3cc" text-anchor="middle" font-weight="700">MENU 메뉴</text>
      <g font-size="9" fill="#f3e3cc"><text x="30" y="64">아메리카노</text><text x="130" y="64" text-anchor="end">4,500</text><text x="30" y="78">카페라테</text><text x="130" y="78" text-anchor="end">5,000</text><text x="30" y="92">녹차라테</text><text x="130" y="92" text-anchor="end">5,500</text></g>
      <rect x="150" y="30" width="50" height="56" rx="6" fill="url(#sky-cf)" stroke="#7a4e2d" stroke-width="4"/>
      <g fill="#2f7d5b"><circle cx="300" cy="40" r="14"/><rect x="296" y="52" width="8" height="20" fill="#7a4e2d"/></g>`,
    front: () => `<rect x="0" y="146" width="360" height="54" fill="#8a5a36"/><rect x="0" y="140" width="360" height="10" fill="#a8744a"/>
      <rect x="40" y="112" width="40" height="30" rx="4" fill="#c8ccd2"/><rect x="46" y="118" width="28" height="10" fill="#2b2b2b"/><circle cx="60" cy="136" r="3" fill="#ff7a59"/>
      <rect x="100" y="126" width="14" height="16" rx="2" fill="#fff"/><path d="M114 130 Q120 132 114 138" stroke="#fff" stroke-width="2" fill="none"/>
      <rect x="128" y="120" width="12" height="22" rx="2" fill="#e8d6bf"/><rect x="128" y="126" width="12" height="6" fill="#2f7d5b"/>`,
  },
  ga: {
    name: '지하철역', vi: 'Ga tàu điện ngầm',
    back: () => `<rect width="360" height="200" fill="#dfe5ea"/><rect y="0" width="360" height="22" fill="#b8c3cc"/>
      <rect x="20" y="40" width="150" height="34" rx="6" fill="#2e7d4f"/><circle cx="40" cy="57" r="11" fill="#fff"/><text x="40" y="61" font-size="11" text-anchor="middle" font-weight="700" fill="#2e7d4f">2</text>
      <text x="100" y="55" font-size="12" fill="#fff" text-anchor="middle" font-weight="700">강남 → 역삼</text><text x="100" y="68" font-size="8" fill="#e6f3ea" text-anchor="middle">Gangnam → Yeoksam</text>
      <rect x="0" y="120" width="360" height="12" fill="#ffd23f"/><rect x="0" y="132" width="360" height="68" fill="#9aa6b0"/>
      <g fill="#7d8a95"><rect x="190" y="30" width="6" height="90"/><rect x="250" y="30" width="6" height="90"/></g>
      <rect x="200" y="36" width="50" height="22" rx="3" fill="#20262c"/><text x="225" y="51" font-size="9" fill="#ff9f43" text-anchor="middle" font-family="monospace">2분 후</text>`,
    front: () => `<rect x="0" y="182" width="360" height="18" fill="#7d8a95"/>`,
  },
  'cong-ty': {
    name: '회사', vi: 'Văn phòng công ty',
    back: slot => `<defs>${sky(slot, 'ct')}</defs>
      <rect width="360" height="200" fill="#eef1f5"/><rect x="10" y="16" width="200" height="96" fill="url(#sky-ct)"/>${skyline(112, slot === 'toi')}
      <g stroke="#cfd6de" stroke-width="5"><path d="M10 16 H210 V112 H10 Z M76 16 V112 M143 16 V112" fill="none"/></g>
      <rect x="226" y="24" width="56" height="40" rx="3" fill="#fff" stroke="#cfd6de"/><path d="M232 54 L246 42 L258 50 L274 34" stroke="#3d6fb6" stroke-width="3" fill="none"/>
      <g fill="#3f9b6a"><ellipse cx="320" cy="96" rx="16" ry="22"/></g><rect x="312" y="112" width="16" height="22" fill="#c9b79c"/>`,
    front: () => `<rect x="0" y="150" width="360" height="50" fill="#d8dee6"/><rect x="0" y="144" width="360" height="10" fill="#b9c3ce"/>
      <rect x="28" y="104" width="62" height="40" rx="4" fill="#2b2f36"/><rect x="32" y="108" width="54" height="30" fill="#7fb2e6"/><rect x="54" y="144" width="10" height="4" fill="#2b2f36"/>
      <rect x="104" y="132" width="26" height="12" rx="2" fill="#fff" stroke="#cfd6de"/><rect x="140" y="126" width="12" height="18" rx="3" fill="#f4a261"/>`,
  },
  'quan-an': {
    name: '식당', vi: 'Quán ăn',
    back: () => `<rect width="360" height="200" fill="#f7e4c8"/><rect y="0" width="360" height="12" fill="#b3412e"/>
      <g fill="#fffaf0" stroke="#b3412e" stroke-width="1.5"><rect x="14" y="26" width="34" height="70"/><rect x="52" y="26" width="34" height="70"/><rect x="90" y="26" width="34" height="70"/><rect x="128" y="26" width="34" height="70"/></g>
      <g font-size="10" fill="#3b2a22" text-anchor="middle" font-weight="700"><text x="31" y="46">김치</text><text x="31" y="58">찌개</text><text x="69" y="46">된장</text><text x="69" y="58">찌개</text><text x="107" y="46">비빔</text><text x="107" y="58">밥</text><text x="145" y="46">불고</text><text x="145" y="58">기</text></g>
      <g font-size="8" fill="#b3412e" text-anchor="middle"><text x="31" y="86">9,000</text><text x="69" y="86">9,000</text><text x="107" y="86">10,000</text><text x="145" y="86">13,000</text></g>
      <circle cx="300" cy="30" r="12" fill="#ffd23f" opacity=".8"/><path d="M300 42 V60" stroke="#3b2a22"/>`,
    front: () => `<rect x="0" y="150" width="360" height="50" fill="#9c6b43"/><rect x="0" y="144" width="360" height="8" fill="#b8835a"/>
      <ellipse cx="80" cy="140" rx="30" ry="8" fill="#fff"/><ellipse cx="80" cy="136" rx="22" ry="7" fill="#c0392b"/><ellipse cx="80" cy="134" rx="14" ry="4" fill="#e67e22"/>
      <rect x="126" y="126" width="16" height="18" rx="3" fill="#cfd6de"/><path d="M160 122 L164 144 M168 122 L168 144" stroke="#c9b79c" stroke-width="3"/>`,
  },
  'tien-loi': {
    name: '편의점', vi: 'Cửa hàng tiện lợi',
    back: () => `<rect width="360" height="200" fill="#f4f7fa"/><rect x="0" y="0" width="360" height="18" fill="#2a8fbd"/><rect x="0" y="18" width="360" height="5" fill="#ffd23f"/>
      ${[40, 80, 120].map(y => `<rect x="12" y="${y}" width="170" height="6" fill="#b9c3ce"/>`).join('')}
      ${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${18 + i * 23}" y="24" width="16" height="16" rx="3" fill="${['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e67e22', '#1abc9c'][i]}"/>`).join('')}
      ${[0, 1, 2, 3, 4, 5].map(i => `<rect x="${20 + i * 26}" y="60" width="18" height="20" rx="2" fill="${['#fff', '#ffe08a', '#fff', '#c7ecff', '#fff', '#ffd6e0'][i]}" stroke="#cfd6de"/>`).join('')}
      ${[0, 1, 2, 3, 4].map(i => `<circle cx="${30 + i * 32}" cy="106" r="11" fill="${['#ff7a59', '#ffd23f', '#9bd36a', '#ff7a59', '#c39bd3'][i]}"/>`).join('')}
      <rect x="230" y="34" width="110" height="64" rx="6" fill="#dff1fb" stroke="#2a8fbd" stroke-width="3"/><text x="285" y="62" font-size="13" text-anchor="middle" fill="#2a8fbd" font-weight="700">편의점</text><text x="285" y="80" font-size="9" text-anchor="middle" fill="#2a8fbd">24시간</text>`,
    front: () => `<rect x="0" y="146" width="360" height="54" fill="#cfd8e0"/><rect x="0" y="140" width="360" height="9" fill="#2a8fbd"/>
      <rect x="40" y="114" width="44" height="28" rx="4" fill="#2b2f36"/><rect x="45" y="118" width="34" height="12" fill="#9fe2bf"/><text x="62" y="128" font-size="8" text-anchor="middle" font-family="monospace" fill="#1b4332">₩</text>
      <rect x="110" y="122" width="16" height="20" rx="2" fill="#fff" stroke="#2a8fbd"/><rect x="112" y="128" width="12" height="5" fill="#2a8fbd"/>`,
  },
};

// ---- Thế giới đi lại (nhìn từ trên xuống 3/4, bản đồ ở src/lib/town.js)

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
function building([x, y, w, d], h, { roof, wall, sign, signBg, signFg = '#fff', door, win = '#cfe8f7', extra = '' }) {
  const top = y - h, face = y + d - h, base = y + d;
  const wins = Array.from({ length: Math.floor((w - 20) / 34) }, (_, i) => x + 14 + i * 34).filter(wx => Math.abs(wx + 11 - door) > 34)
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

function propArt(p, { closed, cup, season }) {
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
    case 'bank': return building(p.box, h, { roof: '#8a94a0', wall: '#eef1f4', sign: '은행', signBg: '#2e7d4f', door: 615, extra: closedSign(615) });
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
      <g stroke="${street.grout}">${Array.from({ length: 18 }, (_, i) => `<path d="M${i * 40} 196 V330"/>`).join('')}<path d="M0 260 H720"/></g>
      <rect x="0" y="0" width="${map.w}" height="196" fill="${street.sky}"/>
      <rect x="0" y="326" width="${map.w}" height="6" fill="#a89f90"/><rect x="0" y="330" width="${map.w}" height="90" fill="${street.road}"/>
      <g fill="#e9e3d6">${Array.from({ length: 18 }, (_, i) => `<rect x="${i * 40 + 6}" y="374" width="24" height="4"/>`).join('')}</g>`;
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
      <g stroke="${street.grout}">${Array.from({ length: 18 }, (_, i) => `<path d="M${i * 40} 196 V300 M${i * 40} 420 V600"/>`).join('')}<path d="M0 248 H720 M0 470 H720 M0 530 H720"/></g>
      <rect x="0" y="0" width="${map.w}" height="196" fill="${street.sky}"/>
      <rect x="0" y="296" width="${map.w}" height="6" fill="#a89f90"/><rect x="0" y="300" width="${map.w}" height="120" fill="${street.road}"/><rect x="0" y="418" width="${map.w}" height="6" fill="#a89f90"/>
      <g fill="#e9e3d6">${Array.from({ length: 18 }, (_, i) => `<rect x="${i * 40 + 6}" y="358" width="24" height="4"/>`).join('')}</g>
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
    props: map.props.map(p => ({ y: p.box[1] + p.box[3], svg: propArt(p, { closed, cup, season }) })),
  };
}
