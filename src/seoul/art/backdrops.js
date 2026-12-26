// Nền cảnh hội thoại SVG theo nơi và buổi.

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
