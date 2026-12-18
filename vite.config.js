import { defineConfig } from 'vite';

export default defineConfig({
  // Đường dẫn tương đối để chạy được ở https://<user>.github.io/<repo>/
  base: './',
  test: {
    include: ['tests/**/*.test.js'],
  },
});
