// Màn #seoul: nạp dữ liệu, lần đầu thì đặt tên, rồi vào khu phố.
import '../../styles/seoul.css';
import { enter, view } from '../../ui/shell.js';
import { load, load3d } from './data.js';
import { state } from '../../app/state.js';
import { nameForm } from './name-form.js';
import { town } from './town.js';

let gen = 0;

/** Mở #seoul hoặc #seoul-ten. */
export async function showSeoul(arg = '') {
  enter('practice');
  const my = ++gen;
  view().innerHTML = '<section class="band"><div class="wrap narrow"><p class="hint">Đang mở Seoul…</p></div></section>';
  try { await Promise.all([load(), load3d()]); } catch {
    if (my === gen) view().innerHTML = '<section class="band"><div class="wrap narrow"><p>Chưa tải được Seoul. Kiểm tra mạng rồi thử lại.</p></div></section>';
    return;
  }
  if (my !== gen) return;
  if (arg && arg !== 'ten') { location.hash = '#seoul'; return; }
  // Lần đầu: đặt tên trước khi sang Seoul.
  if (arg === 'ten' || (!state.world.day && !state.world.today)) return nameForm(!arg);
  town();
}
