// Tab "Tôi": hồ sơ học, thói quen (chuỗi ngày, 7 ngày gần nhất), bộ flashcard, tiến độ theo cấp, tài liệu, sao lưu,
// báo lỗi/góp ý, mời chủ sốp cà phê và thông tin tác giả, phiên bản.
import { esc } from '../../lib/util.js';
import { LEVELS, levelById } from '../../lib/course/levels.js';
import { streak, lastDays } from '../../lib/progress/stats.js';
import { deckStats } from '../../lib/progress/srs.js';
import { rankOf } from '../../lib/games/score.js';
import { state, profile, path, today, today0 } from '../../app/state.js';
import { enter, view } from '../../ui/shell.js';
import { backupHTML, bindBackup } from './backup.js';
import { supportHTML, bindSupport } from './support.js';
import { REPO } from '../../lib/support.js';

const WD = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

/** `focus`: 'sao-luu' | 'gop-y' | 'moi-cafe' để cuộn tới khung tương ứng (#me-sao-luu, #me-gop-y, #me-moi-cafe). */
export function showMe(focus) {
  enter('me');
  const p = profile(), lv = levelById(state.course.level);
  const steps = path(), doneHere = steps.filter(d => state.done.has(d.id)).length;
  const t = today0(), goal = p.minutes;
  const st = streak(state.log, t), week = lastDays(state.log, t, 7), deck = deckStats(state.srs, t);
  const rk = rankOf(state.game.xp);
  const sumM = week.reduce((a, x) => a + x.m, 0), sumC = week.reduce((a, x) => a + x.c, 0);
  // Số buổi đã xong ở mọi cấp (mã buổi dạng 'cap-1:15').
  const byLevel = LEVELS.map(l => [l, [...state.done].filter(id => id.startsWith(l.id + ':')).length]).filter(([, n]) => n);

  view().innerHTML = `<section class="band"><div class="wrap narrow">
    <h1>Tôi</h1>
    <p><a class="btn" href="#huong-dan">📖 Hướng dẫn sử dụng</a></p>
    <h2>Lộ trình đang học</h2>
    <dl class="facts">
      <dt>Cấp độ</dt><dd>${esc(lv.name)} <span class="hint">${esc(lv.topik)}</span></dd>
      <dt>Kỹ năng đào sâu</dt><dd>${p.skills.length ? p.skills.map(esc).join(', ') : 'Chưa chọn'}</dd>
      <dt>Mỗi ngày</dt><dd>${p.minutes} phút</dd>
      <dt>Tiến độ</dt><dd>${doneHere}/${steps.length} buổi · buổi tiếp theo: ${esc(today().label)}</dd>
    </dl>
    <div class="acts"><a class="btn pri" href="#start">Đổi lộ trình</a><a class="btn" href="#test">Làm bài test xếp lớp</a></div>
    <h2>Thói quen học</h2>
    <p>${st.count ? `<b>Chuỗi ${st.count} ngày</b>${st.today ? '' : ' · hôm nay chưa học, học một chút để giữ chuỗi'}` : 'Chưa có chuỗi ngày học. Học hôm nay để bắt đầu.'}</p>
    <p>${rk.icon} ${esc(rk.name)} · ${state.game.xp} điểm tích lũy · ❄️ ${state.game.freezes} đóng băng chuỗi · <a href="#practice">đổi điểm</a></p>
    <div class="week" role="img" aria-label="Số phút học 7 ngày gần nhất">${week.map(x => `
      <div class="wk-col${x.key === t ? ' now' : ''}" title="${x.m} phút · ${x.c} flashcard">
        <span class="wk-m">${x.f && !x.m ? '❄️' : x.m || ''}</span>
        <i style="height:${Math.min(100, Math.round((x.m / goal) * 100))}%"></i>
        <span class="wk-d">${WD[new Date(x.key + 'T00:00').getDay()]}</span>
      </div>`).join('')}</div>
    <p class="hint">Số phút đồng hồ buổi học đã chạy mỗi ngày; cột đầy là đạt mục tiêu ${goal} phút. 7 ngày qua: ${sumM} phút, ôn ${sumC} lượt flashcard.</p>
    <h2>Bộ flashcard</h2>
    <p>${deck.total ? `${deck.total} flashcard · ${deck.learning} đang nhớ · ${deck.fresh} chưa học · ${deck.due} đến hạn hôm nay` : 'Chưa có flashcard. Hoàn thành một buổi học để thêm flashcard.'}</p>
    ${deck.total ? '<div class="acts"><a class="btn" href="#review">Ôn flashcard</a></div>' : ''}
    ${byLevel.length > 1 ? `<h2>Đã học ở các cấp</h2><dl class="facts">${byLevel.map(([l, n]) => `<dt>${esc(l.name)}</dt><dd>${n} buổi</dd>`).join('')}</dl>` : ''}
    <h2>Tài liệu</h2>
    <p><a href="#tra-cuu">🔎 Tra cứu</a> · <a href="#so-tay">📒 Sổ tay ngữ pháp</a></p>
    <p><a href="#lib">Tổng quan, lộ trình, đáp án, đề TOPIK và công cụ luyện phản xạ ›</a></p>
    ${backupHTML()}
    ${supportHTML()}
    <footer class="credit">
      <p><b>Hàn ngữ 30 phút</b> · Phiên bản 2026</p>
      <p>Thực hiện: <a href="https://github.com/${REPO.split('/')[0]}" target="_blank" rel="noopener">${REPO.split('/')[0]}</a></p>
      <p>Mã nguồn MIT · Giáo trình CC BY-NC 4.0 · <a href="https://github.com/${REPO}" target="_blank" rel="noopener">GitHub</a></p>
    </footer>
  </div></section>`;
  bindBackup(view());
  bindSupport(view());
  if (focus) document.getElementById(focus)?.scrollIntoView();
}
