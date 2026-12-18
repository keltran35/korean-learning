// Service worker: chạy offline sau lần mở đầu tiên.
// File của app: ưu tiên mạng (luôn có bản mới), mất mạng thì dùng bản đã lưu.
// Font Google: lấy từ bản đã lưu nếu có.
const CACHE = 'han-ngu-v1';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png', './icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('han-ngu-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const put = (req, res) => caches.open(CACHE).then(c => c.put(req, res));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { put(req, res.clone()); return res; })));
    return;
  }
  if (url.origin !== location.origin) return;

  // File có mã băm trong tên (assets/*) không bao giờ đổi nội dung: lấy cache trước.
  if (url.pathname.includes('/assets/')) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => { if (res.ok) put(req, res.clone()); return res; })));
    return;
  }

  e.respondWith(
    fetch(req)
      .then(res => { if (res.ok) put(req, res.clone()); return res; })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('./index.html')))
  );
});
