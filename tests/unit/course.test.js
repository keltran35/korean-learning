import { describe, it, expect } from 'vitest';
import { answerMd, answersBlockMd, answerPageMd } from '../../src/lib/course/answers.js';
import { weekOf, parse, splitDay, pairsOf, itemsFor, stripBrackets, exerciseIds, answersOf } from '../../src/lib/course/course.js';
import { LEVELS, parseSlug, daySlug, migrateDone } from '../../src/lib/course/levels.js';
import { conjSegs, splitExercises, checkConj } from '../../src/lib/course/conj.js';
import { splitMcq, mcqKeys, qNum, mcqWords } from '../../src/lib/course/mcq.js';
import { planFor, normalizeProfile, buildPath } from '../../src/lib/course/plan.js';
import { parseQuiz, groupScore, placementResult, nearestAvailable } from '../../src/lib/course/quiz.js';
import { fold, plainText, terms, snippet, searchItems, searchWords, grammarList } from '../../src/lib/course/search.js';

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
    // mẫu câu có chỗ trống không thành thẻ, nhưng "A/B (nghĩa)" vẫn là thẻ
    expect(pairsOf('\\_\\_에서 왔습니다. (Tôi đến từ \\_\\_.)')).toEqual([]);
    expect(pairsOf('\\_\\_ 본 적이 있어요? (Bạn đã từng \\_\\_ chưa?)')).toEqual([]);
    expect(pairsOf('아/어 줘서 고마워요. (Cảm ơn vì đã giúp.)')).toEqual([]);
    expect(pairsOf('형/오빠 (anh)')).toEqual([{ ko: '오빠', vi: 'anh' }]);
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
    expect(parseSlug('cap-0-4')).toEqual({ level: 'cap-0', track: null, n: 4 });
    expect(parseSlug('15')).toEqual({ level: 'cap-1', track: null, n: 15 });
    expect(parseSlug('abc')).toBeNull();
    expect(daySlug({ level: 'cap-2', n: 7 })).toBe('cap-2-7');
    // Bài đào sâu kỹ năng
    expect(parseSlug('cap-1-phat-am-3')).toEqual({ level: 'cap-1', track: 'phat-am', n: 3 });
    expect(parseSlug('cap-1-bay-3')).toBeNull();
    expect(daySlug({ level: 'cap-1', track: 'nghe', n: 2 })).toBe('cap-1-nghe-2');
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

describe('bài test xếp lớp', () => {
  const md = `## Bài test

Giới thiệu, không phải câu hỏi:
1. bỏ qua

### Đọc chữ (cap-0)

**Câu 1:** Chữ 나 đọc là gì?
1. ma
2. na
Đáp án: 2

**Câu 2:** Nghe và chọn.
🔊 바다
1. 바다
2. 파도
Đáp án: 1

### Sơ cấp 1 (cap-1)

**Câu 3:** 저\\_\\_ 학생이에요.
1. 는
2. 을
3. \\[x\\]
Đáp án: 1
`;
  const groups = parseQuiz(md);
  it('đọc nhóm, câu, câu nghe, đáp án (đếm từ 0), bỏ dấu thoát Markdown', () => {
    expect(groups.map(g => [g.level, g.title, g.questions.length])).toEqual([['cap-0', 'Đọc chữ', 2], ['cap-1', 'Sơ cấp 1', 1]]);
    expect(groups[0].questions[1]).toEqual({ n: 2, q: 'Nghe và chọn.', audio: '바다', options: ['바다', '파도'], answer: 0 });
    expect(groups[1].questions[0].q).toBe('저__ 학생이에요.');
    expect(groups[1].questions[0].options[2]).toBe('[x]');
  });
  it('điểm nhóm: đạt từ 60%, "Chưa biết" (-1) tính là sai', () => {
    expect(groupScore(groups[0], { 1: 1, 2: 0 })).toEqual({ level: 'cap-0', right: 2, total: 2, pass: true });
    expect(groupScore(groups[0], { 1: 1, 2: -1 }).pass).toBe(false);
  });
  it('dừng ở nhóm đầu tiên chưa đạt', () => {
    expect(placementResult(groups, { 1: -1, 2: -1 }).level).toBe('cap-0');
    const r = placementResult(groups, { 1: 1, 2: 0, 3: 1 });
    expect(r.level).toBe('cap-1');
    expect(r.scores.map(s => s.pass)).toEqual([true, false]);
  });
  it('đạt hết thì lên cấp kế tiếp', () => {
    expect(placementResult(groups, { 1: 1, 2: 0, 3: 0 }).level).toBe('cap-2');
  });
  it('cấp đề xuất chưa có nội dung thì lùi về cấp gần nhất đã có', () => {
    expect(nearestAvailable('cap-3', ['cap-0', 'cap-1'])).toBe('cap-1');
    expect(nearestAvailable('cap-1', ['cap-0', 'cap-1'])).toBe('cap-1');
    expect(nearestAvailable('cap-0', ['cap-1'])).toBe('cap-1');
  });
});

describe('bài đào sâu kỹ năng', () => {
  const md = `## Tuần 1: Giai đoạn

### Ngày 1 – Một

Nội dung.

### Ngày 7 – Bảy

Nội dung.

### Ngày 8 – Tám

Nội dung.

## Kỹ năng: Nghe

Giới thiệu kỹ năng.

### Bài 1 – Nghe số
Sau ngày: 7

🔊 하나, 둘, 셋

**Bài tập Nghe 1:** Nghe và ghi số.

### Bài 2 – Không có mốc

Bài không ghi "Sau ngày".

## Đáp án

| Bài | Đáp án |
| --- | --- |
| Nghe 1 | 1, 2, 3 |
`;
  const c = parse(md, 'cap-1');
  const [l1, l2] = c.tracks[0].lessons;
  it('đọc nhóm kỹ năng, bài, mốc "Sau ngày", không lẫn vào buổi chính hay tài liệu', () => {
    expect(c.days.map(d => d.n)).toEqual([1, 7, 8]);
    expect(c.refs.map(r => r.title)).toEqual(['Đáp án']);
    expect(c.tracks.map(t => [t.skill, t.key, t.intro])).toEqual([['Nghe', 'nghe', 'Giới thiệu kỹ năng.']]);
    expect(l1).toMatchObject({ n: 1, id: 'cap-1:nghe-1', track: 'nghe', skill: 'Nghe', label: 'Nghe · Bài 1', after: 7, week: 1 });
    expect(l1.md).not.toContain('Sau ngày');
    expect(l2.after).toBeNull();
    expect(weekOf(l1)).toBe(1);
  });
  it('mã bài tập dạng "Nghe 1" và đáp án tương ứng', () => {
    expect(exerciseIds(splitDay(l1.md).ex)).toEqual(['Nghe 1']);
    expect(answersOf(c.refs[0].md)).toEqual({ 'Nghe 1': '1, 2, 3' });
  });
  it('bài có mốc "Sau ngày" xếp ngay sau buổi đó, bài không có mốc xếp theo tuần', () => {
    const ids = buildPath(c.days, c.tracks, ['Nghe']).map(x => x.id);
    expect(ids).toEqual(['cap-1:1', 'cap-1:7', 'cap-1:nghe-1', 'cap-1:nghe-2', 'cap-1:8']);
  });
  it('mốc nằm trong buổi kéo dài nhiều ngày hoặc vượt buổi cuối', () => {
    const days = [{ id: 'a', n: 1 }, { id: 'b', n: 78, end: 82 }, { id: 'c', n: 83 }];
    const tracks = [{ skill: 'Đọc', lessons: [{ id: 'x', after: 80 }, { id: 'y', after: 99 }] }];
    expect(buildPath(days, tracks, ['Đọc']).map(x => x.id)).toEqual(['a', 'b', 'x', 'c', 'y']);
  });
});

describe('tra cứu và sổ tay ngữ pháp', () => {
  const lessons = [
    { id: 'cap-1:1', level: 'cap-1', n: 1, title: 'Chào hỏi', md: '**안녕하세요** là câu chào. Đi **병원** (bệnh viện).' },
    { id: 'cap-2:5', level: 'cap-2', n: 5, title: 'Nêu bối cảnh: 는데', md: 'Gốc + 는데 nối hai vế. 비가 오는데 우산이 없어요.' },
    { id: 'cap-2:6', level: 'cap-2', n: 6, title: 'Kính ngữ (으)시', md: 'Kính ngữ dùng với người lớn. 는데 không dùng ở đây.' },
  ];

  it('bỏ dấu tiếng Việt, giữ chữ Hàn và độ dài', () => {
    expect(fold('Bệnh Viện đường')).toBe('benh vien duong');
    expect(fold('병원 Bệnh')).toBe('병원 benh');
    const s = 'Đi bệnh viện 병원 nhé 🔊';
    expect(fold(s).length).toBe(s.length);
    expect(plainText('**a** | b\n# c')).toBe('a b c');
    expect(terms('  a  bệnh 는 ')).toEqual(['benh', '는']);
  });

  it('tìm bài: đủ mọi từ khoá, khớp ở tên xếp trước, có đoạn trích', () => {
    expect(searchItems(lessons, 'benh vien').map(r => r.item.id)).toEqual(['cap-1:1']);
    expect(searchItems(lessons, '는데').map(r => r.item.id)).toEqual(['cap-2:5', 'cap-2:6']);
    const [r] = searchItems(lessons, 'bệnh viện');
    expect(r.snip.hit).toBe('bệnh viện');
    expect(searchItems(lessons, 'kinh ngu')[0].inTitle).toBe(true);
    expect(searchItems(lessons, 'x')).toEqual([]);
    expect(snippet('abc', 'zz').hit).toBe('');
  });

  it('tìm từ vựng theo chữ Hàn hoặc nghĩa, bỏ trùng', () => {
    const cards = [{ ko: '병원', vi: 'bệnh viện' }, { ko: '병원', vi: 'nhà thương' }, { ko: '치과', vi: 'nha khoa' }, { ko: '병원에 가요.', vi: 'Đi bệnh viện.' }];
    expect(searchWords(cards, 'benh vien').map(c => c.ko)).toEqual(['병원', '병원에 가요.']);
    expect(searchWords(cards, '치')).toEqual([{ ko: '치과', vi: 'nha khoa' }]);
  });

  it('sổ tay: buổi ngữ pháp trừ buổi ôn, rồi bài đào sâu Ngữ pháp', () => {
    const course = {
      days: [
        { title: '는데', skills: ['Ngữ pháp'] }, { title: 'Ôn tuần 1', skills: ['Ngữ pháp'] },
        { title: 'Nghe tin tức', skills: ['Nghe'] }, { title: 'Tổng ôn 2', skills: ['Ngữ pháp'] },
      ],
      tracks: [{ key: 'nghe', lessons: [{ title: 'Nghe 1' }] }, { key: 'ngu-phap', lessons: [{ title: 'So sánh 는데 và 지만' }] }],
    };
    expect(grammarList(course).map(d => d.title)).toEqual(['는데', 'So sánh 는데 và 지만']);
  });
});

describe('bài tập trắc nghiệm tự chấm', () => {
  it('số câu đọc từ dòng đề', () => {
    expect(qNum('- Câu 4: 그렇게 …')).toBe(4);
    expect(qNum('- (5) 이번 사고가 …')).toBe(5);
    expect(qNum('3. Nghe rồi chọn')).toBe(3);
    expect(qNum('🔊 Câu 2: 여자: …')).toBe(2);
    expect(qNum('Chọn câu đúng:')).toBeNull();
    expect(qNum(undefined)).toBeNull();
  });

  it('tách 4 dòng ①–④ (có hoặc không có "- ") và giữ đoạn văn xung quanh đúng thứ tự', () => {
    const md = '**Bài tập 1.1:** Chọn.\n\n- Câu 1: 가?\n① 가\n② 나\n③ 다\n④ 라\n\n🔊 Câu 2: 나?\n\n- ① 하나\n- ② 둘\n- ③ 셋\n- ④ 넷\n\nHết.';
    const { parts, qs } = splitMcq(md);
    expect(qs).toEqual([{ n: 1, options: ['가', '나', '다', '라'] }, { n: 2, options: ['하나', '둘', '셋', '넷'] }]);
    expect(parts.map(p => (typeof p === 'string' ? 'md' : 'q'))).toEqual(['md', 'q', 'md', 'q', 'md']);
    expect(parts[0]).toContain('- Câu 1: 가?');
    expect(parts.at(-1).trim()).toBe('Hết.');
  });

  it('tách lựa chọn viết trên một dòng, phần đề giữ lại', () => {
    const { parts, qs } = splitMcq('- (5) 운전자의 부주의 (   ). ① 덕분이다 ② 때문이다 ③ 바람이다 ④ 탓이다');
    expect(qs).toEqual([{ n: 5, options: ['덕분이다', '때문이다', '바람이다', '탓이다'] }]);
    expect(parts[0]).toBe('- (5) 운전자의 부주의 (   ).');
  });

  it('không coi là câu hỏi khi thiếu lựa chọn hoặc sai thứ tự', () => {
    expect(splitMcq('① 가\n② 나\n③ 다').qs).toEqual([]);
    expect(splitMcq('① 가\n③ 나\n② 다\n④ 라').qs).toEqual([]);
    expect(splitMcq('Câu nào cũng có 4 lựa chọn ①②③④.').qs).toEqual([]);
  });

  it('đáp án theo số câu, không bị lựa chọn nhắc trong phần giải thích làm lệch', () => {
    const qs = [{ n: 1 }, { n: 2 }];
    expect(mcqKeys('Câu 1: ① Câu 2: ④ – ① sai vì …; ② sai vì …', qs)).toEqual([0, 3]);
    expect(mcqKeys('1 ③ 2 ① — câu 2 không chọn ④ vì …', qs)).toEqual([2, 0]);
    expect(mcqKeys('Câu 1. (1) 에 비해 (2) 바탕으로. Câu 2. ③ – …', [{ n: 2 }])).toEqual([2]);
  });

  it('không có số câu thì lấy ký hiệu theo thứ tự khi đếm vừa khớp, bỏ phần trong ngoặc nếu cần', () => {
    expect(mcqKeys('②, ④', [{ n: null }, { n: null }])).toEqual([1, 3]);
    expect(mcqKeys('② (không phải ①)', [{ n: null }])).toEqual([1]);
  });

  it('không chắc thì trả về null để app hiện bài như cũ', () => {
    expect(mcqKeys('', [{ n: 1 }])).toBeNull();
    expect(mcqKeys('Bài mẫu: …', [{ n: null }])).toBeNull();
    expect(mcqKeys('① ② ③', [{ n: null }, { n: null }])).toBeNull();
    expect(mcqKeys('②', [])).toBeNull();
  });
});

describe('câu trắc nghiệm sai đưa từ vào Flashcard', () => {
  const cards = [
    { ko: '병원', vi: 'bệnh viện' }, { ko: '약국', vi: 'hiệu thuốc' }, { ko: '물', vi: 'nước' },
    { ko: '병원에 가요.', vi: 'Đi bệnh viện.' }, { ko: '내용과 같은 것을 고르십시오.', vi: 'Hãy chọn câu đúng với nội dung.' },
  ];
  it('lấy từ có trong đề và lựa chọn, từ dài trước, bỏ từ nằm trong từ đã lấy', () => {
    expect(mcqWords('어디예요? 머리가 아파요.\n병원에 가요.\n약국', cards).map(c => c.ko)).toEqual(['병원에 가요.', '약국']);
  });
  it('từ một âm tiết phải đứng riêng; bỏ lời dẫn đề dài; tối đa 3 từ', () => {
    expect(mcqWords('물건을 사요', cards)).toEqual([]);
    expect(mcqWords('물 주세요', cards).map(c => c.ko)).toEqual(['물']);
    expect(mcqWords('내용과 같은 것을 고르십시오.', cards)).toEqual([]);
    const many = ['가방', '사과', '우유', '커피'].map(ko => ({ ko, vi: 'x' }));
    expect(mcqWords('가방 사과 우유 커피', many)).toHaveLength(3);
    expect(mcqWords('', cards)).toEqual([]);
  });
});

describe('trình bày đáp án', () => {
  it('tách (1) (2)… thành từng dòng, giữ phần mở đầu', () => {
    expect(answerMd('Gợi ý: (1) 는 (2) 은 (3) 는')).toBe('Gợi ý:\n- (1) 는\n- (2) 은\n- (3) 는');
  });
  it('tách "Câu N" rồi ý con thụt vào bên dưới', () => {
    expect(answerMd('Câu 1. (1) 가 (2) 나. Câu 2. ④ – vì …')).toBe('- Câu 1.\n  - (1) 가\n  - (2) 나.\n- Câu 2. ④ – vì …');
  });
  it('chọn kiểu mốc xuất hiện trước: "1. 2." ngoài, "Câu N" bên trong', () => {
    expect(answerMd('1. a) 가 b) 나 2. Câu 1 ② Câu 2 ①')).toBe('- 1.\n  - a) 가\n  - b) 나\n- 2.\n  - Câu 1 ②\n  - Câu 2 ①');
  });
  it('chỉ tách khi số tăng liên tiếp từ 1, không cắt số lẻ trong câu', () => {
    expect(answerMd('Năm 2015. Có 2 người (3) đến.')).toBe('Năm 2015. Có 2 người (3) đến.');
    expect(answerMd('Chỉ có (1) một ý.')).toBe('Chỉ có (1) một ý.');
    expect(answerMd('Câu 21: ② Câu 22: ④')).toBe('- Câu 21: ②\n- Câu 22: ④');
  });
  it('nhiều ô ghép bằng " · " thì mỗi ô một khối', () => {
    expect(answerMd('Câu A: ㉠ 가 ㉡ 나 · Câu B: ②')).toBe('Câu A:\n- ㉠ 가\n- ㉡ 나\nCâu B: ②');
  });
  it('trang Đáp án: bảng "| Bài | Đáp án |" thành từng khối, bảng khác giữ nguyên', () => {
    const md = '## Đáp án\n\n| Bài | Đáp án |\n| --- | --- |\n| 1.1 | (1) 가 (2) 나 |\n| 1.2 | ② |\n\n| Câu | Đáp án | Vì sao |\n| --- | --- | --- |\n| T1 | ② | x |';
    expect(answerPageMd(md)).toBe('## Đáp án\n\n**Bài 1.1**\n- (1) 가\n- (2) 나\n\n**Bài 1.2**\n②\n\n| Câu | Đáp án | Vì sao |\n| --- | --- | --- |\n| T1 | ② | x |');
    expect(answersBlockMd([['Nghe 1', '③']])).toBe('**Bài Nghe 1**\n③');
  });
});

describe('trình bày đáp án: giải thích từng lựa chọn', () => {
  it('"; ② …; ③ …" trong một câu thành các dòng con', () => {
    expect(answerMd('Câu 1. ① – vì A; ② sai B; ③ sai C. Câu 2. ④'))
      .toBe('- Câu 1. ① – vì A\n  - ② sai B\n  - ③ sai C.\n- Câu 2. ④');
  });
});

describe('bài chia động từ tự chấm', () => {
  const items = segs => segs.filter(s => typeof s !== 'string');

  it('danh sách động từ: ghép theo thứ tự, giữ câu đi kèm, bỏ ghi chú trong ngoặc', () => {
    const segs = conjSegs('**Bài tập 5.2:** Chia sang 아요/어요: 보다, 듣다\\*, 가다. (\\*bất quy tắc)', '봐요, 들어요 (bất quy tắc ㄷ, đổi thành ㄹ), 가요');
    expect(items(segs).map(i => [i.label, i.key])).toEqual([['보다', '봐요'], ['듣다', '들어요'], ['가다', '가요']]);
    expect(segs.at(-1)).toContain('bất quy tắc');
    const [bo, , ga] = items(segs);
    expect(checkConj(bo, ' 봐요. ')).toBe(true);
    expect(checkConj(bo, '보아요')).toBe(true);
    expect(checkConj(bo, '보요')).toBe(false);
    expect(checkConj(ga, '가아요')).toBe(false);
    expect(checkConj(ga, '')).toBe(false);
  });

  it('hai dạng một lúc, và dạng nhiều từ không nhận mỗi phần đuôi', () => {
    const two = items(conjSegs('**Bài tập 2.1:** Chia sang 아요/어요 và 았/었어요: 걷다, 받다.', '걸어요, 걸었어요. 받아요, 받았어요 (có quy tắc).'));
    expect(two.map(i => i.key)).toEqual(['걸어요', '걸었어요', '받아요', '받았어요']);
    const [will] = items(conjSegs('**Bài tập 9.1:** Chia sang (으)ㄹ 거예요: 보다.', '볼 거예요'));
    expect(checkConj(will, '볼거예요')).toBe(true);
    expect(checkConj(will, '거예요')).toBe(false);
  });

  it('từng dòng (1), (2): nhận cả câu hoặc phần đã chia, dòng không có động từ giữ nguyên', () => {
    const segs = conjSegs('**Bài tập 9.4:** Đổi sang (으)ㅂ시다:\n- (1) 택시를 타다\n- (2) Rủ cô giáo đi ăn.', '(1) 택시를 탑시다. (2) 선생님, 식사하실까요?');
    expect(items(segs)).toHaveLength(1);
    expect(segs.at(-1)).toContain('Rủ cô giáo');
    expect(checkConj(items(segs)[0], '택시를 탑시다')).toBe(true);
    expect(checkConj(items(segs)[0], '탑시다')).toBe(true);
  });

  it('không phải bài chia, thiếu đáp án hoặc lệch số ý thì null', () => {
    expect(conjSegs('**Bài tập 1.1:** Dịch: 가다.', '가요')).toBeNull();
    expect(conjSegs('**Bài tập 1.1:** Chia sang 아요/어요: 가다, 오다.', '가요')).toBeNull();
    expect(conjSegs('**Bài tập 1.1:** Chia sang 아요/어요: 가다.', undefined)).toBeNull();
    expect(conjSegs('**Bài tập 1.1:** Chọn mẫu đúng, chia cho hợp:\n- (1) (간다고요 / 간대요)', '(1) 간다고요')).toBeNull();
  });

  it('tách từng bài, ghép lại thì nguyên vẹn', () => {
    const md = 'Lời dẫn.\n\n**Bài tập 1.1:** Chia.\n\n**Bài tập 1.2:** Dịch.';
    expect(splitExercises(md)).toHaveLength(3);
    expect(splitExercises(md).join('\n')).toBe(md);
    expect(splitExercises('')).toEqual(['']);
  });
});
