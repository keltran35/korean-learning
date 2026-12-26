// Bài test xếp lớp (#test): làm từng nhóm câu từ dễ đến khó, dừng ở nhóm đầu tiên chưa đạt
// và đề xuất cấp học. Câu nghe: app đọc to bằng giọng tiếng Hàn, không hiện chữ.
import { esc } from '../../lib/util.js';
import { LEVELS, levelById } from '../../lib/course/levels.js';
import { parseQuiz, groupScore, placementResult, nearestAvailable, PASS } from '../../lib/course/quiz.js';
import { hasContent } from '../../app/content.js';
import { state } from '../../app/state.js';
import { enter, onLeave, view } from '../../ui/shell.js';
import { say } from '../../ui/speech.js';

let bank = null;
const loadBank = async () => (bank ??= parseQuiz((await import('../../../content/xep-lop/xep-lop.md?raw')).default));

export async function showTest() {
  enter('me');
  const back = state.profile ? '<a class="back" href="#me">‹ Tôi</a>' : '<a class="back" href="#start">‹ Chọn cấp</a>';
  view().innerHTML = `<section class="band"><div class="wrap narrow">${back}
    <h1>Bài test xếp lớp</h1><div id="tq"><p class="hint">Đang tải câu hỏi…</p></div></div></section>`;
  let groups;
  try { groups = await loadBank(); } catch { $q().innerHTML = '<p>Chưa tải được bài test. Kiểm tra mạng rồi thử lại.</p>'; return; }
  const total = groups.reduce((a, g) => a + g.questions.length, 0);
  let alive = true;
  onLeave(() => { alive = false; });

  function $q() { return view().querySelector('#tq'); }

  const intro = () => {
    $q().innerHTML = `<p class="lead">Khoảng 5–10 phút, tối đa ${total} câu, từ dễ đến khó. Bài test dừng ngay khi tới mức vừa sức bạn.</p>
      <ul class="md"><li>Không biết thì bấm <b>Chưa biết</b>, đừng đoán: đoán trúng sẽ xếp bạn vào cấp quá khó.</li>
        <li>Câu có nút <b>Nghe</b> là câu nghe: bật loa, nghe được nhiều lần.</li></ul>
      <div class="acts gap-top"><button class="btn pri" type="button" id="tGo">Bắt đầu</button>
        <a class="btn" href="#start-cap-0">Tôi chưa biết chữ Hàn</a></div>`;
    view().querySelector('#tGo').onclick = () => run();
  };

  const answers = {};
  let gi = 0, qi = 0, asked = 0;

  const run = () => {
    if (!alive) return;
    const g = groups[gi], q = g.questions[qi];
    asked++;
    $q().innerHTML = `<div class="quiz">
      <p class="hint">Câu ${asked} · ${esc(g.title)}</p>
      <div class="bar quiz-bar"><i style="width:${((asked - 1) / total) * 100}%"></i></div>
      <p class="quiz-q">${esc(q.q)}</p>
      ${q.audio ? '<p><button class="btn" type="button" id="qSay">🔊 Nghe</button></p>' : ''}
      <div class="quiz-opts">${q.options.map((o, i) => `<button class="choice" type="button" data-i="${i}"><b>${i + 1}</b><span>${esc(o)}</span></button>`).join('')}</div>
      <div class="acts gap-top"><button class="btn" type="button" data-i="-1">Chưa biết</button></div></div>`;
    if (q.audio) { const play = () => say(q.audio); view().querySelector('#qSay').onclick = play; play(); }
    view().querySelectorAll('[data-i]').forEach(b => (b.onclick = () => pick(+b.dataset.i)));
  };

  const pick = i => {
    const g = groups[gi];
    answers[g.questions[qi].n] = i;
    if (++qi < g.questions.length) return run();
    // Hết một nhóm: chưa đạt thì dừng, đạt thì sang nhóm khó hơn.
    if (!groupScore(g, answers).pass || ++gi >= groups.length) return result();
    qi = 0;
    run();
  };

  const result = () => {
    const r = placementResult(groups, answers);
    const avail = LEVELS.filter(l => hasContent(l.id)).map(l => l.id);
    const go = nearestAvailable(r.level, avail);
    const rec = levelById(r.level), goLv = levelById(go);
    const rows = r.scores.map(s => `<dt>${esc(levelById(s.level).name)}</dt>
      <dd>${s.right}/${s.total} câu ${s.pass ? '✓ đã vững' : '· chưa vững'}</dd>`).join('');
    $q().innerHTML = `<p class="kick">Kết quả</p>
      <h2 class="quiz-res">Cấp phù hợp: ${esc(rec.name)}</h2>
      <p>${esc(rec.desc)}</p>
      ${go !== r.level ? `<p class="note">${esc(rec.name)} đang được soạn. Trong lúc chờ, bạn có thể học ${esc(goLv.name)} để ôn chắc và luyện phản xạ.</p>` : ''}
      <dl class="facts">${rows}</dl>
      <p class="hint">Mỗi nhóm cần đúng từ ${Math.round(PASS * 100)}% để coi là đã vững.</p>
      <div class="acts gap-top"><a class="btn pri" href="#start-${go}">Học ${esc(goLv.name)}</a>
        <a class="btn" href="#start">Chọn cấp khác</a>
        <button class="btn" type="button" id="tAgain">Làm lại</button></div>`;
    view().querySelector('#tAgain').onclick = () => {
      for (const k in answers) delete answers[k];
      gi = qi = asked = 0;
      run();
    };
    $q().scrollIntoView({ block: 'start' });
  };

  intro();
}
