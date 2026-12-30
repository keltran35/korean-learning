// Nhân vật SVG: người trong game và cách vẽ chân dung.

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
  'y-ta': { name: '간호사', vi: 'Y tá', skin: 0, hair: 'bui', hairColor: '#3a2a24', top: '#7cc3c9', extra: ['the'], accent: '#e8606b' },
  'bac-si': { name: '의사 선생님', vi: 'Bác sĩ', skin: 1, hair: 'hoi', hairColor: '#6b6662', top: '#9cc3e6', extra: ['cardigan', 'kinh'], accent: '#fbfcfd' },
  'duoc-si': { name: '약사', vi: 'Dược sĩ', skin: 1, hair: 'dai', hairColor: '#4a3024', top: '#f7dfa8', extra: ['cardigan', 'the'], accent: '#fbfcfd' },
  'nv-ngan-hang': { name: '은행원', vi: 'Nhân viên ngân hàng', skin: 0, hair: 'ngan', hairColor: '#26201d', top: '#2e7d4f', extra: ['ca-vat', 'the'], accent: '#ffd23f' },
  'nv-buu-dien': { name: '우체국 직원', vi: 'Nhân viên bưu điện', skin: 2, hair: 'xoan', hairColor: '#33261f', top: '#d8473d', extra: ['the'], accent: '#ffd23f' },
  'moi-gioi': { name: '중개사님', vi: 'Cô môi giới nhà đất', skin: 0, hair: 'ngan', hairColor: '#5a3426', top: '#c9566b', extra: ['cardigan', 'the'], accent: '#3f4a63' },
  'chu-nha': { name: '집주인 아저씨', vi: 'Chú chủ nhà', skin: 2, hair: 'hoi', hairColor: '#77726c', top: '#5f7f5a', extra: ['khan'], old: true },
  'hang-xom': { name: '준호 씨', vi: 'Junho, hàng xóm mới', skin: 1, hair: 'xoan', hairColor: '#2c2320', top: '#e0b13c', extra: [], legs: '#3b5a86' },
  'giam-doc': { name: '이 이사님', vi: 'Giám đốc Lee', skin: 0, hair: 'bui', hairColor: '#3a3330', top: '#2f3b57', extra: ['kinh', 'the'], accent: '#d9b45a' },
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
