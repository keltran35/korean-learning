// Chọn cấp độ, kỹ năng muốn đào sâu và thời lượng mỗi ngày.
// Dùng cho lần đầu mở app (chưa có hồ sơ) và khi đổi lộ trình từ tab Tôi.
import { esc } from '../../lib/util.js';
import { LEVELS, SKILLS, levelById } from '../../lib/course/levels.js';
import { MINUTES } from '../../lib/course/plan.js';
import { hasContent, openLevel } from '../../app/content.js';
import { state, profile, setProfile } from '../../app/state.js';
import { $, toast } from '../../ui/dom.js';
import { backupHTML, bindBackup } from './backup.js';
import { enter, view } from '../../ui/shell.js';
import { go } from '../../app/router.js';

/** `level`: cấp chọn sẵn (vd. từ kết quả bài test, #start-cap-1). */
export function showStart(level) {
  enter('me');
  const first = !state.profile;
  const p = { ...profile(), skills: [...profile().skills] };
  if (level && hasContent(level)) p.level = level;
  if (!hasContent(p.level)) p.level = LEVELS.find(l => hasContent(l.id)).id;

  view().innerHTML = `<section class="band"><div class="wrap narrow">
    ${first ? '' : '<a class="back" href="#me">‹ Tôi</a>'}
    <h1>${first ? 'Bắt đầu học' : 'Đổi lộ trình'}</h1>
    <p class="lead">${first
      ? 'Chọn 3 điều dưới đây để app dựng lộ trình cho bạn. Đổi lại lúc nào cũng được trong tab Tôi. Lần đầu dùng? <a href="#huong-dan">Xem hướng dẫn sử dụng</a>.'
      : 'Các buổi đã hoàn thành vẫn được giữ nguyên khi đổi.'}</p>

    <h2>1. Cấp độ</h2>
    <div class="choices" id="lvls">${LEVELS.map(l => {
      const ok = hasContent(l.id);
      return `<button type="button" class="choice" data-v="${l.id}" ${ok ? '' : 'disabled'}>
        <b>${esc(l.name)}</b><small>${esc(l.topik)}${ok ? '' : ' · sắp có'}</small><span>${esc(l.desc)}</span></button>`;
    }).join('')}</div>
    <p class="hint">Đọc được chữ Hàn nhưng chưa học ngữ pháp thì chọn Sơ cấp 1. Chưa chắc? <a href="#test">Làm bài test xếp lớp</a> (5–10 phút).</p>

    <h2>2. Kỹ năng muốn đào sâu</h2>
    <p class="hint">Chọn bao nhiêu cũng được, hoặc bỏ trống. Mỗi kỹ năng thêm 8 bài đào sâu, xếp ngay sau buổi học có kiến thức nền của bài đó. Hiện có ở Sơ cấp 1, Sơ cấp 2, Trung cấp 1 và Trung cấp 2.</p>
    <div class="seg" id="skills">${SKILLS.map(s => `<button type="button" class="btn" data-v="${esc(s)}">${esc(s)}</button>`).join('')}</div>

    <h2>3. Mỗi ngày học bao lâu?</h2>
    <div class="seg" id="mins">${MINUTES.map(m => `<button type="button" class="btn" data-v="${m}">${m} phút</button>`).join('')}</div>
    <p class="hint">Buổi học vẫn đủ 5 phần (ôn, bài giảng, bài tập, phản xạ, flashcard), thời gian mỗi phần co giãn theo lựa chọn.</p>

    <div class="acts gap-top"><button class="btn pri" type="button" id="save">${first ? 'Bắt đầu học' : 'Lưu thay đổi'}</button></div>
    ${first ? `<details class="answers gap-top"><summary>Đã học trên máy khác? Nhập tiến độ</summary>${backupHTML({ importOnly: true })}</details>` : ''}
  </div></section>`;
  if (first) bindBackup(view());

  const paint = () => {
    for (const b of view().querySelectorAll('#lvls .choice')) mark(b, b.dataset.v === p.level);
    for (const b of view().querySelectorAll('#skills .btn')) mark(b, p.skills.includes(b.dataset.v));
    for (const b of view().querySelectorAll('#mins .btn')) mark(b, +b.dataset.v === p.minutes);
  };
  view().querySelectorAll('#lvls .choice').forEach(b => (b.onclick = () => { p.level = b.dataset.v; paint(); }));
  view().querySelectorAll('#skills .btn').forEach(b => (b.onclick = () => {
    const s = b.dataset.v;
    p.skills = p.skills.includes(s) ? p.skills.filter(x => x !== s) : [...p.skills, s];
    paint();
  }));
  view().querySelectorAll('#mins .btn').forEach(b => (b.onclick = () => { p.minutes = +b.dataset.v; paint(); }));
  paint();

  $('#save').onclick = async e => {
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      await openLevel(p.level);
    } catch {
      btn.disabled = false;
      return toast('Chưa tải được giáo trình của cấp này. Kiểm tra mạng rồi thử lại.');
    }
    setProfile(p);
    toast(first ? `Bắt đầu ${levelById(p.level).name}, mỗi ngày ${p.minutes} phút.` : 'Đã cập nhật lộ trình.');
    go('');
  };
}

function mark(b, on) {
  b.classList.toggle('on', on);
  b.setAttribute('aria-pressed', String(on));
}
