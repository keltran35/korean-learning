import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';

// Phiên bản app (ngày build + mã commit) để đính kèm khi người học báo lỗi.
function appVersion() {
  const day = new Date().toISOString().slice(0, 10);
  try { return `${day} · ${execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim()}`; }
  catch { return day; }
}

export default defineConfig({
  // Đường dẫn tương đối để chạy được ở https://<user>.github.io/<repo>/
  base: './',
  define: { __APP_VERSION__: JSON.stringify(appVersion()) },
  test: {
    include: ['tests/**/*.test.js'],
  },
});
