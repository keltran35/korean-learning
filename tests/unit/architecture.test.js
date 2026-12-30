// Giữ ranh giới các tầng (docs/kien-truc.md): logic thuần không phụ thuộc giao diện, three.js chỉ nằm trong bản 3D.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, posix, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
const files = readdirSync(root, { recursive: true }).map(f => f.replaceAll('\\', '/')).filter(f => f.endsWith('.js'));
/** Các file (tính từ src/) hoặc thư viện mà `f` import, kể cả import động. */
const importsOf = f => [...readFileSync(join(root, f), 'utf8').matchAll(/(?:^import\s|^\}|^export\s[^\n]*?)[^'\n]*?from\s+'([^']+)'|^import\s+'([^']+)'|import\('([^']+)'\)/gm)]
  .map(m => m[1] || m[2] || m[3]).map(s => (s.startsWith('.') ? posix.join(posix.dirname(f), s) : s));
const wrong = (from, ok) => files.filter(f => from.test(f)).flatMap(f => importsOf(f).filter(t => !ok.test(t)).map(t => `${f} → ${t}`));

describe('ranh giới các tầng', () => {
  it('lib/ chỉ dùng lib/', () => {
    expect(files.filter(f => f.startsWith('lib/')).flatMap(importsOf).length).toBeGreaterThan(10);
    expect(wrong(/^lib\//, /^lib\//)).toEqual([]);
  });
  it('seoul/lib/ chỉ dùng lib/ và seoul/lib/', () => {
    expect(wrong(/^seoul\/lib\//, /^(seoul\/)?lib\//)).toEqual([]);
  });
  it('ui/ không gọi views/ hay seoul/', () => {
    expect(wrong(/^ui\//, /^(ui|lib|app)\//)).toEqual([]);
  });
  it('ngoài seoul/ chỉ router gọi màn game, state và backup dùng logic của game', () => {
    const l = files.filter(f => !f.startsWith('seoul/')).flatMap(f => importsOf(f).filter(t => t.startsWith('seoul/')).map(t => `${f} → ${t}`));
    expect(l.filter(x => !/^app\/(router\.js → seoul\/view\/index\.js|(state|backup)\.js → seoul\/lib\/)/.test(x))).toEqual([]);
  });
  it('Seoul, Thi thử, Hướng dẫn chỉ được import động (không vào chunk chính)', () => {
    const heavy = /(seoul\/view\/index|practice\/exam|me\/guide)\.js'/;
    const l = files.flatMap(f => readFileSync(join(root, f), 'utf8').split('\n').filter(x => heavy.test(x) && !/import\('/.test(x)).map(x => `${f}: ${x}`));
    expect(l).toEqual([]);
  });
  it('three.js chỉ được import trong seoul/3d/ (chunk tải riêng)', () => {
    const l = files.filter(f => importsOf(f).some(t => t.startsWith('three')));
    expect(l.length).toBeGreaterThan(0);
    expect(l.filter(f => !f.startsWith('seoul/3d/'))).toEqual([]);
    const enter = files.filter(f => !f.startsWith('seoul/3d/') && importsOf(f).some(t => t.startsWith('seoul/3d/')));
    expect(enter).toEqual(['seoul/view/data.js']);
  });
});
