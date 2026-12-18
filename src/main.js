import './styles.css';
import { courseMarkdown } from './content.js';
import { parse } from './lib/course.js';
import { state } from './state.js';
import { initRouter, route } from './router.js';
import { initSpeech } from './ui/speech.js';

state.course = parse(courseMarkdown);
initSpeech();
initRouter();
route();

// Service worker chỉ bật ở bản build, để lúc phát triển không bị cache cũ.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
