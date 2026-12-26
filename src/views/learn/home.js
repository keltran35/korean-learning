import { esc } from '../../lib/util.js';
import { itemsFor, weekOf } from '../../lib/course/course.js';
import { planFor, planCols } from '../../lib/course/plan.js';
import { daySlug, levelById } from '../../lib/course/levels.js';
import { S, strokeLength } from '../../lib/korean/strokes.js';
import { state, today, path, profile, reviewQueue, today0, lastBackup, todayGame, gameHref } from '../../app/state.js';
import { streak, dayLog } from '../../lib/progress/stats.js';
import { donateReady } from '../../lib/support.js';
import { daysSinceBackup } from '../../app/backup.js';
import { gameById } from '../../lib/games/games.js';
import { $, dpr, reduceMotion } from '../../ui/dom.js';
import { enter, onLeave, view } from '../../ui/shell.js';
import { paper, jamoPath, jamoNumbers, textGlyphs, COLORS } from '../../ui/canvas.js';
import { say } from '../../ui/speech.js';
import { dayRow } from './parts.js';

export function showHome() {
  enter('home');
  const steps = path(), d = today(), total = steps.length, doneCount = steps.filter(x => state.done.has(x.id)).length, wk = weekOf(d);
  const it = itemsFor(d), glyph = it.jamo[0] || it.words[0] || '한';
  const plan = planFor(profile().minutes);
  const due = reviewQueue().length, st = streak(state.log, today0()), mins = dayLog(state.log, today0()).m;
  // Nhắc sao lưu khi đã có kha khá tiến độ mà 14 ngày chưa sao lưu.
  const sinceBackup = daysSinceBackup(lastBackup());
  const remindBackup = state.done.size >= 3 && sinceBackup >= 14;
  const game = gameById(todayGame()), gameDone = state.game.daily === today0();
  const ice = state.game.freezes ? ` · ❄️ ${state.game.freezes}` : '';
  const streakText = (st.count
    ? `Chuỗi ${st.count} ngày${st.today ? '' : ' · học hôm nay để giữ chuỗi'}`
    : 'Bắt đầu chuỗi ngày học từ hôm nay') + ice;
  // Vừa tự dùng đóng băng cho ngày quên học: báo một lần.
  const thawed = state.frozenNow.length;
  state.frozenNow = [];

  view().innerHTML = `<section class="band hero"><div class="wrap hero-g">
    <div>
      <p class="kick">${esc(levelById(d.level).name)} · Tuần ${wk} · ${esc(d.phase.name)}</p>
      <h1>${esc(d.label)}</h1><p class="sub">${esc(d.title)}</p>
      <div class="acts"><a class="btn pri" href="#day-${daySlug(d)}">Vào bài hôm nay</a>${due ? `<a class="btn" href="#review">Ôn ${due} flashcard</a>` : ''}${game ? `<a class="btn" href="#game-${gameHref(game.id)}" title="Thử thách hôm nay: ${esc(game.name)}">${gameDone ? '✓ ' : ''}${game.icon} Chơi 2 phút</a>` : ''}</div>
      <div class="prog"><div class="bar"><i style="width:${((doneCount / total) * 100).toFixed(1)}%"></i></div>
        <span>${doneCount}/${total} buổi đã xong · hôm nay ${mins}/${profile().minutes} phút</span>
        <span>${streakText}</span>${thawed ? `<span>❄️ Đã dùng ${thawed} đóng băng cho ngày bạn quên học, chuỗi vẫn được giữ.</span>` : ''}</div>
    </div>
    <div class="pic"><canvas id="heroCv" role="img" aria-label="Thứ tự nét chữ ${esc(glyph)}"></canvas>
      <small>Chạm vào chữ để nghe · ${S[glyph] ? 'thứ tự nét' : 'chữ trong bài'}</small></div>
  </div></section>
  <section class="band"><div class="wrap narrow">
    <h2>Tuần ${wk}</h2><div class="rows">${steps.filter(x => weekOf(x) === wk).map(x => dayRow(x, d)).join('')}</div>
    <h2>Một buổi ${plan.reduce((a, p) => a + p[1], 0)} phút</h2>
    <div class="plan" style="${planCols(plan)}">${plan.map(([t, m]) => `<div><i></i>${t}<br>${m}′</div>`).join('')}</div>
    <p class="hint"><a href="#start">Đổi cấp độ, kỹ năng hoặc thời lượng</a></p>
    ${remindBackup ? `<p class="note">${Number.isFinite(sinceBackup) ? `Đã ${sinceBackup} ngày bạn chưa sao lưu tiến độ.` : 'Bạn chưa sao lưu tiến độ lần nào.'} <a href="#me-sao-luu">Sao lưu ngay ›</a></p>` : ''}
    <p class="hint sp-foot"><a href="#huong-dan">📖 Hướng dẫn</a> · <a href="#me-gop-y">🐞 Báo lỗi · 💡 Góp ý</a>${donateReady() ? ' · <a href="#me-moi-cafe">☕ Mời chủ sốp ly cà phê</a>' : ''}</p>
  </div></section>`;

  const cv = $('#heroCv'), sz = Math.round(cv.getBoundingClientRect().width) || 260;
  cv.width = sz * dpr; cv.height = sz * dpr;
  const x = cv.getContext('2d');
  cv.onclick = () => say(glyph);

  if (S[glyph]) {
    // Hoạt ảnh thứ tự nét lặp lại.
    const total = S[glyph].reduce((a, s) => a + strokeLength(s), 0);
    let t0 = performance.now(), raf = 0;
    const frame = now => {
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      paper(x, sz, sz, sz, 1);
      x.lineCap = x.lineJoin = 'round'; x.lineWidth = sz * 0.07;
      x.strokeStyle = '#e6ece9'; jamoPath(x, glyph, sz, 0, Infinity);
      const p = reduceMotion ? Infinity : ((now - t0) / 1000) * 90;
      x.strokeStyle = COLORS.teal; jamoPath(x, glyph, sz, 0, p);
      jamoNumbers(x, glyph, sz);
      if (!reduceMotion) { if (p > total + 90) t0 = now; raf = requestAnimationFrame(frame); }
    };
    raf = requestAnimationFrame(frame);
    onLeave(() => cancelAnimationFrame(raf));
  } else {
    const draw = () => { x.setTransform(dpr, 0, 0, dpr, 0, 0); paper(x, sz, sz, sz, 1); x.fillStyle = COLORS.teal; textGlyphs(x, glyph[0], sz, 'fill'); };
    draw();
    document.fonts?.load('400 40px "Noto Sans KR"', glyph).then(draw, () => {});
  }
}
