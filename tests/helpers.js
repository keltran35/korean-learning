import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const contentDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'content');
export const contentFiles = () => readdirSync(contentDir).filter(f => f.endsWith('.md')).sort();

/** Đọc toàn bộ giáo trình giống cách app gộp file (src/content.js). */
export const loadCourse = () => contentFiles().map(f => readFileSync(join(contentDir, f), 'utf8')).join('\n\n');
