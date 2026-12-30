// Tab "Luyện tập": luyện viết tay và các mini-game ôn từ đã học.
import { esc } from '../../lib/util.js';
import { GAMES } from '../../lib/games/games.js';
import { rankOf, FREEZE_PRICE, FREEZE_MAX } from '../../lib/games/score.js';
import { daySlug } from '../../lib/course/levels.js';
import { state, profile, today, today0, learnedCards, buyFreeze, todayGame, gameScope, gameLock, gameHref } from '../../app/state.js';
import { toast } from '../../ui/dom.js';
import { enter, view } from '../../ui/shell.js';

export function showPractice() {
  enter('practice');
  const pool = learnedCards(), scope = gameScope(), daily = todayGame(pool), dailyDone = state.game.daily === today0();
  const g = GAMES.find(x => x.id === daily);

  view().innerHTML = `<section class="band"><div class="wrap narrow">
    <h1>Luyện tập</h1>
    <p class="lead">Viết tay và chơi game. Game dùng từ, câu và ngữ pháp trong các buổi bạn đã học. Từ nào trả lời sai sẽ được hẹn ôn lại trong Flashcard.</p>
    <a class="gm-card gm-write" href="#write-${daySlug(today())}"><span class="gm-ic">✍️</span>
      <span><b>Luyện viết</b><small>Tô chữ theo mẫu, xem thứ tự nét, viết nhớ và chấm điểm.</small></span></a>
    <a class="gm-card gm-write" href="#thi-thu"><span class="gm-ic">📝</span>
      <span><b>Thi thử TOPIK</b><small>Đề Nghe và Đọc có giờ, chấm điểm ngay, giải thích từng câu.</small>${state.exams.cur ? '<em>Có bài đang làm dở</em>' : ''}</span></a>
    <h2>Game</h2>
    <a class="gm-card gm-feature" href="#seoul"><span class="gm-ic">🏙️</span>
      <span><b>Một năm ở Seoul</b><small>Tự đi lại trong một khu phố ở Seoul: chào hàng xóm, vào cửa hàng tìm đồ theo nhãn tiếng Hàn, tự đếm tiền trả, gọi cà phê, kịp giờ xuống ga đi làm.</small><em>${profile().level === 'cap-0' ? 'Bản dễ cho Nhập môn: tìm biển hiệu, chào hỏi, mua đồ' : 'Mỗi ngày thật là một ngày ở Seoul'}</em></span></a>
    ${pointsHTML()}
    ${g ? `<p class="note">${dailyDone ? '✓ Đã xong thử thách hôm nay' : 'Thử thách hôm nay'}: <a href="#game-${gameHref(g.id)}">${g.icon} ${esc(g.name)}</a>${dailyDone ? '. Mai có game khác.' : '. Chơi một lượt để hoàn thành.'}</p>` : ''}
    <div class="gm-list">${GAMES.map(x => {
      const why = gameLock(x.id, pool, scope), best = state.game.best[x.id];
      const meta = why || (best ? `Kỷ lục: ${best} điểm` : 'Chưa chơi lần nào');
      return why
        ? `<div class="gm-card off" aria-disabled="true"><span class="gm-ic">${x.icon}</span><span><b>${esc(x.name)}</b><small>${esc(x.desc)}</small><em>${esc(meta)}</em></span></div>`
        : `<a class="gm-card" href="#game-${x.id}"><span class="gm-ic">${x.icon}</span><span><b>${esc(x.name)}</b><small>${esc(x.desc)}</small><em>${esc(meta)}</em></span></a>`;
    }).join('')}</div>
    <p class="hint">Thời gian chơi được tính vào số phút học hôm nay.</p>
  </div></section>`;
  const btn = view().querySelector('#buyFreeze');
  if (btn) btn.onclick = () => {
    const r = buyFreeze();
    toast(r.ok ? (r.used ? '❄️ Đã đổi và dùng ngay cho ngày bạn quên học, chuỗi được giữ' : '❄️ Đã đổi 1 đóng băng chuỗi') : r.why);
    if (r.ok) showPractice();
  };
}

/** Khung điểm: danh hiệu theo điểm tích lũy, điểm còn lại và chỗ đổi đóng băng chuỗi. */
function pointsHTML() {
  const g = state.game, r = rankOf(g.xp);
  const pct = r.next ? Math.round(((g.xp - r.min) / (r.next - r.min)) * 100) : 100;
  const full = g.freezes >= FREEZE_MAX, poor = g.coins < FREEZE_PRICE;
  return `<div class="gm-pts">
    <p class="gm-rank"><span class="gm-ic">${r.icon}</span><span><b>${esc(r.name)}</b><small>${g.xp} điểm tích lũy${r.next ? ` · còn ${r.next - g.xp} điểm lên hạng tiếp theo` : ' · hạng cao nhất'}</small></span></p>
    <div class="bar" role="img" aria-label="Tiến tới hạng tiếp theo ${pct}%"><i style="width:${pct}%"></i></div>
    <p class="gm-shop"><span>Điểm còn lại: <b>${g.coins}</b> · ❄️ ${g.freezes}/${FREEZE_MAX}</span>
      <button class="btn" type="button" id="buyFreeze"${full || poor ? ' disabled' : ''}>Đổi ${FREEZE_PRICE} điểm lấy ❄️</button></p>
    <p class="hint">❄️ Đóng băng chuỗi: hôm nào quên học, app tự dùng để chuỗi ngày học không bị mất. Giữ tối đa ${FREEZE_MAX}. Đổi điểm không làm giảm điểm tích lũy và danh hiệu.</p>
  </div>`;
}
