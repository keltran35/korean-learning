import { describe, it, expect } from 'vitest';
import { md2html, inl } from '../src/lib/markdown.js';
import { parse, splitDay, pairsOf, itemsFor, stripBrackets, exerciseIds, answersOf } from '../src/lib/course.js';
import { spoken, syllable } from '../src/lib/hangul.js';
import { LEVELS, parseSlug, daySlug, migrateDone } from '../src/lib/levels.js';
import { planFor, normalizeProfile, buildPath } from '../src/lib/plan.js';
import { S, JAMO, strokeLength } from '../src/lib/strokes.js';

describe('markdown', () => {
  it('thoát HTML', () => {
    expect(inl('<b>x</b>')).toBe('&lt;b&gt;x&lt;/b&gt;');
  });
  it('chỉ tạo link cho http(s)', () => {
    expect(inl('[a](https://x.vn)')).toContain('href="https://x.vn"');
    expect(inl('[a](javascript:alert(1))')).not.toContain('href');
  });
  it('bỏ dấu \\ trước ngoặc vuông', () => {
    expect(inl('\\[한구거\\]')).toBe('[한구거]');
  });
  it('vẽ bảng', () => {
    const h = md2html('| A | B |\n| --- | --- |\n| 1 | 2 |');
    expect(h).toContain('<th>A</th>');
    expect(h).toContain('<td>2</td>');
  });
  it('vẽ danh sách, trích dẫn, tiêu đề', () => {
    expect(md2html('- a\n- b')).toBe('<ul><li>a</li><li>b</li></ul>');
    expect(md2html('> x')).toBe('<blockquote><p>x</p></blockquote>');
    expect(md2html('### T')).toBe('<h4>T</h4>');
  });
});

describe('course', () => {
  const md = [
    '## Tổng quan', 'Giới thiệu.',
    '## Tuần 1–2: Phát âm', 'Mở đầu.',
    '### Ngày 1 – Nguyên âm', 'Giảng.', '', '**Bài tập 1:** đọc', '', '- 아이', '', 'Tiếp giảng 우유 (sữa).',
    '### Ngày 2–3 – Ôn', 'Ôn 고기 (thịt).',
  ].join('\n');
  const c = parse(md);

  it('tách giai đoạn, buổi, tài liệu', () => {
    expect(c.phases).toHaveLength(1);
    expect(c.phases[0].name).toBe('Phát âm');
    expect(c.days.map(d => d.label)).toEqual(['Ngày 1', 'Ngày 2–3']);
    expect(c.days[1].end).toBe(3);
    expect(c.refs.map(r => r.title)).toEqual(['Tổng quan']);
  });
  it('chia phần bài tập kèm danh sách theo sau', () => {
    const p = splitDay(c.days[0].md);
    expect(p.ex).toContain('**Bài tập 1:**');
    expect(p.ex).toContain('- 아이');
    expect(p.lec).toContain('Tiếp giảng');
  });
  it('lấy cặp chữ Hàn – nghĩa', () => {
    expect(pairsOf(c.days[0].md)).toEqual([{ ko: '우유', vi: 'sữa' }]);
    expect(pairsOf('(으)세요')).toEqual([]);
  });
  it('lấy mã bài tập có đánh số', () => {
    const ex = '**Bài tập 3.2:** điền\n\n- a\n\n**Bài tập 1.14 (đọc to):** x\n\n**Bài kiểm tra 12.1:** dịch\n\n**Áp dụng:** nói';
    expect(exerciseIds(ex)).toEqual(['3.2', '1.14', '12.1']);
  });
  it('đọc bảng đáp án theo mã bài, bỏ dòng tiêu đề và câu TOPIK', () => {
    const md = '| Bài | Đáp án |\n| --- | --- |\n| 3.2 | 이에요 \\[x\\] |\n| T1 | ② | vì |';
    expect(answersOf(md)).toEqual({ '3.2': '이에요 \\[x\\]' });
  });
  it('bỏ phiên âm trong ngoặc vuông khi lấy từ luyện viết', () => {
    expect(stripBrackets('학교 \\[학꾜\\]')).not.toContain('꾜');
    expect(itemsFor({ md: '학교 \\[학꾜\\] ㅏ' })).toEqual({ jamo: ['ㅏ'], words: ['학교'] });
  });
});

describe('cấp độ', () => {
  it('gán mã buổi theo cấp và đọc nhãn kỹ năng ngay dưới tiêu đề', () => {
    const c = parse('## Tuần 1: A\n### Ngày 1 – X\nKỹ năng: Nghe, Nói\n\nBài.\n### Ngày 2 – Y\nBài.\n\nKỹ năng: Đọc', 'cap-2');
    expect(c.days.map(d => d.id)).toEqual(['cap-2:1', 'cap-2:2']);
    expect(c.days[0].skills).toEqual(['Nghe', 'Nói']);
    expect(c.days[0].md).toBe('Bài.');
    // "Kỹ năng:" nằm giữa bài thì là nội dung bình thường
    expect(c.days[1].skills).toEqual([]);
    expect(c.days[1].md).toContain('Kỹ năng: Đọc');
  });
  it('mặc định là Sơ cấp 1', () => {
    expect(parse('## Tuần 1: A\n### Ngày 3 – X\nB').days[0].id).toBe('cap-1:3');
  });
  it('đọc đoạn URL mới và cũ', () => {
    expect(parseSlug('cap-0-4')).toEqual({ level: 'cap-0', n: 4 });
    expect(parseSlug('15')).toEqual({ level: 'cap-1', n: 15 });
    expect(parseSlug('abc')).toBeNull();
    expect(daySlug({ level: 'cap-2', n: 7 })).toBe('cap-2-7');
  });
  it('chuyển tiến độ cũ (số buổi) sang mã buổi', () => {
    expect(migrateDone([1, 2, 'cap-0:3', 2])).toEqual(['cap-1:1', 'cap-1:2', 'cap-0:3']);
    expect(migrateDone(null)).toEqual([]);
  });
  it('mã cấp và thư mục không trùng', () => {
    expect(new Set(LEVELS.map(l => l.id)).size).toBe(LEVELS.length);
    expect(new Set(LEVELS.map(l => l.dir)).size).toBe(LEVELS.length);
  });
});

describe('lộ trình cá nhân', () => {
  const sum = p => p.reduce((a, x) => a + x[1], 0);
  it('co giãn 5 phần đúng tổng số phút, phần nào cũng ≥ 1 phút', () => {
    for (const m of [15, 30, 45, 10, 60]) {
      const p = planFor(m);
      expect(p).toHaveLength(5);
      expect(sum(p), `${m} phút`).toBe(m);
      for (const [, x] of p) expect(x).toBeGreaterThanOrEqual(1);
    }
    expect(planFor(30).map(x => x[1])).toEqual([5, 10, 7, 6, 2]);
    expect(planFor(15).map(x => x[1])).toEqual([3, 5, 3, 3, 1]);
  });
  it('chuẩn hoá hồ sơ lạ về mặc định hợp lệ', () => {
    expect(normalizeProfile()).toEqual({ level: 'cap-1', skills: [], minutes: 30 });
    expect(normalizeProfile({ level: 'cap-2', skills: ['Nói', 'Bay', 'Nghe'], minutes: 7 }))
      .toEqual({ level: 'cap-2', skills: ['Nghe', 'Nói'], minutes: 30 });
  });
  it('chèn bài đào sâu của kỹ năng đã chọn sau mỗi tuần', () => {
    const days = Array.from({ length: 14 }, (_, i) => ({ id: `d${i + 1}`, n: i + 1 }));
    const tracks = [
      { skill: 'Nghe', lessons: [{ id: 'nghe1' }, { id: 'nghe2' }, { id: 'nghe3' }] },
      { skill: 'Đọc', lessons: [{ id: 'doc1' }] },
    ];
    const ids = buildPath(days, tracks, ['Nghe']).map(x => x.id);
    expect(ids.slice(6, 9)).toEqual(['d7', 'nghe1', 'd8']);
    expect(ids.slice(-3)).toEqual(['d14', 'nghe2', 'nghe3']);
    expect(ids).not.toContain('doc1');
    // Không chọn kỹ năng hoặc chưa có bài đào sâu → giữ nguyên các buổi chính
    expect(buildPath(days, tracks, []).map(x => x.id)).toEqual(days.map(d => d.id));
    expect(buildPath(days, undefined, ['Nói'])).toEqual(days);
  });
  it('buổi kéo dài nhiều ngày vẫn tính đúng ranh giới tuần', () => {
    const days = [{ id: 'a', n: 6 }, { id: 'b', n: 7, end: 9 }, { id: 'c', n: 10 }];
    const ids = buildPath(days, [{ skill: 'Đọc', lessons: [{ id: 'x' }, { id: 'y' }] }], ['Đọc']).map(x => x.id);
    expect(ids).toEqual(['a', 'b', 'x', 'c', 'y']);
  });
});

describe('hangul', () => {
  it('ghép âm tiết', () => {
    expect(syllable('ㄱ', 'ㅏ')).toBe('가');
  });
  it('đọc chữ cái đứng riêng thành âm tiết', () => {
    expect(spoken('ㅓ')).toBe('어');
    expect(spoken('ㄴ')).toBe('나');
    expect(spoken('고기')).toBe('고기');
  });
});

describe('thứ tự nét', () => {
  it('chữ nào trong bảng chữ cái cũng có dữ liệu nét', () => {
    for (const c of JAMO) expect(S[c], c).toBeTruthy();
  });
  it('toạ độ nằm trong ô 100×100 và nét có độ dài', () => {
    for (const [c, strokes] of Object.entries(S)) {
      for (const st of strokes) {
        expect(st.length, c).toBeGreaterThanOrEqual(2);
        expect(strokeLength(st), c).toBeGreaterThan(5);
        for (const [x, y] of st) {
          expect(x, c).toBeGreaterThanOrEqual(0); expect(x, c).toBeLessThanOrEqual(100);
          expect(y, c).toBeGreaterThanOrEqual(0); expect(y, c).toBeLessThanOrEqual(100);
        }
      }
    }
  });
});
