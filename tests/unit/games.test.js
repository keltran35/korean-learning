import { describe, it, expect } from 'vitest';
import { syllables, dictatable, compare, dictationPoints } from '../../src/lib/games/dictation.js';
import {
  GAMES, cleanPool, choiceQuestions, matchTiles, sentenceQuestions, sameOrder, priceQuestions, confusable,
  dailyGame, lockReason, playableGames, dictationItems, clockQuestions, numberScope, particleGame,
} from '../../src/lib/games/games.js';
import { TOPICS, topicLock, openTopics, quickQuestions } from '../../src/lib/games/quick.js';
import { night, shopOf, orderKo, orderVi, totalOf, MENU } from '../../src/lib/games/restaurant.js';
import {
  comboPoints, matchScore, recordPlay, emptyGameStore, cleanGameStore, rankOf, buyFreeze, FREEZE_PRICE,
  FREEZE_MAX, migrateBest,
} from '../../src/lib/games/score.js';
import { verbScope } from '../../src/lib/korean/conjugate.js';
import { sino, fmtWon, native, clockKo } from '../../src/lib/korean/numbers.js';
import { particle, particleRoles, ROLES, TEMPLATES } from '../../src/lib/korean/particles.js';
import { dueToday } from '../../src/lib/progress/srs.js';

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
