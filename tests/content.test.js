// Kiểm tra giáo trình trong content/. Chạy `npm test` trước khi gửi PR sửa nội dung.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, splitDay, pairsOf, exerciseIds, answersOf, PLAN } from '../src/lib/course.js';
import { loadCourse, contentFiles, contentDir } from './helpers.js';

const course = parse(loadCourse());

describe('cấu trúc file', () => {
  it.each(contentFiles())('%s mở đầu bằng một tiêu đề ##', f => {
    const first = readFileSync(join(contentDir, f), 'utf8').split('\n').find(l => l.trim());
    expect(first).toMatch(/^## /);
  });
});

describe('giai đoạn và buổi học', () => {
  it('có ít nhất một giai đoạn và một buổi', () => {
    expect(course.phases.length).toBeGreaterThan(0);
    expect(course.days.length).toBeGreaterThan(0);
  });

  it('giai đoạn nào cũng có tên và có buổi học', () => {
    for (const p of course.phases) {
      expect(p.name, p.wk).toBeTruthy();
      expect(p.days.length, p.wk).toBeGreaterThan(0);
    }
  });

  it('số buổi tăng dần, không trùng, không nhảy cóc', () => {
    let expected = course.days[0].n;
    for (const d of course.days) {
      expect(d.n, `${d.label}: buổi trước kết thúc ở ngày ${expected - 1}`).toBe(expected);
      expect(d.end).toBeGreaterThanOrEqual(d.n);
      expected = d.end + 1;
    }
  });

  it('buổi nào cũng có tên và nội dung', () => {
    for (const d of course.days) {
      expect(d.title, d.label).toBeTruthy();
      expect(d.md.length, `${d.label} không có nội dung`).toBeGreaterThan(20);
    }
  });

  it('bảng Markdown có số cột đều nhau', () => {
    for (const d of [...course.days, ...course.refs]) {
      const name = d.label || d.title;
      const lines = d.md.split('\n');
      for (let i = 0; i < lines.length; i++) {
        if (!lines[i].startsWith('|') || (i > 0 && lines[i - 1].startsWith('|'))) continue;
        const rows = [];
        for (let j = i; j < lines.length && lines[j].startsWith('|'); j++) rows.push(lines[j]);
        const cols = rows.map(r => r.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).length);
        expect(new Set(cols).size, `${name}: bảng bắt đầu bằng "${rows[0].slice(0, 40)}"`).toBe(1);
        expect(rows[1], `${name}: thiếu dòng --- dưới tiêu đề bảng`).toMatch(/^\|\s*:?-{3,}/);
      }
    }
  });

  it('ngày ôn tập/luyện không có bài tập riêng vẫn chia phần được', () => {
    for (const d of course.days) {
      const p = splitDay(d.md);
      expect(p.lec || p.ex || p.rf, d.label).toBeTruthy();
    }
  });
});

describe('bài tập và đáp án', () => {
  const answers = answersOf(course.refs.find(r => r.title.startsWith('Đáp án'))?.md || '');
  const ids = course.days.flatMap(d => exerciseIds(splitDay(d.md).ex).map(id => ({ id, d })));

  it('buổi nào cũng có phần Bài tập (**Bài tập**, **Áp dụng** hoặc **Bài kiểm tra**)', () => {
    const missing = course.days.filter(d => !splitDay(d.md).ex).map(d => d.label);
    expect(missing).toEqual([]);
  });

  it('mã bài tập không trùng nhau', () => {
    const seen = new Map();
    for (const { id, d } of ids) {
      expect(seen.get(id), `Bài ${id} ở ${d.label} trùng với ${seen.get(id)}`).toBeUndefined();
      seen.set(id, d.label);
    }
  });

  it('bài tập có đánh số nào cũng có đáp án trong 22-dap-an.md', () => {
    const missing = ids.filter(({ id }) => !answers[id]).map(({ id, d }) => `${id} (${d.label})`);
    expect(missing).toEqual([]);
  });

  it('dòng đáp án nào cũng trỏ tới một bài tập có thật', () => {
    const known = new Set(ids.map(x => x.id));
    expect(Object.keys(answers).filter(k => !known.has(k))).toEqual([]);
  });
});

describe('tài liệu tham khảo', () => {
  it('có mục Đáp án và Ngân hàng câu hỏi (app liên kết tới 2 mục này)', () => {
    const titles = course.refs.map(r => r.title);
    expect(titles.some(t => t.startsWith('Đáp án'))).toBe(true);
    expect(titles.some(t => t.startsWith('Ngân hàng'))).toBe(true);
  });
});

describe('thẻ ôn', () => {
  it('đa số buổi học tạo được thẻ từ cặp "chữ Hàn (nghĩa)"', () => {
    const withPairs = course.days.filter(d => pairsOf(d.md).length > 0).length;
    expect(withPairs / course.days.length).toBeGreaterThan(0.5);
  });

  it('PLAN đủ 30 phút', () => {
    expect(PLAN.reduce((a, p) => a + p[1], 0)).toBe(30);
  });
});
