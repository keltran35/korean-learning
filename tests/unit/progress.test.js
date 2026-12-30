import { describe, it, expect } from 'vitest';
import { makeBackup, checkBackup, toCode, fromCode, daysSinceBackup, fileName, KEYS } from '../../src/app/backup.js';
import { addDays, daysBetween, newCard, grade, nextLabel, addCards, queue, deckStats, newPerDay } from '../../src/lib/progress/srs.js';
import { add, streak, lastDays, prune, missedDays, applyFreezes } from '../../src/lib/progress/stats.js';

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
      day: 3, date: '2026-03-01', ended: '2026-03-01', seen: { 'di-dao-minji': '2026-02-28' }, ontime: 2, noi: { pho: '2026-12-20' }, tu: { '나무': '2026-12-21' }, rel: { minji: 2 }, m: { 'ca-phe': 1 }, plays: 7, name: '마이', vi: 'Mai', look: 'nu', cash: { 10000: 2, 500: 1 },
      today: { date: '2026-03-01', t: 480, loc: 'tien-loi', x: 200, y: 300, list: ['우유', '빵'], bag: ['우유'], cho: { 사과: 2 }, da: { 귤: 3 }, hen: 780, ve: { p: '우주 식당', t: 800, h: 2, r: '다', s: 4 }, did: { chao: true }, cup: 1, end: false, pts: 30 },
    },
    kh_thi: { cur: { id: 'topik-1-de-1', parts: ['nghe', 'doc'], part: 'doc', left: 1200, page: 3, ans: { 1: 0, 31: 2 }, plays: { 1: 2 } }, log: [{ id: 'topik-1-de-1', date: '2026-02-20', parts: ['doc'], ans: { 31: 0 } }] },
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
