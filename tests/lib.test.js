import { describe, it, expect } from 'vitest';
import { md2html, inl } from '../src/lib/markdown.js';
import { weekOf, parse, splitDay, pairsOf, itemsFor, stripBrackets, exerciseIds, answersOf } from '../src/lib/course.js';
import { spoken, syllable } from '../src/lib/hangul.js';
import { LEVELS, parseSlug, daySlug, migrateDone } from '../src/lib/levels.js';
import { planFor, normalizeProfile, buildPath } from '../src/lib/plan.js';
import { S, JAMO, strokeLength } from '../src/lib/strokes.js';
import { addDays, daysBetween, newCard, grade, nextLabel, addCards, queue, deckStats, newPerDay, dueToday } from '../src/lib/srs.js';
import { add, streak, lastDays, prune, missedDays, applyFreezes } from '../src/lib/stats.js';
import { parseQuiz, groupScore, placementResult, nearestAvailable } from '../src/lib/quiz.js';
import { splitMcq, mcqKeys, qNum, mcqWords } from '../src/lib/mcq.js';
import { answerMd, answersBlockMd, answerPageMd } from '../src/lib/answers.js';
import { REPO, TREATS, donateReady, safeLink, fromPrefill, formReady, formBody, MAX_MESSAGE, fmtVnd, deviceInfo, issueUrl } from '../src/lib/support.js';
import { makeBackup, checkBackup, toCode, fromCode, daysSinceBackup, fileName, KEYS } from '../src/lib/backup.js';
import {
  GAMES, cleanPool, choiceQuestions, matchTiles, sentenceQuestions, sameOrder, sino, fmtWon, priceQuestions, confusable,
  comboPoints, matchScore, dailyGame, recordPlay, emptyGameStore, cleanGameStore, lockReason, playableGames,
  rankOf, buyFreeze, FREEZE_PRICE, FREEZE_MAX, verbQuestions, dictationItems,
  native, clockKo, clockQuestions, numberScope, particleGame, migrateBest,
} from '../src/lib/games.js';
import { TOPICS, topicLock, openTopics, quickQuestions } from '../src/lib/quick.js';
import * as W from '../src/lib/world.js';
import * as Town from '../src/lib/town.js';
import { addPoints } from '../src/lib/games.js';
import { particle, particleRoles, ROLES, TEMPLATES } from '../src/lib/particles.js';
import { night, shopOf, orderKo, orderVi, totalOf, MENU } from '../src/lib/restaurant.js';
import { syllables, dictatable, compare, dictationPoints } from '../src/lib/dictation.js';
import { fold, plainText, terms, snippet, searchItems, searchWords, grammarList } from '../src/lib/search.js';
import { VERBS, FORMS, typeOf, conjugate, mistakes, variants, verbScope, split, join } from '../src/lib/conjugate.js';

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
  it('~~gạch bỏ~~ cho cách viết sai', () => {
    expect(inl('không nói ~~못 바빠요~~')).toBe('không nói <s>못 바빠요</s>');
    expect(inl('~~<i>~~')).toBe('<s>&lt;i&gt;</s>');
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
  it('danh sách có một cấp con (dòng thụt vào "  - ")', () => {
    expect(md2html('**Bài 1:**\n- (1) Đổi:\n  - 가\n  - 나\n- (2) Viết')).toBe(
      '<p><strong>Bài 1:</strong></p><ul><li>(1) Đổi:<ul><li>가</li><li>나</li></ul></li><li>(2) Viết</li></ul>');
    expect(md2html('1. a\n   - x\n2. b')).toBe('<ol><li>a<ul><li>x</li></ul></li><li>b</li></ol>');
    expect(md2html('  - lẻ\n  - loi')).toBe('<ul><li>lẻ<ul><li>loi</li></ul></li></ul>');
    expect(md2html('1. a\n- b')).toBe('<ol><li>a</li></ol><ul><li>b</li></ul>');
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

describe('thẻ ôn (SRS)', () => {
  const T = '2026-03-01';
  it('cộng/trừ ngày qua tháng, năm', () => {
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(daysBetween('2026-03-01', '2026-03-31')).toBe(30);
  });
  it('khoảng ôn tăng dần khi nhớ', () => {
    let c = newCard('xin chào');
    c = grade(c, 'good', T); expect([c.ivl, c.due]).toEqual([1, '2026-03-02']);
    c = grade(c, 'good', c.due); expect(c.ivl).toBe(3);
    c = grade(c, 'good', c.due); expect(c.ivl).toBe(8); // round(3 × 2.5)
    c = grade(c, 'easy', c.due); expect(c.ivl).toBeGreaterThan(20);
    expect(c.ease).toBeCloseTo(2.65);
  });
  it('quên thì học lại từ đầu, hạn hôm nay, hệ số dễ giảm nhưng không dưới 1.3', () => {
    let c = { ...newCard('a'), ivl: 30, reps: 5, ease: 1.4, due: T };
    c = grade(c, 'again', T);
    expect(c).toMatchObject({ ivl: 0, reps: 0, lapses: 1, due: T, ease: 1.3 });
    expect(grade(c, 'good', T).ivl).toBe(1);
  });
  it('Khó < Nhớ < Dễ ở mọi giai đoạn', () => {
    for (const c of [newCard('a'), { ...newCard('a'), reps: 1, ivl: 1, due: T }, { ...newCard('a'), reps: 4, ivl: 20, ease: 1.3, due: T }]) {
      const [h, g, e] = ['hard', 'good', 'easy'].map(x => grade(c, x, T).ivl);
      expect(h).toBeLessThanOrEqual(g);
      expect(g).toBeLessThan(e);
    }
  });
  it('không sửa thẻ gốc', () => {
    const c = newCard('a');
    grade(c, 'easy', T);
    expect(c.reps).toBe(0);
  });
  it('nhãn lần gặp lại', () => {
    const c = newCard('a');
    expect(nextLabel(c, 'again', T)).toBe('hôm nay');
    expect(nextLabel(c, 'easy', T)).toBe('4 ngày');
    expect(nextLabel({ ...c, reps: 3, ivl: 100 }, 'good', T)).toBe('8 tháng');
  });
  it('thêm thẻ không trùng, bỏ cặp thiếu nghĩa', () => {
    const { store, added } = addCards({}, [{ ko: '물', vi: 'nước' }, { ko: '물', vi: 'nước' }, { ko: '밥' }], 'cap-1:1');
    expect(added).toBe(1);
    expect(store['물']).toMatchObject({ vi: 'nước', src: 'cap-1:1' });
    expect(addCards(store, [{ ko: '물', vi: 'khác' }]).added).toBe(0);
  });
  it('lượt ôn: thẻ quá hạn lâu nhất trước, rồi thẻ mới trong giới hạn', () => {
    const store = {
      가: { ...newCard('a'), reps: 1, ivl: 1, due: '2026-02-28' },
      나: { ...newCard('b'), reps: 1, ivl: 1, due: '2026-02-20' },
      다: { ...newCard('c'), reps: 1, ivl: 1, due: '2026-03-05' },
      라: newCard('d'), 마: newCard('e'),
    };
    expect(queue(store, T, 1)).toEqual(['나', '가', '라']);
    expect(queue(store, T, -2)).toEqual(['나', '가']);
    expect(deckStats(store, T)).toEqual({ total: 5, fresh: 2, learning: 3, due: 2 });
  });
  it('số thẻ mới mỗi ngày theo thời lượng', () => {
    expect([15, 30, 45].map(newPerDay)).toEqual([5, 10, 15]);
  });
});

describe('nhật ký và chuỗi ngày học', () => {
  const log = [['2026-03-01', { m: 10 }], ['2026-03-02', { c: 5 }], ['2026-03-03', { d: 1 }]]
    .reduce((l, [k, v]) => add(l, k, v), {});
  it('cộng dồn theo ngày', () => {
    const l = add(add({}, '2026-03-01', { m: 1 }), '2026-03-01', { m: 2, c: 1 });
    expect(l['2026-03-01']).toEqual({ m: 3, c: 1, n: 0, d: 0, f: 0 });
  });
  it('chuỗi tính cả hôm nay', () => {
    expect(streak(log, '2026-03-03')).toEqual({ count: 3, today: true });
  });
  it('hôm nay chưa học thì chuỗi vẫn giữ, kèm nhắc', () => {
    expect(streak(log, '2026-03-04')).toEqual({ count: 3, today: false });
  });
  it('bỏ một ngày thì mất chuỗi', () => {
    expect(streak(log, '2026-03-05').count).toBe(0);
  });
  it('đóng băng: đủ thì giữ chuỗi (ngày nghỉ không được đếm), thiếu thì không dùng', () => {
    expect(missedDays(log, '2026-03-03')).toEqual([]);
    expect(missedDays(log, '2026-03-04')).toEqual([]);
    expect(missedDays(log, '2026-03-06')).toEqual(['2026-03-04', '2026-03-05']);
    expect(missedDays({}, '2026-03-06')).toEqual([]);
    const short = applyFreezes(log, '2026-03-06', 1);
    expect(short).toEqual({ log, left: 1, used: [] });
    const r = applyFreezes(log, '2026-03-06', 2);
    expect(r.used).toEqual(['2026-03-04', '2026-03-05']);
    expect(r.left).toBe(0);
    expect(streak(r.log, '2026-03-06')).toEqual({ count: 3, today: false });
    const next = add(r.log, '2026-03-06', { m: 5 });
    expect(streak(next, '2026-03-06')).toEqual({ count: 4, today: true });
    expect(applyFreezes(r.log, '2026-03-06', 2).used).toEqual([]);
  });
  it('7 ngày gần nhất, cũ → mới', () => {
    const w = lastDays(log, '2026-03-03');
    expect(w).toHaveLength(7);
    expect(w[0].key).toBe('2026-02-25');
    expect(w[6]).toMatchObject({ key: '2026-03-03', d: 1 });
    expect(w[4].m).toBe(10);
  });
  it('xoá nhật ký quá cũ', () => {
    expect(Object.keys(prune(log, '2026-03-03', 1))).toEqual(['2026-03-02', '2026-03-03']);
  });
});

describe('sao lưu', () => {
  const ls = {
    kh_profile: { level: 'cap-1', skills: ['Nghe'], minutes: 30 },
    kh_done: ['cap-1:1', 'cap-1:2'], kh_ok: ['가'], kh_slow: true,
    kh_srs: { 물: { vi: 'nước', src: 'cap-1:1', due: '2026-03-02', ivl: 1, ease: 2.5, reps: 1, lapses: 0 } },
    kh_log: { '2026-03-01': { m: 30, c: 1, n: 1, d: 1 } },
    kh_game: { best: { 'on-nhanh': 120 }, plays: 2, daily: '2026-03-01', xp: 240, coins: 40, freezes: 1 },
    kh_world: {
      day: 3, date: '2026-03-01', ended: '2026-03-01', seen: { 'di-dao-minji': '2026-02-28' }, ontime: 2, rel: { minji: 2 }, m: { 'ca-phe': 1 }, plays: 7, name: '마이', vi: 'Mai', look: 'nu', cash: { 10000: 2, 500: 1 },
      today: { date: '2026-03-01', t: 480, loc: 'tien-loi', x: 200, y: 300, list: ['우유', '빵'], bag: ['우유'], cho: { 사과: 2 }, da: { 귤: 3 }, hen: 780, ve: { p: '우주 식당', t: 800, h: 2, r: '다', s: 4 }, did: { chao: true }, cup: 1, end: false, pts: 30 },
    },
    kh_theme: 'dark',
  };
  const b = makeBackup(k => ls[k], new Date('2026-03-01T10:00:00Z'));
  it('chỉ lấy các khoá tiến độ', () => {
    expect(Object.keys(b.data).sort()).toEqual([...KEYS].sort());
    expect(b).toMatchObject({ app: 'han-ngu-30-phut', v: 1, at: '2026-03-01T10:00:00.000Z' });
  });
  it('xuất rồi nhập lại ra đúng dữ liệu, kèm tóm tắt', () => {
    const r = checkBackup(JSON.parse(JSON.stringify(b)));
    expect(r.data).toEqual(b.data);
    expect(r.summary).toEqual({ level: 'Sơ cấp 1', done: 2, cards: 1, days: 1 });
  });
  it('mã tiến độ: nén rồi giải nén ra đúng bản sao lưu, chịu được xuống dòng khi dán', async () => {
    const code = await toCode(b);
    expect(code).toMatch(/^KH1\.[A-Za-z0-9_-]+$/);
    const pasted = code.replace(/(.{20})/g, '$1\n ');
    expect(await fromCode(pasted)).toEqual(b);
  });
  it('mã sai thì báo lỗi dễ hiểu', async () => {
    await expect(fromCode('xin chào')).rejects.toThrow('không đúng dạng');
    const code = await toCode(b);
    await expect(fromCode(code.slice(0, 30))).rejects.toThrow('Mã bị thiếu');
  });
  it('từ chối file không phải sao lưu, phiên bản mới hơn hoặc rỗng', () => {
    expect(() => checkBackup({ foo: 1 })).toThrow('không phải bản sao lưu');
    expect(() => checkBackup({ ...b, v: 99 })).toThrow('phiên bản app mới hơn');
    expect(() => checkBackup({ ...b, data: { kh_theme: 'dark' } })).toThrow('không có dữ liệu');
  });
  it('bỏ dữ liệu hỏng, chuyển kh_done dạng số cũ', () => {
    const r = checkBackup({ ...b, data: {
      kh_done: [3, 'cap-1:4', null], kh_slow: 'có',
      kh_srs: { 물: ls.kh_srs.물, 밥: { vi: 'cơm', due: 'mai' }, 산: 'núi' },
      kh_log: { hôm_qua: { m: 1 }, '2026-03-01': { m: 2 } },
    } });
    expect(r.data.kh_done).toEqual(['cap-1:3', 'cap-1:4']);
    expect(r.data.kh_slow).toBeUndefined();
    expect(Object.keys(r.data.kh_srs)).toEqual(['물']);
    expect(Object.keys(r.data.kh_log)).toEqual(['2026-03-01']);
  });
  it('số ngày từ lần sao lưu, tên file', () => {
    expect(daysSinceBackup(null)).toBe(Infinity);
    expect(daysSinceBackup('2026-03-01T10:00:00Z', new Date('2026-03-15T11:00:00Z'))).toBe(14);
    expect(fileName(new Date(2026, 2, 5))).toBe('han-ngu-2026-03-05.json');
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

describe('mini-game', () => {
  // rng cố định để kết quả lặp lại được.
  const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const pool = [
    ['물', 'nước'], ['밥', 'cơm'], ['책', 'sách'], ['학교', 'trường học'], ['친구', 'bạn'], ['사과', 'táo'],
    ['커피', 'cà phê'], ['우유', 'sữa'], ['물', 'trùng'], ['저는 베트남 학생이에요.', 'Tôi là học sinh Việt Nam.'],
    ['밥을 먹고 있어요.', 'Đang ăn cơm.'], ['저는 매일 한국어를 공부해요.', 'Ngày nào tôi cũng học tiếng Hàn.'],
  ].map(([ko, vi]) => ({ ko, vi }));

  it('cleanPool bỏ cặp trùng chữ Hàn', () => {
    expect(cleanPool(pool).filter(c => c.ko === '물')).toEqual([{ ko: '물', vi: 'nước' }]);
  });

  it('choiceQuestions: 4 lựa chọn khác nhau, có đúng một đáp án', () => {
    const qs = choiceQuestions(pool, 8, seeded(3));
    expect(qs).toHaveLength(8);
    for (const q of qs) {
      expect(new Set(q.options).size).toBe(4);
      expect(q.options[q.answer]).toBe(q.vi);
    }
    expect(choiceQuestions(pool.slice(0, 3))).toEqual([]);
  });

  it('matchTiles: mỗi cặp có một ô chữ Hàn và một ô nghĩa', () => {
    const { tiles, cards } = matchTiles(pool, 6, seeded(5));
    expect(cards).toHaveLength(6);
    expect(tiles).toHaveLength(12);
    for (let i = 0; i < 6; i++) expect(tiles.filter(t => t.pair === i).map(t => t.side).sort()).toEqual(['ko', 'vi']);
    expect(matchTiles(pool.slice(0, 2)).tiles).toEqual([]);
  });

  it('sentenceQuestions: mảnh đã xáo khác thứ tự đúng, ghép lại ra câu', () => {
    const qs = sentenceQuestions(pool, 5, seeded(7));
    expect(qs).toHaveLength(3);
    for (const q of qs) {
      expect(sameOrder(q.tiles, q.answer)).toBe(false);
      expect([...q.tiles].sort()).toEqual([...q.answer].sort());
      expect(q.answer.join(' ')).toBe(q.ko);
    }
  });

  it('sino đọc số Hán-Hàn đúng', () => {
    expect(sino(1)).toBe('일');
    expect(sino(16)).toBe('십육');
    expect(sino(100)).toBe('백');
    expect(sino(250)).toBe('이백오십');
    expect(sino(1500)).toBe('천오백');
    expect(sino(10000)).toBe('만');
    expect(sino(35000)).toBe('삼만 오천');
    expect(sino(110000)).toBe('십일만');
    expect(sino(1234567)).toBe('백이십삼만 사천오백육십칠');
    expect(sino(100000000)).toBe('일억');
    expect(fmtWon(35000)).toBe('35.000 won');
  });

  it('priceQuestions: xen kẽ nghe / đọc, 4 lựa chọn không trùng, đáp án đúng', () => {
    const qs = priceQuestions(10, seeded(11));
    expect(qs.map(q => q.mode).slice(0, 4)).toEqual(['nghe', 'doc', 'nghe', 'doc']);
    for (const q of qs) {
      expect(new Set(q.options).size).toBe(4);
      expect(q.options[q.answer]).toBe(q.mode === 'nghe' ? fmtWon(q.price) : `${sino(q.price)} 원`);
    }
    expect(confusable(35000)).toEqual(expect.arrayContaining([350000, 3500, 45000, 53000]));
  });

  it('điểm: combo tối đa x5, lật thẻ không âm', () => {
    expect([1, 2, 5, 9].map(comboPoints)).toEqual([10, 20, 50, 50]);
    expect(matchScore(30, 2, 6)).toBe(220);
    expect(matchScore(999, 50, 6)).toBe(10);
  });

  it('kỷ lục và thử thách hôm nay', () => {
    const day = '2026-03-01', id = dailyGame(day);
    expect(GAMES.map(g => g.id)).toContain(id);
    let r = recordPlay(emptyGameStore(), id, 50, day);
    expect(r).toMatchObject({ best: true, daily: true });
    r = recordPlay(r.store, id, 30, day);
    expect(r).toMatchObject({ best: false, daily: false });
    expect(r.store).toEqual({ best: { [id]: 50 }, plays: 2, daily: day, xp: 80, coins: 80, freezes: 0 });
  });

  it('thử thách hôm nay chỉ chọn game đang chơi được', () => {
    const all = GAMES.map(g => g.id);
    // Kho chỉ có từ đơn, chưa có câu dài: Xếp câu bị khoá.
    const words = ['물', '밥', '책', '집', '차', '꽃', '눈', '산'].map((ko, i) => ({ ko, vi: `nghĩa ${i}` }));
    expect(lockReason('xep-cau', words)).not.toBe('');
    expect(lockReason('on-nhanh', [])).toBe('');
    expect(playableGames(words)).not.toContain('xep-cau');
    expect(playableGames([])).toEqual(['on-nhanh']);
    // Duyệt nhiều ngày: không ngày nào đề xuất game đang khoá.
    const days = Array.from({ length: 60 }, (_, i) => `2026-03-${String((i % 28) + 1).padStart(2, '0')}-${i}`);
    for (const d of days) {
      expect(playableGames(words)).toContain(dailyGame(d, playableGames(words)));
      expect(dailyGame(d, [])).toBeNull();
      expect(dailyGame(d, ['on-nhanh'])).toBe('on-nhanh');
    }
    // Ngày nào game rơi vào vốn chơi được thì giữ nguyên, mở khoá thêm game không làm đổi thử thách.
    for (const d of days) {
      const full = dailyGame(d, all);
      if (playableGames(words).includes(full)) expect(dailyGame(d, playableGames(words))).toBe(full);
    }
    // recordPlay dùng đúng game thử thách được truyền vào.
    expect(recordPlay(emptyGameStore(), 'on-nhanh', 10, '2026-03-01', 'on-nhanh').daily).toBe(true);
    expect(recordPlay(emptyGameStore(), 'lat-the', 10, '2026-03-01', 'on-nhanh').daily).toBe(false);
  });

  it('điểm tích lũy, danh hiệu, đổi điểm lấy đóng băng', () => {
    expect(rankOf(0)).toMatchObject({ i: 0, name: 'Tập sự', next: 1000 });
    expect(rankOf(1000)).toMatchObject({ i: 1, next: 3000 });
    expect(rankOf(99999).next).toBeNull();
    let r = recordPlay({ ...emptyGameStore(), xp: 950, coins: 950 }, 'on-nhanh', 100, '2026-03-01');
    expect(r.rankUp).toMatchObject({ i: 1, name: 'Khách quen' });
    expect(recordPlay(r.store, 'on-nhanh', 10, '2026-03-01').rankUp).toBeNull();
    let b = buyFreeze(r.store);
    expect(b.ok).toBe(true);
    expect(b.store).toMatchObject({ xp: 1050, coins: 1050 - FREEZE_PRICE, freezes: 1 });
    expect(rankOf(b.store.xp).i).toBe(1);
    b = buyFreeze({ ...b.store, coins: FREEZE_PRICE - 1 });
    expect(b).toMatchObject({ ok: false, store: { freezes: 1 } });
    expect(buyFreeze({ ...emptyGameStore(), coins: 9999, freezes: FREEZE_MAX }).ok).toBe(false);
  });

  it('dữ liệu game lạ trong bản sao lưu bị làm sạch', () => {
    expect(cleanGameStore({ best: { 'lat-the': 90, abc: 5, 'xep-cau': -1 }, plays: 'x', daily: 'mai' }))
      .toEqual({ best: { 'lat-the': 90 }, plays: 0, daily: null, xp: 0, coins: 0, freezes: 0 });
    expect(cleanGameStore({ xp: 100, coins: 500, freezes: 9 })).toMatchObject({ xp: 100, coins: 100, freezes: FREEZE_MAX });
    expect(cleanGameStore('x')).toBeNull();
  });

  it('kỷ lục của game cũ đã gộp chuyển sang Ôn nhanh', () => {
    expect(migrateBest({ nghe: 90, 'di-cho': 120, 'chia-dong-tu': 60, 'lat-the': 200, abc: 5 })).toEqual({ 'on-nhanh': 120, 'lat-the': 200 });
    expect(migrateBest({ nghe: 90, 'on-nhanh': 150 })).toEqual({ 'on-nhanh': 150 });
    expect(migrateBest(null)).toEqual({});
    expect(cleanGameStore({ best: { 'di-cho': 70 } }).best).toEqual({ 'on-nhanh': 70 });
  });

  it('dueToday: thẻ đã học được kéo về hôm nay, thẻ mới giữ nguyên', () => {
    const c = { vi: 'nước', due: '2026-03-10', ivl: 9, ease: 2.5, reps: 3, lapses: 0 };
    expect(dueToday(c, '2026-03-01').due).toBe('2026-03-01');
    const fresh = { vi: 'nước', due: null, ivl: 0, ease: 2.5, reps: 0, lapses: 0 };
    expect(dueToday(fresh, '2026-03-01')).toBe(fresh);
  });
});

describe('chia động từ', () => {
  const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const V = ko => VERBS.find(v => v.ko === ko);
  // [từ, hiện tại, quá khứ, trang trọng, kính ngữ ('' = không hỏi)]
  const table = [
    ['가다', '가요', '갔어요', '갑니다', '가세요'],
    ['보다', '봐요', '봤어요', '봅니다', '보세요'],
    ['마시다', '마셔요', '마셨어요', '마십니다', '드세요'],
    ['되다', '돼요', '됐어요', '됩니다', '되세요'],
    ['쉬다', '쉬어요', '쉬었어요', '쉽니다', '쉬세요'],
    ['먹다', '먹어요', '먹었어요', '먹습니다', '드세요'],
    ['앉다', '앉아요', '앉았어요', '앉습니다', '앉으세요'],
    ['입다', '입어요', '입었어요', '입습니다', '입으세요'],
    ['받다', '받아요', '받았어요', '받습니다', '받으세요'],
    ['웃다', '웃어요', '웃었어요', '웃습니다', '웃으세요'],
    ['좋다', '좋아요', '좋았어요', '좋습니다', ''],
    ['공부하다', '공부해요', '공부했어요', '공부합니다', '공부하세요'],
    ['쓰다', '써요', '썼어요', '씁니다', '쓰세요'],
    ['바쁘다', '바빠요', '바빴어요', '바쁩니다', ''],
    ['예쁘다', '예뻐요', '예뻤어요', '예쁩니다', ''],
    ['살다', '살아요', '살았어요', '삽니다', '사세요'],
    ['만들다', '만들어요', '만들었어요', '만듭니다', '만드세요'],
    ['돕다', '도와요', '도왔어요', '돕습니다', '도우세요'],
    ['춥다', '추워요', '추웠어요', '춥습니다', ''],
    ['듣다', '들어요', '들었어요', '듣습니다', '들으세요'],
    ['모르다', '몰라요', '몰랐어요', '모릅니다', '모르세요'],
    ['부르다', '불러요', '불렀어요', '부릅니다', '부르세요'],
    ['낫다', '나아요', '나았어요', '낫습니다', '나으세요'],
    ['짓다', '지어요', '지었어요', '짓습니다', '지으세요'],
    ['그렇다', '그래요', '그랬어요', '그렇습니다', ''],
    ['하얗다', '하얘요', '하얬어요', '하얗습니다', ''],
  ];

  it('tách và ghép âm tiết', () => {
    expect(split('닭')).toEqual({ l: 'ㄷ', v: 'ㅏ', t: 'ㄺ' });
    expect(join('ㄷ', 'ㅏ', 'ㄺ')).toBe('닭');
    expect(split('a')).toBeNull();
  });

  it('chia đúng cả có quy tắc lẫn bất quy tắc', () => {
    for (const [ko, ...want] of table) {
      expect(Object.keys(FORMS).map(f => conjugate(V(ko), f)), ko).toEqual(want);
    }
  });

  it('nhận ra loại cách chia', () => {
    expect(['가다', '공부하다', '쓰다', '살다', '모르다', '돕다', '입다'].map(k => typeOf(V(k)))).toEqual(['', '하', 'ㅡ', 'ㄹ', '르', 'ㅂ', '']);
  });

  it('lỗi hay gặp không trùng dạng đúng hay dạng được chấp nhận', () => {
    expect(mistakes(V('듣다'), 'hien-tai')).toContain('듣어요');
    expect(mistakes(V('춥다'), 'hien-tai')).toContain('춥어요');
    expect(mistakes(V('살다'), 'trang-trong')).toContain('살습니다');
    expect(mistakes(V('먹다'), 'kinh-ngu')).toContain('먹세요');
    expect(variants(V('보다'), 'hien-tai').has('보아요')).toBe(true);
    expect(variants(V('먹다'), 'kinh-ngu').has('먹으세요')).toBe(true);
    for (const v of VERBS) for (const f of Object.keys(FORMS)) {
      const ok = variants(v, f);
      for (const m of mistakes(v, f)) expect(ok.has(m), `${v.ko} ${f} ${m}`).toBe(false);
    }
  });

  it('phạm vi theo cấp và tiến độ', () => {
    expect(verbScope('cap-0').forms).toEqual([]);
    expect(verbScope('cap-1').forms).toEqual([]);
    const done = new Set(['cap-1:29']);
    expect(verbScope('cap-1', id => done.has(id))).toEqual({ forms: ['hien-tai'], types: ['', '하', 'ㅡ', 'ㄹ'] });
    done.add('cap-1:33'); done.add('cap-1:51');
    expect(verbScope('cap-1', id => done.has(id)).forms).toEqual(['hien-tai', 'qua-khu']);
    expect(verbScope('cap-1', id => done.has(id)).types).toContain('ㅂ');
    expect(verbScope('cap-3').forms).toHaveLength(4);
  });

  it('câu hỏi: 4 lựa chọn khác nhau, một đáp án đúng, đúng phạm vi', () => {
    const scope = verbScope('cap-2');
    for (let seed = 1; seed < 40; seed++) {
      const qs = verbQuestions(scope, 10, seeded(seed));
      expect(qs).toHaveLength(10);
      expect(new Set(qs.map(q => q.verb.ko)).size).toBe(10);
      for (const q of qs) {
        expect(new Set(q.options).size).toBe(4);
        expect(q.options[q.answer]).toBe(conjugate(q.verb, q.form));
        const ok = variants(q.verb, q.form);
        expect(q.options.filter(o => ok.has(o))).toEqual([q.ko]);
      }
    }
    const easy = verbQuestions(verbScope('cap-1', id => id === 'cap-1:29'), 10, seeded(2));
    for (const q of easy) {
      expect(q.form).toBe('hien-tai');
      expect(['', '하', 'ㅡ', 'ㄹ']).toContain(typeOf(q.verb));
    }
    expect(verbQuestions(verbScope('cap-0'), 10)).toEqual([]);
    expect(verbQuestions(null, 10)).toEqual([]);
  });

  it('khoá chủ đề Chia động từ cho tới khi học buổi chia 아요/어요', () => {
    expect(topicLock('dong-tu', [])).not.toBe('');
    expect(topicLock('dong-tu', [], verbScope('cap-1'))).not.toBe('');
    expect(topicLock('dong-tu', [], verbScope('cap-2'))).toBe('');
    expect(openTopics([], verbScope('cap-2'))).toEqual(['gia', 'dong-tu']);
  });
});

describe('chọn trợ từ', () => {
  const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  it('chọn dạng theo patchim', () => {
    expect([particle('obj', '책'), particle('obj', '사과'), particle('topic', '저'), particle('subj', '물')]).toEqual(['을', '를', '는', '이']);
    expect([particle('means', '지하철'), particle('means', '손'), particle('means', '버스')]).toEqual(['로', '으로', '로']);
    expect([particle('with', '동생'), particle('with', '친구'), particle('place', '집')]).toEqual(['이랑', '랑', '에서']);
  });

  it('mở theo buổi đã học', () => {
    expect(particleRoles('cap-0')).toEqual([]);
    expect(particleRoles('cap-1', id => ['cap-1:17', 'cap-1:19'].includes(id))).toEqual(['topic', 'subj']);
    expect(particleRoles('cap-2')).toEqual(Object.keys(ROLES));
    expect(topicLock('tro-tu', [], { roles: ['topic', 'subj'] })).not.toBe('');
    expect(topicLock('tro-tu', [], { roles: ['topic', 'subj', 'loc', 'poss'] })).not.toBe('');
    expect(topicLock('tro-tu', [], { roles: particleRoles('cap-1', id => ['cap-1:17', 'cap-1:19', 'cap-1:24', 'cap-1:25', 'cap-1:32'].includes(id)) })).toBe('');
  });

  it('mỗi mẫu chỉ lấy lựa chọn sai từ vai trò chắc chắn sai, không gồm chính vai trò đúng', () => {
    for (const t of TEMPLATES) expect(t.bad).not.toContain(t.role);
  });

  it('câu hỏi: lựa chọn không trùng, một đáp án, chỉ dùng trợ từ đã học', () => {
    const roles = ['topic', 'subj', 'loc', 'poss', 'obj'];
    const allowed = new Set(roles.flatMap(r => ROLES[r].forms));
    for (let seed = 1; seed < 30; seed++) {
      const qs = particleGame(roles, 10, seeded(seed));
      expect(qs).toHaveLength(10);
      for (const q of qs) {
        expect(new Set(q.options).size).toBe(q.options.length);
        expect(q.options.length).toBeGreaterThanOrEqual(3);
        expect(q.ko).toBe(q.show.replace(' ___', q.options[q.answer]));
        for (const o of q.options) expect(allowed.has(o)).toBe(true);
      }
    }
    const all = particleGame(Object.keys(ROLES), 40, seeded(7));
    expect(all.some(q => q.ko.includes('로 '))).toBe(true);
  });
});

describe('mấy giờ rồi', () => {
  const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  it('số thuần Hàn và dạng trước đơn vị đếm', () => {
    expect([1, 2, 3, 4, 10, 11, 20, 21, 35, 99].map(n => native(n))).toEqual(['하나', '둘', '셋', '넷', '열', '열하나', '스물', '스물하나', '서른다섯', '아흔아홉']);
    expect([1, 2, 3, 4, 11, 20, 21, 22].map(n => native(n, true))).toEqual(['한', '두', '세', '네', '열한', '스무', '스물한', '스물두']);
    expect(native(0)).toBe('');
    expect(native(100)).toBe('');
  });

  it('đọc giờ: giờ thuần Hàn, phút Hán-Hàn', () => {
    expect(clockKo(3, 30)).toBe('세 시 삼십 분');
    expect(clockKo(12, 0)).toBe('열두 시');
    expect(clockKo(1, 5)).toBe('한 시 오 분');
  });

  it('câu hỏi: 4 lựa chọn khác nhau, đủ 4 kiểu', () => {
    for (let seed = 1; seed < 30; seed++) {
      const qs = clockQuestions(10, seeded(seed));
      expect(qs).toHaveLength(10);
      expect(new Set(qs.map(q => q.mode)).size).toBe(4);
      for (const q of qs) {
        expect(new Set(q.options).size).toBe(4);
        expect(q.options[q.answer]).toBe(q.mode === 'gio-nghe' ? q.vi : q.ko);
      }
    }
  });

  it('mở theo buổi đã học', () => {
    expect(numberScope('cap-1')).toEqual({ native: false, clock: false });
    expect(numberScope('cap-1', id => id === 'cap-1:45')).toEqual({ native: true, clock: false });
    expect(numberScope('cap-3')).toEqual({ native: true, clock: true });
    expect(topicLock('gio', [], { clock: false })).not.toBe('');
    expect(topicLock('gio', [], { clock: true })).toBe('');
    expect(topicLock('goi-mon', [], { native: false })).not.toBe('');
    expect(topicLock('goi-mon', [], { native: true })).toBe('');
  });
});

describe('quán ăn đêm Seoul', () => {
  const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  it('câu gọi món và tổng tiền', () => {
    const items = [{ dish: MENU[0], qty: 2 }, { dish: MENU[3], qty: 1 }];
    expect(orderKo(items)).toBe('김밥 두 개하고 콜라 한 병 주세요.');
    expect(orderVi(items)).toBe('🍙 Cơm cuộn ×2 + 🥤 Coca ×1');
    expect(totalOf(items)).toBe(9000);
  });

  it('quán lớn dần theo hạng', () => {
    expect(shopOf(0)).toEqual({ dishes: 6, items: 1, qty: 1 });
    expect(shopOf(5)).toEqual({ dishes: MENU.length, items: 2, qty: 3 });
  });

  it('mỗi khách: gọi món và báo tiền đều có một đáp án đúng', () => {
    for (const rank of [0, 2, 5]) for (let seed = 1; seed < 15; seed++) {
      const guests = night(rank, 6, seeded(seed));
      expect(guests).toHaveLength(6);
      const shop = shopOf(rank), menu = MENU.slice(0, shop.dishes);
      for (const c of guests) {
        expect(c.items.length).toBeLessThanOrEqual(shop.items);
        for (const it of c.items) { expect(menu).toContain(it.dish); expect(it.qty).toBeLessThanOrEqual(shop.qty); }
        expect(c.order.options[c.order.answer]).toBe(orderVi(c.items));
        expect(new Set(c.order.options).size).toBe(c.order.options.length);
        expect(c.order.options.length).toBeGreaterThanOrEqual(3);
        expect(c.total).toBe(totalOf(c.items));
        expect(c.pay.options[c.pay.answer]).toBe(`${sino(c.total)} 원`);
        expect(new Set(c.pay.options).size).toBe(4);
      }
    }
  });
});

describe('một năm ở Seoul', () => {
  const md = `## Cảnh: a – Cảnh A
Khung: Sáng · Nơi: nha · Người: ba-kim · Mở sau: 18 · Việc: Chào

* Lời dẫn.
> ba-kim: 안녕하세요! = Chào cháu!
+ 네, 안녕하세요. = Vâng, chào bà. | 
  Chấp nhận: 안녕하세요 / 네 반갑습니다
~ 안녕! = Chào! | 반말
- 감사합니다. = Cảm ơn. | lạc đề
> ba-kim: 잘 가요. = Đi nhé.

## Cảnh: b – Cảnh B
Khung: Tối · Nơi: tien-loi · Người: nv-tien-loi · Mở sau: 44 · Cần thân: ba-kim 2 · Việc: Mua sữa · Ngày: cuối tuần
> nv-tien-loi: 어서 오세요. = Xin mời.
+ 우유 있어요? = Có sữa không?
~ 우유! = Sữa! | cụt
`;
  const sc = W.parseScenes(md);
  const known = { places: new Set(['nha', 'tien-loi']), people: new Set(['ba-kim', 'nv-tien-loi']) };

  it('đọc cảnh: thông tin, lượt nói, câu đáp, cách nói chấp nhận', () => {
    expect(sc.map(s => [s.id, s.slot, s.place, s.npc, s.after, s.task, s.days])).toEqual([
      ['a', 'sang', 'nha', 'ba-kim', 18, 'Chào', 'thuong'], ['b', 'toi', 'tien-loi', 'nv-tien-loi', 44, 'Mua sữa', 'cuoi']]);
    expect(sc[1].need).toEqual({ who: 'ba-kim', n: 2 });
    expect(sc[0].steps.map(s => s.type)).toEqual(['note', 'say', 'say']);
    const st = sc[0].steps[1];
    expect(st.replies.map(r => r.kind)).toEqual(['+', '~', '-']);
    expect(st.replies[1]).toEqual({ kind: '~', ko: '안녕!', vi: 'Chào!', note: '반말' });
    expect(st.accept).toEqual(['안녕하세요', '네 반갑습니다']);
    expect(W.bestReply(st).ko).toBe('네, 안녕하세요.');
    expect(W.checkScenes(sc, known)).toEqual([]);
  });

  it('báo lỗi cảnh sai định dạng', () => {
    const bad = W.parseScenes(`## Cảnh: x – X\nKhung: Khuya · Nơi: dau · Người: ai\n> ai: 네? = Dạ?\n+ 네. = Vâng.\n+ 응. = Ừ.\n- 아니. = Không.`);
    const errs = W.checkScenes(bad, known).join('\n');
    for (const want of ['Khung', 'nơi "dau"', 'nhân vật "ai"', 'thiếu Việc', "đúng 1 câu '+'", 'thiếu ghi chú']) expect(errs).toContain(want);
  });

  it('lịch: thứ trong tuần, cảnh mở theo buổi đã học và độ thân', () => {
    expect([W.weekday('2026-12-25'), W.weekday('2026-12-26'), W.weekday('2026-12-27')]).toEqual([5, 6, 0]);
    expect([W.isWeekend('2026-12-25'), W.isWeekend('2026-12-26')]).toEqual([false, true]);
    expect(W.dayName('2026-12-28')).toBe('Thứ 2');
    const isDone = id => ['cap-1:18', 'cap-1:44'].includes(id);
    expect(W.sceneOpen(sc[0], { level: 'cap-1', isDone })).toBe(true);
    expect(W.sceneOpen(sc[0], { level: 'cap-1' })).toBe(false);
    expect(W.sceneOpen(sc[0], { level: 'cap-0' })).toBe(false);
    expect(W.sceneOpen(sc[0], { level: 'cap-2' })).toBe(true);
    expect(W.sceneOpen(sc[1], { level: 'cap-1', isDone, rel: { 'ba-kim': 1 } })).toBe(false);
    expect(W.sceneOpen(sc[1], { level: 'cap-1', isDone, rel: { 'ba-kim': 2 } })).toBe(true);
    expect(W.sceneLock(sc[0], { level: 'cap-1' })).toBe('Mở sau buổi 18 (Sơ cấp 1).');
    expect(W.sceneLock(sc[1], { level: 'cap-1', isDone })).toContain('thân');
    expect(W.sceneLock(sc[0], { level: 'cap-0' })).toContain('Nhập môn');
    // Bản rút gọn cho Nhập môn: thay cảnh cùng chỗ, mở theo buổi Nhập môn, chỉ người học Nhập môn gặp.
    const nm = W.parseScenes(`## Cảnh: nm – N\nKhung: Sáng · Nơi: nha · Người: ba-kim · Mở sau: 13 · Cấp: Nhập môn · Thay cho: ${sc[0].id} · Việc: Chào\n> ba-kim: 안녕하세요! = Chào!\n+ 안녕하세요! = Chào ạ!\n- 아니요. = Không. | x`);
    expect(nm[0]).toMatchObject({ lv: 0, alt: sc[0].id, after: 13 });
    const both = [...sc, ...nm];
    expect(W.checkScenes(nm, known).join()).toContain('Thay cho cảnh lạ');
    expect(W.checkScenes(both, known).filter(e => e.startsWith('Cảnh nm'))).toEqual([]);
    expect(W.pickScene(both, sc[0].id, { level: 'cap-0' }).id).toBe('nm');
    expect(W.pickScene(both, sc[0].id, { level: 'cap-1' }).id).toBe(sc[0].id);
    expect(W.sceneOpen(nm[0], { level: 'cap-0' })).toBe(false);
    expect(W.sceneOpen(nm[0], { level: 'cap-0', isDone: id => id === 'cap-0:13' })).toBe(true);
    expect(W.sceneLock(nm[0], { level: 'cap-0' })).toBe('Mở sau buổi 13 (Nhập môn).');
    expect(W.upcomingScenes(both, [sc[0].id], { level: 'cap-0' })).toEqual([{ id: 'nm', lv: 0, after: 13, task: 'Chào' }]);
    expect(W.parseScenes('## Cảnh: x – X\nKhung: Sáng · Cấp: Trung cấp')[0].lv).toBe(-1);
    // Sắp mở: chỉ cảnh khoá vì chưa học tới (sc[1] mở bài rồi, chỉ thiếu độ thân), theo thứ tự buổi.
    const ids = sc.map(s => s.id);
    expect(W.upcomingScenes(sc, ids, { level: 'cap-1', isDone }).map(s => s.id)).not.toContain(sc[1].id);
    const all = W.upcomingScenes(sc, ids, { level: 'cap-0' });
    expect(all.length).toBe(sc.length);
    expect(all.map(s => s.after)).toEqual([...all.map(s => s.after)].sort((x, y) => x - y));
    expect(W.upcomingScenes(sc, ids, { level: 'cap-2' })).toEqual([]);
  });

  it('tiến độ: sang ngày mới (nạp tiền, buổi sáng mới), xong cảnh, độ thạo và độ thân', () => {
    let w = W.startDay(W.emptyWorld(), '2026-12-25', ['우유', '빵']);
    expect(w).toMatchObject({ day: 1, date: '2026-12-25', name: '란', look: 'nu' });
    expect(Town.cashTotal(w.cash)).toBe(75000);
    expect(w.today).toMatchObject({ date: '2026-12-25', t: Town.START, loc: 'pho', list: ['우유', '빵'], bag: [], end: false });
    expect(W.startDay(w, '2026-12-25')).toEqual(w);
    // Mất buổi sáng (vd. khôi phục bản cũ) trong cùng ngày: tạo lại, không đếm thêm ngày, không nạp thêm tiền.
    expect(W.startDay({ ...w, today: null }, '2026-12-25', ['물'])).toMatchObject({ day: 1, today: { list: ['물'] } });
    expect(Town.cashTotal(W.startDay({ ...w, today: null }, '2026-12-25').cash)).toBe(75000);
    w = W.finishScene(w, sc[0], { first: 3, total: 3, rel: { 'ba-kim': 1 } });
    expect(w).toMatchObject({ m: { a: 1 }, rel: { 'ba-kim': 1 }, plays: 1 });
    expect(W.finishScene(w, sc[0], { first: 3, total: 3, easy: true }).m.a).toBe(1);
    expect(W.finishScene(w, sc[0], { first: 1, total: 3 }).m.a).toBe(0);
    const next = W.startDay({ ...w, today: { ...w.today, end: true } }, '2026-12-26', ['물']);
    expect(next).toMatchObject({ day: 2, m: { a: 1 }, today: { end: false, list: ['물'] } });
    expect(W.replayDay(next, ['김밥']).today).toMatchObject({ date: '2026-12-26', list: ['김밥'], t: Town.START });
    expect(W.bumpRel(w, { 'truong-phong': -1, 'ba-kim': 20 }).rel).toEqual({ 'ba-kim': 10, 'truong-phong': 0 });
    // Đi muộn chỉ bị trừ độ thân ở lần xong đầu tiên trong ngày; chơi lại không trừ nữa, sang ngày mới tính lại.
    const late1 = W.endMorning({ ...next, rel: { 'truong-phong': 3 } }, true);
    expect(late1).toMatchObject({ ended: '2026-12-26', rel: { 'truong-phong': 2 } });
    expect(W.endMorning(W.replayDay(late1), true).rel['truong-phong']).toBe(2);
    expect(W.endMorning({ ...late1, date: '2026-12-27' }, true).rel['truong-phong']).toBe(1);
    expect(W.endMorning(next, false)).toMatchObject({ ended: '2026-12-26', rel: next.rel });
    expect(W.relChange({ first: 3, total: 4, rude: 0 })).toBe(1);
    expect(W.relChange({ first: 1, total: 4, rude: 0 })).toBe(0);
    expect(W.relChange({ first: 4, total: 4, rude: 1 })).toBe(0);
    expect(W.relChange({ first: 4, total: 4, rude: 2 })).toBe(-1);
    expect(W.scenePoints({ first: 3, total: 4 }, 'chon')).toBe(33);
    expect(W.scenePoints({ first: 3, total: 4 }, 'go')).toBe(66);
  });

  it('việc trong ngày theo cảnh đã mở và khung giờ; ngày thường đi làm, tối về ngủ', () => {
    const t = { ...W.newToday('2026-12-25', ['우유', '김밥']), did: { 'thang-may': true } };
    const vi = { 우유: 'Sữa', 김밥: 'Kimbap' };
    const scenes = [
      { id: 've-nha', task: 'Chào bà Kim buổi tối', slot: 'toi' },
      { id: 'thang-may', task: 'Chào hàng xóm', slot: 'sang' },
      { id: 'tien-loi', task: 'x', slot: 'sang' },
      { id: 'an-trua', task: 'Ăn trưa', slot: 'trua' },
      { id: 'email-in', task: 'Đọc email', slot: 'sang', kind: 'email', errand: true },
    ];
    const all = W.dayTasks(t, { scenes }, false, vi);
    expect(all.map(x => [x.id, x.slot, x.done])).toEqual([
      ['thang-may', 'sang', true], ['mua', 'sang', false], ['email-in', 'sang', false], ['den', 'sang', false],
      ['an-trua', 'trua', false], ['ve-nha', 'toi', false], ['ngu', 'toi', false]]);
    expect(all[1].vi).toBe('Mua sữa và kimbap ở cửa hàng tiện lợi');
    expect(all[2].vi).toBe('📧 Đọc email');
    // Nhận việc in thì có thêm việc mang tài liệu; hết ngày (đi ngủ) thì xong việc ngủ.
    const later = W.dayTasks({ ...t, did: { 'in-cho': true }, end: true }, { scenes }, false, vi);
    expect(later.find(x => x.id === 'in')).toMatchObject({ slot: 'sang', done: false });
    expect(later.find(x => x.id === 'ngu').done).toBe(true);
    // Cuối tuần không đi làm; Nhập môn có việc tìm biển hiệu.
    expect(W.dayTasks({ ...t, did: { bien: true } }, { bien: 2 }, true).map(x => [x.id, x.done])).toEqual([['bien', true], ['ngu', false]]);
  });

  it('chọn cảnh nói chuyện theo khung giờ, cảnh đã mở, chưa nói hôm nay', () => {
    const sc = W.parseScenes([['a', 'Sáng', 18], ['b', 'Tối', 18], ['c', 'Sáng', 50]].map(([id, k, n]) =>
      `## Cảnh: ${id} – X\nKhung: ${k} · Nơi: nha · Người: ba-kim · Mở sau: ${n} · Việc: v\n> ba-kim: 네? = Dạ?\n+ 네. = Vâng.\n- 응. = Ừ. | x`).join('\n'));
    const ctx = { level: 'cap-1', isDone: id => id === 'cap-1:18' };
    expect(W.talkScene(sc, ['a', 'b', 'c'], ctx, {}, 'sang').id).toBe('a');
    expect(W.talkScene(sc, ['a', 'b', 'c'], ctx, { a: true }, 'sang')).toBeNull();
    expect(W.talkScene(sc, ['a', 'b', 'c'], ctx, {}, 'toi').id).toBe('b');
    expect(W.talkScene(sc, ['a', 'b', 'c'], { level: 'cap-2' }, { a: true }, 'sang').id).toBe('c');
    expect(W.parseScenes('## Cảnh: x – X\nKhung: Sáng · Kiểu: email')[0].kind).toBe('email');
    expect(W.parseScenes('## Cảnh: x – X\nKhung: Sáng · Kiểu: thư')[0].kind).toBe('?');
  });

  it('tên nhân vật: kiểm tra, chỗ điền theo patchim', () => {
    expect(W.cleanName(' 란 ')).toBe('란');
    expect(['', 'Lan', '란란란란란', '<b>', 'ㄹ'].map(W.cleanName)).toEqual(['', '', '', '', '']);
    expect(W.cleanViName('  Mai<script>  ')).toBe('Maiscript');
    expect(W.hasFinal('란')).toBe(true);
    expect(W.hasFinal('마이')).toBe(false);
    expect(W.nameFills('란', 'Lan')).toMatchObject({ 'tên+이에요': '란이에요', 'tên+이야': '란이야' });
    expect(W.nameFills('마이', 'Mai')).toMatchObject({ 'tên+이에요': '마이예요', 'tên+이야': '마이야', 'tên-vi': 'Mai' });
    for (const [vi, ko] of W.NAMES) expect(W.cleanName(ko), vi).toBe(ko);
  });

  it('điền tên, giá vào cảnh không sửa cảnh gốc; báo chỗ điền và hành động lạ', () => {
    const src = W.parseScenes(`## Cảnh: d – D
Khung: Sáng · Nơi: tien-loi · Người: nv-tien-loi · Việc: x
> nv-tien-loi: {tên} 씨, {giá} 원입니다. = {tên-vi}, {giá-số} won.
+ 저는 {tên+이에요}. = Tôi là {tên-vi}.
  Chấp nhận: {tên+이에요}
- 네. = Vâng. | sai {tên}
! tra-tien`)[0];
    expect(src.steps.at(-1)).toEqual({ type: 'act', act: 'tra-tien' });
    const f = W.fillScene(src, { ...W.nameFills('마이', 'Mai'), 'giá': '사천', 'giá-số': '4.000' });
    expect(f.steps[0].ko).toBe('마이 씨, 사천 원입니다.');
    expect(f.steps[0].vi).toBe('Mai, 4.000 won.');
    expect(f.steps[0].replies[0].ko).toBe('저는 마이예요.');
    expect(f.steps[0].replies[1].note).toBe('sai 마이');
    expect(f.steps[0].accept).toEqual(['마이예요']);
    expect(src.steps[0].ko).toContain('{tên}');
    expect(W.fillText('{a} {b}', { a: 1 })).toBe('1 {b}');
    const known2 = { places: new Set(['tien-loi']), people: new Set(['nv-tien-loi']) };
    expect(W.checkScenes([src], known2)).toEqual([]);
    const bad = W.parseScenes(src && `## Cảnh: e – E\nKhung: Sáng · Nơi: tien-loi · Người: nv-tien-loi · Việc: x\n> nv-tien-loi: {ten} = x\n+ 네 = Vâng\n- 응 = Ừ | x\n! bay`);
    const errs = W.checkScenes(bad, known2).join('\n');
    expect(errs).toContain('chỗ điền lạ {ten}');
    expect(errs).toContain('hành động lạ "! bay"');
    // Mục "## Hàng" sau cảnh không bị đọc nhầm thành câu đáp.
    const mixed = W.parseScenes(`${'## Cảnh: g – G\nKhung: Sáng · Nơi: nha · Người: ba-kim · Việc: x\n> ba-kim: 네 = Vâng\n+ 네 = Vâng\n- 응 = Ừ | x'}\n\n## Hàng: tien-loi\n- 우유 = Sữa · 1.500 · tu-lanh`);
    expect(mixed[0].steps[0].replies).toHaveLength(2);
  });

  it('cách đáp khó dần, có đường lui khi không nghe được', () => {
    expect([0, 1, 2, 3].map(m => W.modeFor(m, true))).toEqual(['chon', 'ghep', 'go', 'noi']);
    expect(W.modeFor(3, false)).toBe('go');
    expect(W.modeFor(9, true)).toBe('noi');
  });

  it('ghép câu: đủ mảnh đúng, mảnh nhiễu lấy từ câu khác', () => {
    const st = sc[0].steps[1];
    const { answer, pool } = W.tileSet(st, () => 0.3);
    expect(answer).toEqual(['네,', '안녕하세요.']);
    expect(pool.length).toBe(4);
    expect(pool).toEqual(expect.arrayContaining(answer));
    expect(pool.filter(t => !answer.includes(t)).every(t => ['안녕!', '감사합니다.'].includes(t))).toBe(true);
  });

  it('chấm câu gõ/nói: đúng, gần đúng, sai; nhận ra câu chưa hợp', () => {
    const st = sc[0].steps[1];
    expect(W.judge(st, '네 안녕하세요').verdict).toBe('dung');
    expect(W.judge(st, '네반갑습니다!').verdict).toBe('dung');
    expect(W.judge(st, '네, 안녕하새요').verdict).toBe('gan');
    expect(W.judge(st, '안녕').verdict).toBe('sai');
    expect(W.judge(st, '감사합니다').verdict).toBe('sai');
    expect(W.matchReply(st, '안녕')).toMatchObject({ kind: '~' });
    expect(W.matchReply(st, '감사합니다')).toMatchObject({ kind: '-' });
    expect(W.matchReply(st, '네 안녕하세요')).toBeNull();
    // Câu ngắn lệch một âm tiết không được coi là gần đúng.
    const short = W.parseScenes('## Cảnh: c – C\nKhung: Sáng · Nơi: nha · Người: ba-kim · Việc: x\n> ba-kim: 네? = Dạ?\n+ 네. = Vâng.\n- 응. = Ừ. | x')[0].steps[0];
    expect(W.judge(short, '내').verdict).toBe('sai');
  });

  it('làm sạch kh_world từ bản sao lưu, bản cũ được bổ sung mặc định', () => {
    const old = W.cleanWorld({ day: 3, date: '2026-03-01', slot: 9, rel: { minji: 20, 'Bad Key': 1, x: -1 }, m: { a: 7 }, plays: 'x' });
    expect(old).toEqual({ ...W.emptyWorld(), day: 3, date: '2026-03-01', rel: { minji: 10 }, m: { a: 3 }, plays: 0 });
    expect(W.cleanWorld([])).toBeNull();
    expect(W.cleanWorld({ date: 'hôm qua' }).date).toBeNull();
    expect(W.cleanWorld({ ended: '2026-03-01' }).ended).toBe('2026-03-01');
    expect(W.cleanWorld({ ended: 1 }).ended).toBeNull();
    const w = W.cleanWorld({
      date: '2026-03-01', name: '<b>', vi: 'x'.repeat(40), look: 'rong', cash: { 10000: 2, 7: 3, 500: -1, 100: 1.5 },
      today: { date: '2026-03-01', t: 99999, loc: 'tien-loi', x: -5, list: ['우유', '<b>', 3], bag: 'x', did: { chao: true, ga: 1 }, cup: 5, end: 'yes', pts: 10 },
    });
    expect(w).toMatchObject({ name: '란', vi: 'x'.repeat(20), look: 'nu', cash: { 10000: 2 } });
    expect(w.today).toEqual({ date: '2026-03-01', t: 1440, loc: 'tien-loi', x: 0, y: Town.MAP.pho.start[1], list: ['우유'], bag: [], cho: {}, da: {}, hen: 0, ve: null, did: { chao: true }, cup: 0, end: false, pts: 10 });
    expect(W.cleanWorld({ date: '2026-03-01', today: { date: '2026-03-01', loc: 'mat-trang' } }).today).toBeNull();
    // Buổi sáng của ngày khác ngày game thì bỏ.
    expect(W.cleanWorld({ date: '2026-03-02', today: { date: '2026-03-01', loc: 'pho' } }).today).toBeNull();
  });

  it('khu phố: vật cản, trượt theo tường, tìm đường qua vạch kẻ đường', () => {
    const pho = Town.MAP.pho;
    expect(Town.blocked(pho, 125, 216)).toBe(false);
    expect(Town.blocked(pho, 125, 150)).toBe(true); // trong toà nhà
    expect(Town.blocked(pho, 200, 360)).toBe(true); // giữa đường
    expect(Town.blocked(pho, 360, 360)).toBe(false); // vạch kẻ đường
    expect(Town.blocked(pho, 2, 250)).toBe(true); // ngoài mép
    // Đi chéo vào tường: trượt theo tường.
    expect(Town.slide(pho, 125, 205, 5, -5)).toEqual([130, 205]);
    expect(Town.slide(pho, 125, 216, 0, -40)).toEqual([125, 216]);
    // Từ cửa nhà sang lối xuống ga: phải qua vạch kẻ đường (x 320–400) khi băng qua lòng đường.
    const p = Town.findPath(pho, [125, 216], [600, 462]);
    expect(p.at(-1)).toEqual([600, 462]);
    let cur = [125, 216];
    for (const q of p) {
      for (let k = 1; k <= 20; k++) {
        const x = cur[0] + ((q[0] - cur[0]) * k) / 20, y = cur[1] + ((q[1] - cur[1]) * k) / 20;
        expect(Town.blocked(pho, x, y), `${x},${y}`).toBe(false);
      }
      cur = q;
    }
    // Đích nằm trong vật cản: tới chỗ trống gần nhất.
    const q = Town.findPath(pho, [125, 216], [200, 150]).at(-1);
    expect(Town.blocked(pho, ...q)).toBe(false);
    expect(Math.hypot(q[0] - 200, q[1] - 196)).toBeLessThan(25);
    expect(Town.stepTo([0, 0], [30, 40], 10)).toEqual([6, 8, false]);
    expect(Town.stepTo([0, 0], [3, 4], 10)).toEqual([3, 4, true]);
    expect(Town.dirOf(-3, 1)).toBe('left');
    expect(Town.dirOf(0, -2)).toBe('up');
  });

  it('khu phố: camera, chỗ làm việc trong tầm với, vùng chạm, mọi chỗ đứng đi tới được', () => {
    const pho = Town.MAP.pho;
    expect(Town.cameraAt(50, 50, pho)).toEqual([0, 0]);
    expect(Town.cameraAt(400, 300, pho)).toEqual([220, 120]);
    expect(Town.cameraAt(710, 590, pho)).toEqual([360, 300]);
    // Màn điện thoại cao: chừa thanh trên/dưới; phòng nhỏ hơn phần còn thấy thì đặt giữa.
    const tall = { w: 360, h: 700, top: 50, bottom: 170 };
    expect(Town.cameraAt(90, 380, Town.MAP['tien-loi'], tall)).toEqual([0, -80]);
    expect(Town.cameraAt(125, 216, pho, tall)).toEqual([0, -50]);
    expect(Town.cameraAt(600, 590, pho, tall)).toEqual([360, 70]);
    // Màn rộng (máy tính): phòng hẹp hơn khung nhìn thì đặt giữa theo chiều ngang.
    expect(Town.cameraAt(90, 200, Town.MAP['ca-phe'], { w: 560, h: 320 })[0]).toBe(-100);
    expect(Town.spotNear(pho.spots, 360, 225).id).toBe('tien-loi');
    expect(Town.spotNear(pho.spots, 260, 250)).toBeNull();
    expect(Town.spotAt(pho.spots, 360, 150).id).toBe('tien-loi');
    expect(Town.spotAt(pho.spots, 300, 250)).toBeNull();
  });
  it('chạm đồ vật ra tên tiếng Hàn và nghĩa', () => {
    const ko = (...a) => Town.thingAt(...a)?.ko;
    expect(ko('pho', 243, 230)).toBe('나무');
    expect(ko('pho', 414, 230, true)).toBe('신호등');
    expect(ko('pho', 414, 230)).toBeUndefined(); // bản SVG không vẽ đèn giao thông
    expect(ko('pho', 110, 310, true)).toBe('택시');
    expect(ko('pho', 74, 140, true)).toBe('창문');
    expect(ko('pho', 74, 140)).toBe('아파트');
    expect(Town.thingAt('pho', 360, 360).walk).toBe(true);
    expect(Town.thingAt('pho', 300, 250)).toBeNull();
    expect(ko('cong-ty', 318, 330)).toBe('프린터');
    // Công viên: vịt chỉ có trong cảnh 3D, mùa đông hồ đóng băng thì không còn vịt.
    expect(ko('cong-vien', 372, 146, true)).toBe('오리');
    expect(Town.thingAt('cong-vien', 372, 146, true, true).ko).toBe('연못');
    expect(ko('cong-vien', 372, 146)).toBe('연못');
    expect(ko('cong-vien', 176, 0)).toBe('정자');
    // Mọi đồ vật đều có tên (trừ tường), tên là chữ Hàn.
    for (const [loc, m] of Object.entries(Town.MAP)) {
      for (const p of [...m.props, ...(Town.DECOR[loc] || [])]) if (!p.kind.startsWith('wall-')) expect(Town.THINGS[p.kind], `${loc}: ${p.kind}`).toBeTruthy();
    }
    // Không đồ vật nào đứng chắn lối đi (`lanes`).
    for (const [loc, m] of Object.entries(Town.MAP)) for (const [lx, ly, lw, ld] of m.lanes || []) for (const p of m.props) {
      const [x, y, w, d] = p.box;
      expect(x < lx + lw && x + w > lx && y < ly + ld && y + d > ly, `${loc}: ${p.id} chắn lối đi`).toBe(false);
    }
    for (const [k, vi] of Object.values(Town.THINGS)) { expect(k).toMatch(/^[가-힣 ]+$/); expect(vi).toBeTruthy(); }
    for (const [id, m] of Object.entries(Town.MAP)) {
      for (const s of [...m.spots.map(s => [s.id, s.at]), ['start', m.start]]) {
        expect(Town.blocked(m, ...s[1]), `${id}/${s[0]} bị chặn`).toBe(false);
        expect(Town.findPath(m, m.start, s[1]).length > 0 || s[0] === 'start' || Math.hypot(s[1][0] - m.start[0], s[1][1] - m.start[1]) < 10, `${id}/${s[0]} không tới được`).toBe(true);
      }
      // Cửa sang nơi khác thì nơi đó có cửa dẫn ngược lại (để đứng đúng chỗ khi quay ra).
      for (const s of m.spots) if (s.kind === 'door' && Town.MAP[s.to]) expect(Town.MAP[s.to].spots.some(d => d.to === id || d.lines?.includes(id)), `${id} → ${s.to}`).toBe(true);
    }
    expect(Town.clockText(Town.START)).toBe('07:50');
    expect(Town.clockText(Town.WORK + 0.9)).toBe('09:00');
    expect([Town.slotAt(600), Town.slotAt(730), Town.slotAt(1000), Town.slotAt(1200)]).toEqual(['sang', 'trua', 'chieu', 'toi']);
    // Mốc làm việc ở bàn; người có mặt theo giờ.
    expect([Town.workUntil(500), Town.workUntil(730), Town.workUntil(800), Town.workUntil(1100)]).toEqual([Town.LUNCH, Town.BACK, Town.OFF, null]);
    const minji = Town.MAP['cong-ty'].spots.find(s => s.id === 'minji');
    expect([Town.present(minji, 600), Town.present(minji, 750), Town.present(minji, 800)]).toEqual([true, false, true]);
    expect(Town.present({}, 0)).toBe(true);
  });

  it('ví: trả tiền, thối tiền, đưa thừa, đưa thiếu', () => {
    const cash = { 10000: 1, 1000: 3, 500: 1, 100: 2 };
    expect(Town.cashTotal(cash)).toBe(13700);
    expect(Town.changeOf(5600)).toEqual({ 5000: 1, 500: 1, 100: 1 });
    expect(Town.pay(cash, { 1000: 2 }, 4500)).toEqual({ ok: false, short: 2500 });
    expect(Town.pay(cash, { 1000: 4 }, 100).ok).toBe(false); // không có đủ tờ đó trong ví
    const exact = Town.pay(cash, { 1000: 3, 500: 1 }, 3500);
    expect(exact).toMatchObject({ ok: true, change: 0, exact: true, waste: false, cash: { 10000: 1, 100: 2 } });
    const ok = Town.pay(cash, { 10000: 1 }, 4500);
    expect(ok).toMatchObject({ ok: true, change: 5500, exact: false, waste: false });
    expect(ok.cash).toEqual({ 5000: 1, 1000: 3, 500: 2, 100: 2 });
    expect(Town.pay(cash, { 10000: 1, 1000: 1 }, 4500).waste).toBe(true);
    expect(Town.addCash({ 1000: 1 }, { 1000: 2, 100: 0 })).toEqual({ 1000: 3 });
  });

  it('hàng: đọc, kiểm tra, danh sách mua theo ngày, so giỏ', () => {
    const g = Town.parseGoods('## Hàng: tien-loi\n- 우유 = Sữa · 1.500 · tu-lanh\n- 김밥 = Kimbap · 3000 · ke-com\n- 빵 = Bánh · 1.250 · ke-mi\n- 콜라 = Cola · 1.800 · tu-lanh · mượn\n\n## Khác\n- 물 = Nước · 1.000 · tu-lanh\n## Hàng: dau\n- 차 = Trà · 1.000 · x');
    expect(g['tien-loi']).toEqual([
      { ko: '우유', vi: 'Sữa', price: 1500, shelf: 'tu-lanh', loan: false }, { ko: '김밥', vi: 'Kimbap', price: 3000, shelf: 'ke-com', loan: false },
      { ko: '빵', vi: 'Bánh', price: 1250, shelf: 'ke-mi', loan: false }, { ko: '콜라', vi: 'Cola', price: 1800, shelf: 'tu-lanh', loan: true }]);
    const errs = Town.checkGoods(g).join('\n');
    expect(errs).toContain('bội của 100');
    expect(errs).toContain('nơi "dau"');
    expect(Town.checkGoods({ 'tien-loi': [{ ko: '물', vi: 'x', price: 100, shelf: 'tran-nha' }] })[0]).toContain('kệ lạ');
    const list = Town.shoppingList(g['tien-loi'], '2026-12-25');
    expect(list).toHaveLength(2);
    expect(new Set(list).size).toBe(2);
    expect(Town.shoppingList(g['tien-loi'], '2026-12-25')).toEqual(list);
    expect(Town.listKo(['우유'])).toBe('우유');
    expect(Town.listKo(['우유', '김밥'])).toBe('우유하고 김밥');
    expect(Town.listKo(['우유', '빵', '김밥'])).toBe('우유, 빵하고 김밥');
    expect(Town.checkBag(['우유', '김밥'], ['우유', '빵'])).toEqual({ missing: ['김밥'], extra: ['빵'] });
  });

  it('cộng điểm ngoài game vào tích lũy', () => {
    const r = addPoints({ xp: 990, coins: 10 }, 20);
    expect(r.store).toMatchObject({ xp: 1010, coins: 30 });
    expect(r.rankUp).toMatchObject({ i: 1 });
    expect(addPoints({ xp: 0 }, -5).store.xp).toBe(0);
  });
});

describe('ôn nhanh', () => {
  const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const scope = { ...verbScope('cap-2'), roles: particleRoles('cap-2'), native: true, clock: true };
  const pool = ['물', '밥', '책', '집', '차', '꽃', '눈', '산'].map((ko, i) => ({ ko, vi: `nghĩa ${i}` }));

  it('chưa học gì: chỉ có Giá tiền, chưa trộn được', () => {
    expect(openTopics([], null)).toEqual(['gia']);
    expect(topicLock('tron', [], null)).not.toBe('');
    expect(topicLock('gia', [], null)).toBe('');
    expect(openTopics(pool, scope)).toEqual(TOPICS.map(t => t.id).filter(id => id !== 'tron'));
  });

  it('mỗi chủ đề ra 10 câu đúng loại, đáp án nằm trong lựa chọn', () => {
    const kinds = { tu: ['tu'], gia: ['gia-nghe', 'gia-doc'], 'dong-tu': ['dong-tu'], 'tro-tu': ['tro-tu'],
      'goi-mon': ['goi-mon', 'tinh-tien'], gio: ['gio-doc', 'gio-nghe', 'tuoi', 'dem'] };
    for (const [id, ks] of Object.entries(kinds)) for (let seed = 1; seed < 6; seed++) {
      const qs = quickQuestions(id, { pool, scope, n: 10, rng: seeded(seed) });
      expect(qs.length).toBeGreaterThanOrEqual(id === 'tu' ? 4 : 10);
      for (const q of qs) {
        expect(ks).toContain(q.kind);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(new Set(q.options).size).toBe(q.options.length);
      }
    }
  });

  it('Gọi món: câu nghe gọi món luôn đi liền câu tính tiền', () => {
    for (const id of ['goi-mon', 'tron']) for (let seed = 1; seed < 20; seed++) {
      const qs = quickQuestions(id, { pool, scope, rank: 3, rng: seeded(seed) });
      qs.forEach((q, i) => { if (q.kind === 'goi-mon') expect(qs[i + 1]?.kind).toBe('tinh-tien'); });
      qs.forEach((q, i) => { if (q.kind === 'tinh-tien') expect(qs[i - 1]?.kind).toBe('goi-mon'); });
    }
  });

  it('Trộn: chỉ lấy chủ đề đã mở, có nhiều chủ đề', () => {
    const early = { native: false, clock: false, roles: [], forms: [], types: [] };
    for (let seed = 1; seed < 10; seed++) {
      const qs = quickQuestions('tron', { pool, scope: early, rng: seeded(seed) });
      expect(qs.length).toBe(10);
      expect(new Set(qs.map(q => q.kind.replace(/-.*/, '')))).toEqual(new Set(['tu', 'gia']));
      const mixed = quickQuestions('tron', { pool, scope, rng: seeded(seed) });
      expect(mixed.length).toBeGreaterThanOrEqual(10);
      expect(mixed.length).toBeLessThanOrEqual(11);
      expect(new Set(mixed.map(q => q.kind)).size).toBeGreaterThanOrEqual(4);
    }
  });
});

describe('nghe chép', () => {
  const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

  it('chỉ lấy âm tiết, bỏ khoảng trắng và dấu câu', () => {
    expect(syllables('학교에 가요.')).toEqual(['학', '교', '에', '가', '요']);
    expect(dictatable('학교에 가요.')).toBe(true);
    expect(dictatable('물')).toBe(false);
    expect(dictatable('N + 이에요')).toBe(false);
  });

  it('so khớp từng âm tiết', () => {
    const ok = compare('학교에 가요.', '학교에 가요');
    expect(ok).toMatchObject({ exact: true, spacing: false, score: 1 });
    expect(compare('학교에 가요.', '학교에가요')).toMatchObject({ exact: true, spacing: true });
    const r = compare('학교에 가요', '학고에 가요');
    expect(r.exact).toBe(false);
    expect(r.ans.map(x => x.ok)).toEqual([true, false, true, true, true]);
    expect(r.typed.map(x => x.ok)).toEqual([true, false, true, true, true]);
    expect(r.score).toBeCloseTo(0.8);
    const miss = compare('안녕하세요', '안녕세요');
    expect(miss.ans.filter(x => !x.ok).map(x => x.ch)).toEqual(['하']);
    expect(compare('안녕하세요', '').score).toBe(0);
    expect(dictationPoints(ok)).toBe(20);
    expect(dictationPoints(r)).toBe(8);
  });

  it('dictationItems: không trùng, chỉ câu chép được, có cả câu dài', () => {
    const pool = ['물', '학교', '친구', '사과', '커피', '우유', '병원', '저는 학생이에요.', '밥을 먹어요.', '어디에 가요?', 'N + 이에요']
      .map((ko, i) => ({ ko, vi: `nghĩa ${i}` }));
    const qs = dictationItems(pool, 8, seeded(4));
    expect(qs).toHaveLength(8);
    expect(new Set(qs.map(q => q.ko)).size).toBe(8);
    expect(qs.every(q => dictatable(q.ko))).toBe(true);
    expect(qs.filter(q => syllables(q.ko).length >= 4).length).toBeGreaterThanOrEqual(3);
    expect(lockReason('nghe-chep', pool)).toBe('');
    expect(lockReason('nghe-chep', pool.slice(0, 3))).not.toBe('');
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

describe('báo lỗi, góp ý, mời cà phê', () => {
  it('link issue điền sẵn tiêu đề, nhãn và thông tin máy', () => {
    const u = new URL(issueUrl('bug', { version: '2026-12-23 · abc1234', standalone: true, width: 390, height: 844, ua: 'iPhone' }));
    expect(u.origin + u.pathname).toBe(`https://github.com/${REPO}/issues/new`);
    expect(u.searchParams.get('title')).toBe('[Lỗi] ');
    expect(u.searchParams.get('labels')).toBe('bug');
    const body = u.searchParams.get('body');
    expect(body).toContain('Các bước để gặp lại lỗi');
    expect(body).toContain('- Cách mở: App ở màn hình chính');
    expect(body).toContain('- Màn hình: 390×844');
    const idea = new URL(issueUrl('idea'));
    expect(idea.searchParams.get('labels')).toBe('enhancement');
    expect(idea.searchParams.get('title')).toBe('[Góp ý] ');
    expect(issueUrl('bug', { ua: 'x'.repeat(5000) }).length).toBeLessThan(4000);
  });
  it('thông tin máy bỏ dòng trống', () => {
    expect(deviceInfo({ standalone: false })).toBe('- Cách mở: Trình duyệt');
    expect(deviceInfo({})).toBe('');
  });
  it('chỉ hiện mời cà phê khi đã điền cách nhận', () => {
    expect(donateReady({ bank: { name: 'A', account: '', holder: 'B' } })).toBe(false);
    expect(donateReady({ bank: { name: 'A', account: '123', holder: 'B' } })).toBe(true);
    expect(donateReady({ bank: {}, link: 'https://example.com' })).toBe(true);
    expect(donateReady({ bank: {}, link: 'javascript:alert(1)' })).toBe(false);
    expect(safeLink('javascript:alert(1)')).toBe('');
    expect(fmtVnd(25000)).toBe('25.000đ');
    expect(TREATS.every(t => t.amount > 0 && t.line)).toBe(true);
  });
  it('Google Form: đọc link điền sẵn, dựng dữ liệu gửi', () => {
    const link = 'https://docs.google.com/forms/d/e/1FAIpQLSf_x-9/viewform?usp=pp_url&entry.11=B%C3%A1o+l%E1%BB%97i&entry.22=a&entry.33=b&entry.44=c';
    const cfg = fromPrefill(link);
    expect(cfg).toEqual({ action: 'https://docs.google.com/forms/d/e/1FAIpQLSf_x-9/formResponse',
      fields: { kind: 'entry.11', message: 'entry.22', contact: 'entry.33', device: 'entry.44' } });
    expect(formReady(cfg)).toBe(true);
    expect(fromPrefill('https://evil.example/forms/d/e/x/viewform?entry.1=a&entry.2=b')).toBeNull();
    expect(fromPrefill('khong phai link')).toBeNull();
    expect(formReady({ action: 'https://evil.example/formResponse', fields: { kind: 'entry.1', message: 'entry.2' } })).toBe(false);
    const body = formBody(cfg, { kind: 'idea', message: ' thêm game ', contact: '', device: '- Màn hình: 390×844' });
    expect(body.get('entry.11')).toBe('Góp ý');
    expect(body.get('entry.22')).toBe('thêm game');
    expect(body.has('entry.33')).toBe(false);
    expect(body.get('entry.44')).toBe('- Màn hình: 390×844');
    expect(formBody(cfg, { message: 'x'.repeat(9999) }).get('entry.22')).toHaveLength(MAX_MESSAGE);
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

describe('Seoul cuối tuần: chợ, rạp phim, lương tuần', async () => {
  const W = await import('../src/lib/world.js');
  const E = await import('../src/lib/weekend.js');
  const Town = await import('../src/lib/town.js');
  const items = [{ ko: '사과', vi: 'Táo', price: 1000 }, { ko: '귤', vi: 'Quýt', price: 500 }, { ko: '감자', vi: 'Khoai tây', price: 600 }];
  it('danh sách chợ cố định theo ngày: 2 món, 2–5 cái', () => {
    for (let d = 1; d <= 28; d++) {
      const date = `2026-02-${String(d).padStart(2, '0')}`, l = E.marketList(items, date);
      expect(E.marketList(items, date)).toEqual(l);
      expect(Object.keys(l).length).toBe(2);
      for (const n of Object.values(l)) { expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(5); }
    }
    expect(E.marketList([], '2026-02-01')).toEqual({});
  });
  it('đọc giỏ bằng số thuần Hàn, tính tiền, bớt giá, còn thiếu', () => {
    const c = { 사과: 3, 귤: 5 };
    expect(E.cartKo(c)).toBe('사과 세 개하고 귤 다섯 개');
    expect(E.cartKo({ 사과: 1 })).toBe('사과 한 개');
    expect(E.cartKo(c, true)).toBe('사과 삼 개하고 귤 오 개');
    expect(E.cartKo({})).toBe('');
    expect(E.cartVi(c, { 사과: 'Táo', 귤: 'Quýt' })).toBe('3 táo, 5 quýt');
    expect(E.cartTotal(items, { ...c, 'lạ': 2 })).toBe(5500);
    expect([100, 500, 5500, 12300].map(E.haggle)).toEqual([100, 400, 5000, 11100]);
    expect(E.cartMissing(c, { 사과: 1, 귤: 6 })).toEqual({ 사과: 2 });
    expect(E.addCart(c, { 귤: 1, 감자: 2 })).toEqual({ 사과: 3, 귤: 6, 감자: 2 });
  });
  it('suất chiếu: ba phim ba phòng khác nhau, suất kế tiếp, hết suất, ghế trong rạp', () => {
    const films = E.showTimes([{ ko: '가' }, { ko: '나' }, { ko: '다' }], '2026-12-26');
    expect(films.map(f => f.hall).sort()).toEqual([1, 2, 3]);
    for (const f of films) {
      expect(f.times.length).toBeGreaterThan(3);
      expect(E.nextShow(f, f.times[1] + 1)).toBe(f.times[2]);
      expect(E.nextShow(f, 22 * 60)).toBeNull();
      // Suất cuối vẫn xem xong trước nửa đêm.
      expect(f.times.at(-1) + E.FILM_LEN).toBeLessThan(Town.MIDNIGHT);
      const [r, n] = E.seatOf('2026-12-26', f.ko);
      expect(E.SEAT_ROWS).toContain(r);
      expect(n >= 1 && n <= E.SEAT_COLS).toBe(true);
    }
    expect([610, 720, 730, 13 * 60, 0].map(E.timeKo)).toEqual(['오전 열 시 십 분', '오후 열두 시', '오후 열두 시 십 분', '오후 한 시', '오전 열두 시']);
    expect(E.meetTimes(8 * 60)).toEqual(E.MEET);
    expect(E.meetTimes(13 * 60)).toEqual([15 * 60, 17 * 60]);
    expect(E.meetTimes(20 * 60)).toEqual([17 * 60]);
  });
  it('lương tuần: một lần mỗi cuối tuần, chỉ khi tuần đó có đi làm', () => {
    const w = (date, work) => ({ date, seen: work ? { 'di-lam': work } : {} });
    expect(W.weekPayDue(w('2026-12-25', '2026-12-25'), '2026-12-26')).toBe(true);
    expect(W.weekPayDue(w('2026-12-21', '2026-12-21'), '2026-12-27')).toBe(true); // mở lại vào Chủ nhật
    expect(W.weekPayDue(w('2026-12-26', '2026-12-25'), '2026-12-27')).toBe(false); // thứ 7 đã nhận
    expect(W.weekPayDue(w('2026-12-20', '2026-12-18'), '2026-12-26')).toBe(false); // tuần trước mới đi làm
    expect(W.weekPayDue(w('2026-12-25', null), '2026-12-26')).toBe(false);
    expect(W.weekPayDue(w('2026-12-27', '2026-12-25'), '2026-12-28')).toBe(false); // thứ 2
    expect(W.weekPayDue({}, '2026-12-26')).toBe(false);
    const s = W.startDay({ ...W.emptyWorld(), ...w('2026-12-25', '2026-12-25'), cash: {} }, '2026-12-26');
    expect(Town.cashTotal(s.cash)).toBe(45000);
    expect(Town.cashTotal(W.startDay({ ...s }, '2026-12-27').cash)).toBe(70000);
  });
  it('việc cuối tuần đều tùy chọn; đồ mua hộ bà Kim, hẹn Minji, xem phim', () => {
    const today = W.newToday('2026-12-26', ['우유']);
    const scenes = [{ id: 'tien-loi' }, { id: 'cho-mua', task: 'x', slot: 'sang' }, { id: 'mua-ve', task: 'x', slot: 'chieu' }, { id: 'sau-phim', task: 'y', slot: 'chieu', opt: true }];
    const open = { scenes, cho: { vi: '3 táo', nho: true, du: false }, phim: true, hen: '13:00' };
    const ids = o => W.dayTasks({ ...today, ...o }, open, true).map(t => t.id);
    expect(ids({})).toEqual(['mua', 'cho', 'gap-minji', 'xem-phim', 'ngu']);
    expect(W.dayTasks(today, open, true).filter(t => !t.opt).map(t => t.id)).toEqual(['ngu']);
    open.cho.du = true;
    expect(ids({ did: { 'gap-minji': true } })).toEqual(expect.arrayContaining(['cho-dua', 'sau-phim']));
  });
  it('vé, giỏ, giờ hẹn hỏng trong bản sao lưu thì bỏ', () => {
    const day = o => W.cleanWorld({ date: '2026-12-26', today: { ...W.newToday('2026-12-26'), ...o } }).today;
    const ve = { p: '고양이 탐정', t: 800, h: 2, r: '다', s: 4 };
    expect(day({ ve, cho: { 사과: 3, '<b>': 1, 귤: -1, 배: 1.5 }, hen: 780 })).toMatchObject({ ve, cho: { 사과: 3 }, hen: 780 });
    expect(day({ ve: { ...ve, r: '<b>' }, hen: 'x', da: [1] })).toMatchObject({ ve: null, hen: 0, da: {} });
  });
  it('nấu mì: đủ các bước, không bày sẵn đúng thứ tự', () => {
    for (let d = 1; d <= 28; d++) {
      const l = E.ramenOrder(`2026-02-${String(d).padStart(2, '0')}`);
      expect([...l].sort()).toEqual(E.RAMEN.map((_, i) => i));
      expect(l.every((x, i) => x === i)).toBe(false);
    }
  });
  it('kể lại cuối tuần theo việc đã làm thật, quá 3 ngày hay chưa làm gì thì nghỉ ở nhà', () => {
    const tell = (seen, date = '2026-12-28') => E.weekendStory(seen, date)['chuyện'];
    expect(tell({ 'xem-phim': '2026-12-26', 'an-mi': '2026-12-27' })).toBe('영화를 봤어요');
    expect(tell({ 'an-mi': '2026-12-27' })).toBe('한강에서 라면을 먹었어요');
    expect(tell({ 'cho-mua': '2026-12-26' }, '2026-12-30')).toBe('집에서 쉬었어요');
    expect(tell({})).toBe('집에서 쉬었어요');
    for (const seen of [{}, { 'xem-phim': '2026-12-27' }]) for (const k of Object.keys(E.weekendStory(seen, '2026-12-28'))) expect(W.FILLS).toContain(k);
  });
  it('cảnh theo thời tiết và chuyện mới đây', () => {
    const [sky, news] = W.parseScenes(`## Cảnh: a – A
Khung: Sáng · Nơi: pho · Người: minji · Thời tiết: trời quang, tuyết · Việc: x
## Cảnh: b – B
Khung: Sáng · Nơi: pho · Người: minji · Mới đây: xem-phim / a · Việc: y`);
    expect(sky.sky).toEqual(['quang', 'tuyet']);
    expect(['quang', 'mua', 'tuyet'].map(weather => W.sceneOpen(sky, { weather }))).toEqual([true, false, true]);
    const open = (seen, date) => W.sceneOpen(news, { seen, date });
    expect(open({ 'xem-phim': '2026-12-26' }, '2026-12-26')).toBe(false);
    expect(open({ 'xem-phim': '2026-12-26' }, '2026-12-28')).toBe(true);
    expect(open({ a: '2026-12-26' }, '2026-12-30')).toBe(false);
    // Đã nhắc rồi thì thôi (chơi lại cùng ngày vẫn gặp), tuần sau có chuyện mới thì nhắc tiếp.
    expect(open({ a: '2026-12-26', b: '2026-12-28' }, '2026-12-28')).toBe(true);
    expect(open({ a: '2026-12-26', b: '2026-12-28' }, '2026-12-29')).toBe(false);
    expect(open({ a: '2027-01-02', b: '2026-12-28' }, '2027-01-04')).toBe(true);
    // Mục Sắp mở: không báo chuyện mới đây, không coi thời tiết là khoá.
    expect(W.upcomingScenes([sky, news], ['a', 'b'], { weather: 'mua' })).toEqual([]);
    // Hai bản theo thời tiết của cùng một việc chỉ hiện một dòng Sắp mở.
    const [nang, mua] = ['nang', 'mua'].map(id => ({ ...sky, id, after: 48, task: 'Trả lời tin nhắn' }));
    expect(W.upcomingScenes([nang, mua], ['nang', 'mua'], { level: 'cap-1' }).map(s => s.id)).toEqual(['nang']);
    const bad = W.parseScenes('## Cảnh: c – C\nKhung: Sáng · Thời tiết: nắng · Mới đây: khong-co · Việc: z');
    const errs = W.checkScenes(bad, { places: new Set(), people: new Set() }).join();
    expect(errs).toContain('Thời tiết');
    expect(errs).toContain('khong-co');
    expect(Town.parseGoods('## Hàng: cho\n- 붕어빵 = Bánh cá · 2.000 · an-vat · tuyết').cho[0]).toMatchObject({ loan: false, snow: true });
  });
  it('bà Kim cuối tuần ở ngoài cả ngày tới 21:00, ngày thường theo giờ cũ', () => {
    const kim = Town.MAP.pho.spots.find(s => s.id === 'ba-kim');
    expect([Town.present(kim, 15 * 60), Town.present(kim, 15 * 60, true), Town.present(kim, 21 * 60, true)]).toEqual([false, true, false]);
  });
});

describe('onDay: cảnh theo ngày trong tuần', () => {
  it('ngày thường chỉ hiện ngày thường, cuối tuần chỉ cuối tuần, cả tuần lúc nào cũng hiện', async () => {
    const { onDay, talkScene } = await import('../src/lib/world.js');
    expect(onDay({ days: 'thuong' }, false)).toBe(true);
    expect(onDay({ days: 'thuong' }, true)).toBe(false);
    expect(onDay({ days: 'cuoi' }, true)).toBe(true);
    expect(onDay({ days: 'cuoi' }, false)).toBe(false);
    expect(onDay({ days: 'ca' }, true)).toBe(true);
    const sc = { id: 'a', lv: 1, after: 0, days: 'thuong', slot: 'sang', need: null };
    const ctx = { level: 'cap-2', isDone: () => true, rel: {} };
    expect(talkScene([sc], ['a'], { ...ctx, weekend: true }, {}, 'sang')).toBe(null);
    expect(talkScene([sc], ['a'], { ...ctx, weekend: false }, {}, 'sang')).toBe(sc);
  });
});

describe('Seoul Đợt 2: cờ sự kiện, cảnh một lần, việc tùy chọn, lời chào nhớ chuyện cũ', async () => {
  const W = await import('../src/lib/world.js');
  const md = `## Cảnh: di-dao – Đi dạo
Khung: Sáng · Nơi: cong-vien · Người: minji · Mở sau: 0 · Ngày: cuối tuần · Tùy chọn: có · Việc: Đi dạo
> minji: 안녕하세요. = Chào.
+ 안녕하세요. = Chào.
- 안녕. = Chào. | 반말

## Cảnh: nhac-lai – Nhắc lại
Khung: Trưa · Nơi: cong-ty · Người: minji · Mở sau: 0 · Cần cờ: di-dao · Một lần: có · Việc: Nhắc lại
> minji: 좋았어요. = Vui thật.
+ 저도요. = Tôi cũng vậy.
- 싫어요. = Không thích. | lạnh lùng

## Lời chào: minji
- 화이팅! = Cố lên!
- 좋은 아침이에요. = Chào buổi sáng.
- di-dao: 주말 재미있었어요! = Cuối tuần vui ghê!
- giup-nhom: 어제 고마웠어요. = Hôm qua cảm ơn nhé.
`;
  const sc = W.parseScenes(md);
  const ctx = { level: 'cap-2', isDone: () => true, rel: {} };
  it('đọc Cần cờ, Một lần, Tùy chọn; kiểm tra cờ lạ', () => {
    expect(sc[0]).toMatchObject({ opt: true, once: false, req: '' });
    expect(sc[1]).toMatchObject({ req: 'di-dao', once: true, opt: false });
    const known = { places: new Set(['cong-vien', 'cong-ty']), people: new Set(['minji']) };
    expect(W.checkScenes(sc, known)).toEqual([]);
    expect(W.checkScenes([{ ...sc[1], req: 'khong-co' }], known).join()).toMatch(/Cần cờ lạ/);
    expect(W.checkScenes([{ ...sc[1], once: '?' }, sc[0]], known).join()).toMatch(/Một lần/);
  });
  it('thời tiết: cố định theo ngày, đúng mùa, lời chào theo thời tiết', () => {
    const count = { quang: 0, mua: 0, tuyet: 0 };
    for (let i = 0; i < 730; i++) {
      const d = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10), w = W.weatherOf(d);
      expect(W.weatherOf(d)).toBe(w);
      if (w === 'tuyet') expect(W.seasonOf(d)).toBe('winter');
      if (w === 'mua') expect(W.seasonOf(d)).not.toBe('winter');
      count[w]++;
    }
    expect(count.quang).toBeGreaterThan(400);
    expect(Math.min(count.mua, count.tuyet)).toBeGreaterThan(30);
    const lines = [{ flag: 'mua', ko: '비가 와요', vi: 'Mưa' }, { flag: 'quang', ko: '맑아요', vi: 'Quang' }];
    expect(W.greetFor(lines, {}, '2026-04-01', '', 'mua').ko).toBe('비가 와요');
    expect(W.greetFor(lines, {}, '2026-04-01', '', 'tuyet')).toBeNull();
  });
  it('Cần cờ mở sau sự kiện, Một lần đóng sau khi chơi', () => {
    expect(W.sceneOpen(sc[1], { ...ctx, seen: {} })).toBe(false);
    expect(W.sceneLock(sc[1], { ...ctx, seen: {} })).toBe('Chưa tới lúc.');
    expect(W.sceneOpen(sc[1], { ...ctx, seen: { 'di-dao': '2026-03-07' } })).toBe(true);
    expect(W.sceneOpen(sc[1], { ...ctx, seen: { 'di-dao': '2026-03-07', 'nhac-lai': '2026-03-09' } })).toBe(false);
    expect(W.upcomingScenes(sc, ['di-dao', 'nhac-lai'], { level: 'cap-1', isDone: () => false })).toEqual([]);
  });
  it('finishScene ghi ngày vào seen; markSeen; flagsOf thêm dung-gio-3 khi đúng giờ 3 ngày liền', () => {
    const w = W.finishScene(W.emptyWorld(), sc[0], { first: 1, total: 1, rel: {}, date: '2026-03-07' });
    expect(w.seen).toEqual({ 'di-dao': '2026-03-07' });
    expect(W.markSeen(w, 'giup-nhom', '2026-03-10').seen).toEqual({ 'di-dao': '2026-03-07', 'giup-nhom': '2026-03-10' });
    expect(W.flagsOf({ ...w, ontime: 2 })['dung-gio-3']).toBeUndefined();
    expect(W.flagsOf({ ...w, ontime: 3, date: '2026-03-10' })['dung-gio-3']).toBe('2026-03-10');
  });
  it('endMorning đếm chuỗi đúng giờ, đi muộn về 0, chỉ tính lần đầu trong ngày', () => {
    let w = { ...W.emptyWorld(), date: '2026-03-02' };
    w = W.endMorning(w, false);
    expect(w.ontime).toBe(1);
    expect(W.endMorning(w, true).ontime).toBe(1);
    w = W.endMorning({ ...w, date: '2026-03-03' }, false);
    expect(w.ontime).toBe(2);
    expect(W.endMorning({ ...w, date: '2026-03-04' }, true).ontime).toBe(0);
  });
  it('dayTasks đánh dấu việc tùy chọn (cảnh opt, cà phê)', () => {
    const today = { list: [], did: { cafe: true }, end: false };
    const t = W.dayTasks(today, { scenes: [{ id: 'ca-phe' }, { id: 'di-dao', task: 'Đi dạo', slot: 'sang', opt: true }, { id: 'x', task: 'Việc chính', slot: 'sang' }] }, true);
    expect(t.find(x => x.id === 'cafe')).toMatchObject({ opt: true, done: true });
    expect(t.find(x => x.id === 'di-dao').opt).toBe(true);
    expect(t.find(x => x.id === 'x').opt).toBe(false);
  });
  it('lời chào: nhớ sự kiện trong 3 ngày, sự kiện mới nhất trước, không thì chào thường theo ngày', () => {
    const g = W.parseGreets(md);
    expect(g.minji).toHaveLength(4);
    expect(W.checkGreets(g, sc, new Set(['minji']))).toEqual([]);
    expect(W.checkGreets({ minji: [{ flag: 'la', ko: '네', vi: 'Vâng' }] }, sc, new Set(['minji'])).length).toBe(2);
    const seen = { 'di-dao': '2026-03-07', 'giup-nhom': '2026-03-08' };
    expect(W.greetFor(g.minji, seen, '2026-03-09').ko).toBe('어제 고마웠어요.');
    expect(W.greetFor(g.minji, { 'di-dao': '2026-03-07' }, '2026-03-09').ko).toBe('주말 재미있었어요!');
    const later = W.greetFor(g.minji, seen, '2026-03-20');
    expect(later.flag).toBe('');
    expect(W.greetFor(g.minji, {}, '2026-03-20')).toEqual(later);
    expect(W.greetFor([], {}, '2026-03-20')).toBeNull();
  });
  it('cleanWorld giữ seen (ngày hợp lệ) và ontime', () => {
    const c = W.cleanWorld({ seen: { 'di-dao': '2026-03-07', 'X!': '2026-03-07', b: 5 }, ontime: 4 });
    expect(c.seen).toEqual({ 'di-dao': '2026-03-07' });
    expect(c.ontime).toBe(4);
    expect(W.cleanWorld({}).ontime).toBe(0);
  });
});
