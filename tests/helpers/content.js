import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const contentDir = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'content');

const mdIn = dir => readdirSync(join(contentDir, dir)).filter(f => f.endsWith('.md')).sort();

/** Thư mục cấp đang có nội dung, vd. ['cap-1-so-cap-1']. */
export const levelDirs = () =>
  readdirSync(contentDir).filter(d => d.startsWith('cap-') && statSync(join(contentDir, d)).isDirectory()).sort();

/** Mọi file Markdown trong content/, dạng 'thư-mục/tên.md'. */
export const contentFiles = () =>
  readdirSync(contentDir).filter(d => statSync(join(contentDir, d)).isDirectory()).flatMap(d => mdIn(d).map(f => `${d}/${f}`));

/** Đọc một thư mục giống cách app gộp file (src/app/content.js). */
export const loadDir = dir => mdIn(dir).map(f => readFileSync(join(contentDir, dir, f), 'utf8')).join('\n\n');
