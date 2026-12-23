// Báo lỗi, góp ý (gửi thẳng vào Google Form, không cần tài khoản; dự phòng: issue GitHub điền sẵn)
// và mời chủ sốp cà phê. Hàm thuần, không đụng DOM.

export const REPO = 'keltran35/korean-learning';

/**
 * Thông tin nhận ủng hộ. Để trống thì app ẩn phần "Mời chủ sốp cà phê".
 * - bank: chuyển khoản ngân hàng (tên ngân hàng, số tài khoản, tên chủ tài khoản).
 * - link: trang nhận ủng hộ (vd. Momo, Buy Me a Coffee), mở trong tab mới.
 * - qr: ảnh mã QR đặt trong `public/` (hiện là mã VietQR của ví MoMo).
 */
export const DONATE = {
  bank: { name: 'Vietcombank', account: '0441000740058', holder: 'TRAN NGUYEN KHOI' },
  link: '',
  qr: 'qr.jpg',
};

/**
 * Google Form nhận báo lỗi/góp ý: `action` là link .../formResponse, `fields` là mã `entry.<số>` của từng câu hỏi.
 * Lấy bằng `fromPrefill()` từ "đường liên kết điền sẵn" của form. Để trống thì app dùng link issue GitHub.
 */
export const FEEDBACK = {
  action: 'https://docs.google.com/forms/d/e/1FAIpQLSdHsnsxnmeERaC5poXFRCU85bjYdD4bUuuRd1Dd3ruruRaPug/formResponse',
  fields: { kind: 'entry.933633069', message: 'entry.2137383854', contact: 'entry.302159441', device: 'entry.1421622330' },
};

/** Loại phản hồi gửi vào form. */
export const KINDS = { bug: 'Báo lỗi', idea: 'Góp ý' };
export const MAX_MESSAGE = 3000;

const FORM_RE = /^https:\/\/docs\.google\.com\/forms\/(?:u\/\d+\/)?d\/e\/[\w-]+\/formResponse$/;

/** Form đã cấu hình đủ (link Google Form hợp lệ, có ô loại và ô nội dung). */
export const formReady = (cfg = FEEDBACK) => Boolean(FORM_RE.test(cfg?.action || '') && cfg.fields?.kind && cfg.fields?.message);

/**
 * Đọc "đường liên kết điền sẵn" của Google Form (điền thử các câu theo thứ tự: loại, nội dung, liên hệ, thông tin máy)
 * thành cấu hình FEEDBACK. Link sai thì trả null.
 */
export function fromPrefill(link) {
  let u;
  try { u = new URL(link); } catch { return null; }
  const m = u.pathname.match(/^\/forms\/(?:u\/\d+\/)?d\/e\/([\w-]+)\/viewform$/);
  if (u.hostname !== 'docs.google.com' || !m) return null;
  const ids = [...u.searchParams.keys()].filter(k => /^entry\.\d+$/.test(k));
  if (ids.length < 2) return null;
  const [kind, message, contact = '', device = ''] = ids;
  return { action: `https://docs.google.com/forms/d/e/${m[1]}/formResponse`, fields: { kind, message, contact, device } };
}

/** Dữ liệu gửi form. `data`: { kind: 'bug' | 'idea', message, contact, device }. Ô nào form không có thì bỏ. */
export function formBody(cfg, data) {
  const body = new URLSearchParams();
  const put = (field, value) => { if (field && value) body.append(field, String(value).trim()); };
  put(cfg.fields.kind, KINDS[data.kind] || KINDS.bug);
  put(cfg.fields.message, String(data.message || '').slice(0, MAX_MESSAGE));
  put(cfg.fields.contact, String(data.contact || '').slice(0, 200));
  put(cfg.fields.device, data.device);
  return body;
}

/** Nội dung chuyển khoản gợi ý (không dấu để ngân hàng nào cũng nhận). */
export const TRANSFER_NOTE = 'Moi chu sop cafe';

/** Các "món" mời chủ sốp: số tiền chỉ là gợi ý. */
export const TREATS = [
  { id: 'cafe', icon: '☕', name: 'Ly cà phê sữa đá', amount: 25000, line: 'Cho chủ sốp tỉnh táo soạn bài mới.' },
  { id: 'tra-sua', icon: '🧋', name: 'Ly trà sữa trân châu', amount: 45000, line: 'Thêm trân châu, thêm động lực.' },
  { id: 'pho', icon: '🍜', name: 'Tô phở bò', amount: 70000, line: 'Chủ sốp no bụng, bài Trung cấp ra đều đều.' },
];

/** Có cách nào nhận ủng hộ chưa (đủ thông tin ngân hàng, hoặc có link, hoặc có QR). */
export function donateReady(cfg = DONATE) {
  const b = cfg?.bank || {};
  return Boolean((b.name && b.account && b.holder) || safeLink(cfg?.link) || cfg?.qr);
}

/** Chỉ nhận link https (chặn `javascript:` và link lạ khi điền nhầm cấu hình). */
export const safeLink = u => (/^https:\/\/[^\s"'<>]+$/.test(u || '') ? u : '');

/** 25000 → '25.000đ'. */
export const fmtVnd = n => `${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}đ`;

/**
 * Thông tin máy kèm theo báo lỗi, không có dữ liệu cá nhân hay tiến độ học.
 * `env`: { version, level, lesson, standalone, width, height, ua, theme }.
 */
export function deviceInfo(env = {}) {
  const rows = [
    ['Phiên bản app', env.version],
    ['Cấp đang học', env.level],
    ['Buổi đang học', env.lesson],
    ['Cách mở', env.standalone == null ? '' : env.standalone ? 'App ở màn hình chính' : 'Trình duyệt'],
    ['Màn hình', env.width && env.height ? `${env.width}×${env.height}` : ''],
    ['Giao diện', env.theme],
    ['Trình duyệt', env.ua],
  ];
  return rows.filter(([, v]) => v).map(([k, v]) => `- ${k}: ${String(v).replace(/\s+/g, ' ').slice(0, 300)}`).join('\n');
}

const BODY = {
  bug: [
    '**Lỗi gì xảy ra?**',
    '(Bạn đã làm gì, thấy gì, và lẽ ra phải thấy gì?)',
    '',
    '**Các bước để gặp lại lỗi**',
    '1. ',
    '2. ',
    '',
    '**Ảnh chụp màn hình** (nếu có: kéo thả ảnh vào đây)',
  ],
  idea: [
    '**Bạn muốn app có thêm hoặc thay đổi gì?**',
    '',
    '',
    '**Điều đó giúp bạn học tốt hơn thế nào?**',
    '',
  ],
};

/** Link mở issue GitHub điền sẵn. `kind`: 'bug' (báo lỗi) | 'idea' (góp ý). */
export function issueUrl(kind, env = {}) {
  const bug = kind === 'bug';
  const info = deviceInfo(env);
  const body = [...BODY[bug ? 'bug' : 'idea'], '', '---', 'Thông tin máy (app tự điền, không có dữ liệu cá nhân):', info].join('\n');
  const q = new URLSearchParams({ title: bug ? '[Lỗi] ' : '[Góp ý] ', labels: bug ? 'bug' : 'enhancement', body });
  return `https://github.com/${REPO}/issues/new?${q}`;
}
