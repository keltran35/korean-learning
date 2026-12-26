// Khung "Báo lỗi, góp ý & mời chủ sốp cà phê" trong tab Tôi (#me-gop-y, #me-moi-cafe).
import { esc } from '../../lib/util.js';
import {
  DONATE, TREATS, TRANSFER_NOTE, donateReady, fmtVnd, issueUrl, safeLink,
  FEEDBACK, KINDS, MAX_MESSAGE, formReady, formBody, deviceInfo,
} from '../../lib/support.js';
import { levelById } from '../../lib/course/levels.js';
import { state, today } from '../../app/state.js';
import { toast } from '../../ui/dom.js';

/* global __APP_VERSION__ */
const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

/** Thông tin máy đính kèm báo lỗi (không có tiến độ hay dữ liệu cá nhân). */
function env() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const theme = document.documentElement.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'tối (theo máy)' : 'sáng (theo máy)');
  return {
    version: VERSION,
    level: state.course ? levelById(state.course.level)?.name : '',
    lesson: state.course ? today()?.label : '',
    standalone, width: screen.width, height: screen.height, theme, ua: navigator.userAgent,
  };
}

export function supportHTML() {
  const ready = donateReady(DONATE), b = DONATE.bank, hasBank = b.name && b.account && b.holder;
  return `<h2 id="gop-y">Báo lỗi &amp; góp ý</h2>
    ${formReady(FEEDBACK) ? formHTML() : githubHTML()}
    ${ready ? `<h2 id="moi-cafe">☕ Mời chủ sốp ly cà phê</h2>
    <p>App miễn phí, không quảng cáo, không thu thập dữ liệu. Nếu thấy có ích, mời chủ sốp một ly cà phê để có thêm sức soạn bài mới nha 🥹</p>
    <div class="sp-treats" role="radiogroup" aria-label="Chọn món mời chủ sốp">${TREATS.map((t, i) => `
      <button class="sp-treat${i ? '' : ' on'}" type="button" role="radio" aria-checked="${i ? 'false' : 'true'}" data-i="${i}">
        <span class="sp-ic">${t.icon}</span><b>${esc(t.name)}</b><span class="sp-amt">${fmtVnd(t.amount)}</span></button>`).join('')}</div>
    <p class="sp-line" id="spLine">${esc(TREATS[0].line)}</p>
    ${DONATE.qr ? `<figure class="sp-qr"><img src="./${esc(DONATE.qr)}" alt="Mã VietQR mời chủ sốp cà phê, quét bằng app ngân hàng hoặc MoMo" width="1098" height="1200" loading="lazy">
      <figcaption class="hint">Quét mã bằng app ngân hàng hoặc MoMo, rồi nhập số tiền <b id="spQrAmt">${fmtVnd(TREATS[0].amount)}</b>. Trên điện thoại: chụp màn hình rồi chọn ảnh từ thư viện trong app ngân hàng.</figcaption></figure>` : ''}
    ${hasBank ? `${DONATE.qr ? '<p class="sp-or">Hoặc chuyển khoản</p>' : ''}<dl class="facts sp-bank">
      <dt>Ngân hàng</dt><dd>${esc(b.name)}</dd>
      <dt>Số tài khoản</dt><dd><span id="spAcc">${esc(b.account)}</span> <button class="btn sm" type="button" data-copy="${esc(b.account)}">Chép</button></dd>
      <dt>Chủ tài khoản</dt><dd>${esc(b.holder)}</dd>
      <dt>Số tiền gợi ý</dt><dd id="spAmt">${fmtVnd(TREATS[0].amount)}</dd>
      <dt>Nội dung</dt><dd>${esc(TRANSFER_NOTE)} <button class="btn sm" type="button" data-copy="${esc(TRANSFER_NOTE)}">Chép</button></dd>
    </dl>` : ''}
    ${safeLink(DONATE.link) ? `<div class="acts"><a class="btn pri" href="${esc(safeLink(DONATE.link))}" target="_blank" rel="noopener">Mời cà phê ›</a></div>` : ''}
    <p class="hint">Mời bao nhiêu cũng quý, không mời cũng không sao: cứ học đều là chủ sốp vui rồi. 감사합니다! 💚</p>` : ''}`;
}

/** Gửi thẳng vào Google Form ngay trong app, không cần tài khoản. */
function formHTML() {
  return `<p class="hint">Gửi thẳng cho chủ sốp, không cần tài khoản. Không gửi kèm tiến độ học.</p>
    <form class="sp-form" id="spForm" novalidate>
      <div class="sp-kinds" role="radiogroup" aria-label="Loại phản hồi">${Object.entries(KINDS).map(([k, name], i) => `
        <button class="sp-kind${i ? '' : ' on'}" type="button" role="radio" aria-checked="${i ? 'false' : 'true'}" data-kind="${k}">${k === 'bug' ? '🐞' : '💡'} ${esc(name)}</button>`).join('')}</div>
      <label for="spMsg" class="sp-lbl" id="spMsgLbl">Lỗi gì xảy ra? Bạn đã làm gì, thấy gì, lẽ ra phải thấy gì?</label>
      <textarea id="spMsg" rows="5" maxlength="${MAX_MESSAGE}" required></textarea>
      <label for="spContact" class="sp-lbl">Cách liên hệ lại (không bắt buộc): Zalo, email…</label>
      <input id="spContact" type="text" maxlength="200" autocomplete="off">
      <label class="sp-check"><input type="checkbox" id="spDev" checked> Gửi kèm thông tin máy để dễ tìm lỗi</label>
      <details class="sp-dev"><summary>Xem thông tin máy sẽ gửi</summary><pre id="spDevText"></pre></details>
      <div class="acts"><button class="btn pri" type="submit" id="spSend">Gửi</button></div>
    </form>
    <p class="hint">Có tài khoản GitHub? Có thể <a id="spGh" href="${esc(issueUrl('bug'))}" target="_blank" rel="noopener">báo trên GitHub ›</a></p>`;
}

/** Chưa cấu hình form: mở issue GitHub điền sẵn. */
function githubHTML() {
  return `<p class="hint">Mở trang GitHub của app với mẫu điền sẵn (cần tài khoản GitHub miễn phí). App chỉ gửi kèm phiên bản, loại máy và cỡ màn hình, không gửi tiến độ học.</p>
    <div class="sp-list">
      <a class="gm-card" id="spBug" href="${esc(issueUrl('bug'))}" target="_blank" rel="noopener"><span class="gm-ic">🐞</span>
        <span><b>Báo lỗi</b><small>Chỗ nào hiện sai, bấm không được, đáp án nhầm…</small></span></a>
      <a class="gm-card" id="spIdea" href="${esc(issueUrl('idea'))}" target="_blank" rel="noopener"><span class="gm-ic">💡</span>
        <span><b>Góp ý</b><small>Muốn thêm bài, thêm game, đổi giao diện…</small></span></a>
    </div>`;
}

const PROMPT = {
  bug: 'Lỗi gì xảy ra? Bạn đã làm gì, thấy gì, lẽ ra phải thấy gì?',
  idea: 'Bạn muốn app có thêm hoặc thay đổi gì? Điều đó giúp bạn học tốt hơn thế nào?',
};

function bindForm(root) {
  const q = s => root.querySelector(s);
  const form = q('#spForm');
  if (!form) return;
  let kind = 'bug';
  const msg = q('#spMsg'), send = q('#spSend');
  q('#spDevText').textContent = deviceInfo(env());
  for (const b of root.querySelectorAll('.sp-kind')) b.onclick = () => {
    kind = b.dataset.kind;
    for (const x of root.querySelectorAll('.sp-kind')) { const on = x === b; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); }
    q('#spMsgLbl').textContent = PROMPT[kind];
    q('#spGh').href = issueUrl(kind, env());
  };
  q('#spGh').onclick = () => { q('#spGh').href = issueUrl(kind, env()); };
  form.onsubmit = async e => {
    e.preventDefault();
    const message = msg.value.trim();
    if (message.length < 5) { toast('Viết thêm một chút để chủ sốp hiểu nha.'); msg.focus(); return; }
    if (navigator.onLine === false) { toast('Đang không có mạng. Bạn gửi lại khi có mạng nha, nội dung vẫn còn đây.'); return; }
    send.disabled = true; send.textContent = 'Đang gửi…';
    const body = formBody(FEEDBACK, { kind, message, contact: q('#spContact').value, device: q('#spDev').checked ? deviceInfo(env()) : '' });
    try {
      // Google Form không cho đọc phản hồi từ trang khác (no-cors): gửi được là coi như xong.
      await fetch(FEEDBACK.action, { method: 'POST', mode: 'no-cors', body });
      form.reset(); msg.value = '';
      toast('Đã gửi. Cảm ơn bạn nhiều 💚');
    } catch {
      toast('Chưa gửi được, bạn thử lại sau nha. Nội dung vẫn còn đây.');
    } finally {
      send.disabled = false; send.textContent = 'Gửi';
    }
  };
}

export function bindSupport(root) {
  const q = s => root.querySelector(s);
  bindForm(root);
  // Link GitHub: điền thông tin máy; tạo lại lúc bấm để lấy đúng giao diện hiện tại.
  const links = { spBug: 'bug', spIdea: 'idea' };
  for (const [id, kind] of Object.entries(links)) {
    const a = q('#' + id);
    if (!a) continue;
    a.href = issueUrl(kind, env());
    a.onclick = () => { a.href = issueUrl(kind, env()); };
  }

  for (const btn of root.querySelectorAll('.sp-treat')) btn.onclick = () => {
    const t = TREATS[+btn.dataset.i];
    for (const x of root.querySelectorAll('.sp-treat')) { const on = x === btn; x.classList.toggle('on', on); x.setAttribute('aria-checked', String(on)); }
    q('#spLine').textContent = t.line;
    for (const id of ['#spAmt', '#spQrAmt']) { const el = q(id); if (el) el.textContent = fmtVnd(t.amount); }
  };
  for (const btn of root.querySelectorAll('[data-copy]')) btn.onclick = async () => {
    try { await navigator.clipboard.writeText(btn.dataset.copy); toast('Đã chép. Cảm ơn bạn nhiều 💚'); }
    catch { toast('Không chép được, bạn chép tay giúp chủ sốp nha.'); }
  };
}
