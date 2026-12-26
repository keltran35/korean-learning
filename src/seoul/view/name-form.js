// Đặt tên, chọn nhân vật (#seoul-ten).
import { state, saveWorld } from '../../app/state.js';
import { person, playerDef } from '../art/people.js';
import { view } from '../../ui/shell.js';
import { esc } from '../../lib/util.js';
import { NAMES, cleanName, cleanViName } from '../lib/names.js';
import { town } from './town.js';

// ---- Đặt tên, chọn nhân vật

export function nameForm(first) {
  const w = state.world;
  const look = l => `<label class="sw-look"><input type="radio" name="look" value="${l}"${w.look === l ? ' checked' : ''}>
    <svg viewBox="0 0 100 150" aria-hidden="true">${person(playerDef(l), 'vui')}</svg><span>${l === 'nu' ? 'Nữ' : 'Nam'}</span></label>`;
  view().innerHTML = `<section class="band"><div class="wrap narrow">
    <a class="back" href="${first ? '#practice' : '#seoul'}">‹ ${first ? 'Luyện tập' : 'Một năm ở Seoul'}</a>
    <h1>🏙️ ${first ? 'Sang Seoul làm việc' : 'Nhân vật của bạn'}</h1>
    ${first ? `<p class="lead">Bạn vừa nhận việc ở một công ty tại Seoul. Mỗi ngày thật là một ngày ở đây: tự đi lại trên phố, vào cửa hàng, gọi món, trả tiền, chào hỏi hàng xóm, tất cả bằng tiếng Hàn.</p>` : ''}
    <form class="sw-name" id="swName">
      <label>Tên của bạn (tiếng Việt)<input id="swVi" maxlength="20" autocomplete="off" value="${esc(w.vi)}"></label>
      <label>Tên viết bằng chữ Hàn (mọi người sẽ gọi bạn bằng tên này)<input id="swKo" lang="ko" maxlength="4" autocomplete="off" value="${esc(w.name)}"></label>
      <p class="hint">Gợi ý: ${NAMES.map(([vi, ko]) => `<button class="sw-pick" type="button" data-vi="${esc(vi)}" data-ko="${esc(ko)}">${esc(vi)} ${esc(ko)}</button>`).join(' ')}</p>
      <fieldset class="sw-looks"><legend>Nhân vật</legend>${look('nu')}${look('nam')}</fieldset>
      <p class="sw-err" id="swErr" role="alert"></p>
      <div class="acts"><button class="btn pri" type="submit">${first ? 'Sang Seoul ›' : 'Lưu'}</button></div>
    </form>
  </div></section>`;
  const $ = s => view().querySelector(s);
  view().querySelectorAll('.sw-pick').forEach(b => (b.onclick = () => { $('#swVi').value = b.dataset.vi; $('#swKo').value = b.dataset.ko; }));
  $('#swName').onsubmit = e => {
    e.preventDefault();
    const ko = cleanName($('#swKo').value), vi = cleanViName($('#swVi').value);
    if (!vi) { $('#swErr').textContent = 'Hãy nhập tên tiếng Việt.'; return; }
    if (!ko) { $('#swErr').textContent = 'Tên chữ Hàn gồm 1–4 chữ Hangul, vd. 란 (Lan), 민 (Minh). Chọn một gợi ý nếu chưa gõ được chữ Hàn.'; return; }
    saveWorld({ ...state.world, name: ko, vi, look: view().querySelector('input[name=look]:checked')?.value === 'nam' ? 'nam' : 'nu' });
    if (location.hash === '#seoul') town(); else location.hash = '#seoul';
  };
}
