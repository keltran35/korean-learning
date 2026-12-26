import './styles/index.css';
import { openLevel } from './app/content.js';
import { profile } from './app/state.js';
import { initRouter, route } from './app/router.js';
import { initSpeech } from './ui/speech.js';
import { view } from './ui/shell.js';

initSpeech();
initRouter();

openLevel(profile().level).then(() => route(), () => {
  // Mất mạng ở lần mở đầu tiên: phần giáo trình chưa kịp lưu lại để dùng offline.
  view().innerHTML = `<section class="band"><div class="wrap narrow"><h1>Chưa tải được giáo trình</h1>
    <p class="lead">Kiểm tra kết nối mạng rồi mở lại app. Sau lần tải đầu tiên, app dùng được cả khi không có mạng.</p>
    <p><button class="btn pri" type="button" id="retry">Thử lại</button></p></div></section>`;
  document.getElementById('retry').onclick = () => location.reload();
});

// Service worker chỉ bật ở bản build, để lúc phát triển không bị cache cũ.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
