// Nạp dữ liệu Một năm ở Seoul (cảnh, hàng, lời chào) và bộ vẽ 3D, chỉ khi mở game.
import { worldMarkdown } from '../../app/content.js';
import { parseScenes } from '../lib/scenes.js';
import { parseGoods } from '../lib/goods.js';
import { parseGreets } from '../lib/greets.js';
import { parseChapters } from '../lib/story.js';

export let scenes = null, goods = null, greets = {}, chapters = [];
export async function load() {
  if (scenes) return;
  const md = await worldMarkdown();
  scenes = parseScenes(md);
  goods = parseGoods(md);
  greets = parseGreets(md);
  chapters = parseChapters(md);
}
// Bộ vẽ 3D (three.js) tải riêng, chỉ khi mở Seoul. Không tải được (mất mạng lần đầu) hoặc quá lâu thì chơi bằng hình SVG.
export let art3d = null;
export const load3d = () => Promise.race([
  import('../3d/stage.js').then(m => { art3d = m; }).catch(() => {}),
  new Promise(r => { setTimeout(r, 6000); }),
]);
