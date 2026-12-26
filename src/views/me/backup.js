// Khung "Sao lưu & chuyển máy" trong tab Tôi: tải/nhập file sao lưu, chép/dán mã tiến độ.
// Trước khi ghi đè luôn hiện tóm tắt bản sao lưu để người học xác nhận.
import { esc } from '../../lib/util.js';
import { checkBackup, toCode, fromCode, fileName, daysSinceBackup } from '../../app/backup.js';
import { backupNow, lastBackup, restore } from '../../app/state.js';
import { toast } from '../../ui/dom.js';

const fmtDate = iso => new Date(iso).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric' });

/** Khung đầy đủ ở tab Tôi; `importOnly` = chỉ phần nhập (màn chọn cấp trên máy mới). */
export function backupHTML({ importOnly = false } = {}) {
  const last = lastBackup(), n = daysSinceBackup(last);
  const head = importOnly ? '' : `<h2 id="sao-luu">Sao lưu &amp; chuyển máy</h2>
    <p class="hint">Tiến độ chỉ lưu trên trình duyệt của máy này.
      ${last ? `Lần sao lưu gần nhất: ${fmtDate(last)}${n >= 1 ? ` (${n} ngày trước)` : ''}.` : 'Bạn chưa sao lưu lần nào.'}
      Nên sao lưu trước khi xoá dữ liệu trình duyệt hoặc đổi máy.</p>`;
  return `${head}
    <div class="bk">
      <div class="bk-box"><b>File sao lưu</b><span class="hint">${importOnly ? 'Chọn file .json đã tải từ máy cũ.' : 'Giữ một bản trên máy, Drive hoặc email.'}</span>
        <div class="acts">${importOnly ? '' : '<button class="btn pri" type="button" id="bkSave">Tải file sao lưu</button>'}
          <label class="btn" for="bkFile">Nhập từ file</label>
          <input type="file" id="bkFile" accept=".json,application/json" hidden></div></div>
      <div class="bk-box"><b>Mã tiến độ</b><span class="hint">${importOnly ? 'Dán mã đã chép từ máy cũ (bắt đầu bằng KH1.).' : 'Chép mã, gửi sang máy kia (Zalo, email…) rồi dán vào đây.'}</span>
        <div class="acts">${importOnly ? '' : '<button class="btn" type="button" id="bkCopy">Chép mã tiến độ</button>'}
          <button class="btn" type="button" id="bkPaste">Dán mã</button></div>
        <div id="bkCode" hidden><textarea id="bkText" rows="4" spellcheck="false" autocomplete="off"
          aria-label="Mã tiến độ"></textarea>
          <div class="acts" id="bkCodeActs"></div></div></div>
    </div>
    <div id="bkAsk" class="bk-ask" role="alertdialog" aria-live="polite" hidden></div>`;
}

export function bindBackup(root) {
  const q = s => root.querySelector(s);
  const codeBox = q('#bkCode'), text = q('#bkText'), acts = q('#bkCodeActs'), ask = q('#bkAsk');

  // Hỏi lại trước khi ghi đè tiến độ hiện tại.
  const confirmRestore = obj => {
    let r;
    try { r = checkBackup(obj); } catch (e) { toast(e.message); return; }
    const s = r.summary;
    ask.hidden = false;
    ask.innerHTML = `<p><b>Nhập bản sao lưu${r.at ? ` ngày ${esc(fmtDate(r.at))}` : ''}?</b></p>
      <ul>${s.level ? `<li>Cấp độ: ${esc(s.level)}</li>` : ''}<li>${s.done} buổi đã xong</li>
        <li>${s.cards} flashcard</li><li>${s.days} ngày có nhật ký học</li></ul>
      <p class="hint">Tiến độ hiện có trên máy này sẽ bị thay thế bằng bản sao lưu.</p>
      <div class="acts"><button class="btn pri" type="button" data-a="ok">Thay thế</button>
        <button class="btn" type="button" data-a="no">Huỷ</button></div>`;
    // Về trang Hôm nay (bỏ #hash) và tải lại để mọi màn hình đọc dữ liệu mới.
    ask.querySelector('[data-a=ok]').onclick = () => { restore(r.data); location.href = location.pathname + location.search; };
    ask.querySelector('[data-a=no]').onclick = () => { ask.hidden = true; ask.innerHTML = ''; };
    ask.scrollIntoView({ block: 'center' });
    ask.querySelector('[data-a=ok]').focus({ preventScroll: true });
  };

  if (q('#bkSave')) q('#bkSave').onclick = () => {
    const blob = new Blob([JSON.stringify(backupNow(), null, 1)], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: fileName() });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    toast(`Đã tải ${a.download}.`);
  };

  q('#bkFile').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 5e6) return toast('File quá lớn, không phải bản sao lưu của app.');
    let obj;
    try { obj = JSON.parse(await f.text()); } catch { return toast('Không đọc được file. Hãy chọn file .json đã tải từ app.'); }
    confirmRestore(obj);
  };

  if (q('#bkCopy')) q('#bkCopy').onclick = async () => {
    const code = await toCode(backupNow());
    codeBox.hidden = false; text.value = code; text.readOnly = true;
    acts.innerHTML = `<span class="hint">${code.length.toLocaleString('vi-VN')} ký tự</span>`;
    try { await navigator.clipboard.writeText(code); toast('Đã chép mã tiến độ.'); }
    catch { text.focus(); text.select(); toast('Hãy chọn toàn bộ mã trong ô rồi chép.'); }
  };

  q('#bkPaste').onclick = () => {
    codeBox.hidden = false; text.readOnly = false; text.value = ''; text.placeholder = 'Dán mã bắt đầu bằng KH1.';
    acts.innerHTML = '<button class="btn pri" type="button" id="bkLoad">Nhập mã</button>';
    acts.querySelector('#bkLoad').onclick = async () => {
      if (!text.value.trim()) return toast('Ô mã đang trống.');
      try { confirmRestore(await fromCode(text.value)); } catch (e) { toast(e.message); }
    };
    text.focus();
  };
}
