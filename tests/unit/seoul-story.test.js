import { describe, it, expect } from 'vitest';
import { W, Town } from '../helpers/seoul.js';

const md = `## Chương: 1 – Mở đầu

Lời mở.

Kết: Hết một.

## Cảnh: a – A
Khung: Sáng · Nơi: pho · Người: ba-kim · Chương: 1 · Mở sau: 33 · Cần cờ: chao · Ngày: cả tuần · Việc: Nghe bà kể
Nhật ký: Đã nghe bà kể.
> ba-kim: 어때요? = Sao?
? chon-x: 가요. = Đi.
? chon-y: 있어요. = Ở lại.
> ba-kim: 네? = Dạ?
+ 네. = Vâng.
- 아니요. = Không. | sai

## Cảnh: b – B
Khung: Sáng · Nơi: pho · Người: ba-kim · Chương: 1 · Mở sau: 33 · Cần cờ: chon-x · Việc: Nhánh X
Nhật ký: X.
> ba-kim: 네? = Dạ?
+ 네. = Vâng.
- 아니요. = Không. | sai

## Cảnh: c – C
Khung: Sáng · Nơi: pho · Người: ba-kim · Chương: 1 · Mở sau: 33 · Cần cờ: chon-y · Việc: Nhánh Y
Nhật ký: Y.
> ba-kim: 네? = Dạ?
+ 네. = Vâng.
- 아니요. = Không. | sai

## Chương: 2 – Tiếp theo
Lời hai.
Kết: Hết hai.

## Cảnh: d – D
Khung: Tối · Nơi: pho · Người: ba-kim · Chương: 2 · Mở sau: 33 · Cần thân: ba-kim 2 · Ngày: cả tuần · Việc: Ăn tối
Nhật ký: D.
> ba-kim: 네? = Dạ?
+ 네. = Vâng.
- 아니요. = Không. | sai

## Cảnh: chao – Chào
Khung: Sáng · Nơi: pho · Người: ba-kim · Mở sau: 18 · Việc: Chào bà Kim
> ba-kim: 네? = Dạ?
+ 네. = Vâng.
- 아니요. = Không. | sai
`;
const sc = W.parseScenes(md), ch = W.parseChapters(md);
const known = { places: new Set(['pho']), people: new Set(['ba-kim']) };
const isDone = () => true;

describe('Seoul: cốt truyện và Sổ hành trình', () => {
  it('đọc chương, nhật ký, rẽ nhánh; báo lỗi sai định dạng', () => {
    expect(ch).toEqual([{ n: 1, name: 'Mở đầu', intro: 'Lời mở.', outro: 'Hết một.' }, { n: 2, name: 'Tiếp theo', intro: 'Lời hai.', outro: 'Hết hai.' }]);
    expect(sc[0]).toMatchObject({ chapter: 1, once: true, opt: true, diary: 'Đã nghe bà kể.' });
    expect(sc[0].steps[0].picks).toEqual([{ code: 'chon-x', ko: '가요.', vi: 'Đi.' }, { code: 'chon-y', ko: '있어요.', vi: 'Ở lại.' }]);
    expect(W.checkScenes(sc, known)).toEqual([]);
    const bad = W.checkScenes(W.parseScenes(md.replace('Nhật ký: X.', '').replace('? chon-y: 있어요. = Ở lại.\n', '').replace('chon-x: 가', 'x: 가')), known).join('\n');
    for (const want of ['thiếu dòng Nhật ký', 'từ 2 dòng', 'phải bắt đầu bằng chon-']) expect(bad).toContain(want);
  });

  it('mở lần lượt, mỗi ngày một chuyện, bỏ nhánh không chọn', () => {
    const seen = { chao: '2026-06-30' };
    const open = (id, date, rel = {}) => W.sceneOpen(sc.find(s => s.id === id), { isDone, rel, seen, date, story: W.storyNext(sc, seen, date) });
    expect([open('a', '2026-07-01'), open('d', '2026-07-01', { 'ba-kim': 5 })]).toEqual([true, false]);
    expect(W.sceneOpen(sc[0], { isDone, seen, date: '2026-07-01' })).toBe(false);
    Object.assign(seen, W.finishScene({ seen }, sc[0], { first: 1, total: 1, date: '2026-07-01', picks: ['chon-y'] }).seen);
    expect(seen['chon-y']).toBe('2026-07-01');
    expect([open('b', '2026-07-01'), open('c', '2026-07-01')]).toEqual([false, false]);
    expect([open('b', '2026-07-02'), open('c', '2026-07-02')]).toEqual([false, true]);
    expect(W.storyBook(ch, sc, seen).map(c => [c.state, c.done, c.total])).toEqual([['dang', 1, 2], ['khoa', 0, 1]]);
    seen.c = '2026-07-02';
    expect(W.storyBook(ch, sc, seen).map(c => c.state)).toEqual(['xong', 'dang']);
    expect([open('d', '2026-07-03', { 'ba-kim': 1 }), open('d', '2026-07-03', { 'ba-kim': 2 })]).toEqual([false, true]);
    seen.d = '2026-07-03';
    expect([W.storyNext(sc, seen, '2026-07-04'), W.storyHint(sc, { isDone, seen, date: '2026-07-04' })]).toEqual(['', '']);
    expect(W.storyBook(ch, sc, {}).map(c => c.total)).toEqual([2, 1]);
  });

  it('chỉ đường: cấp học, buổi, cờ, độ thân, hôm nay đã có chuyện, giờ gặp', () => {
    const hint = o => W.storyHint(sc, { isDone, date: '2026-07-02', ...o }, () => 'Bà Kim');
    expect(hint({ level: 'cap-0' })).toContain('Sơ cấp 1 tới buổi 33');
    expect(hint({ isDone: () => false })).toContain('buổi 33');
    expect(hint({})).toBe('Trước hết: chào bà Kim.');
    expect(hint({ seen: { chao: '2026-07-01' } })).toBe('Nghe bà kể. Buổi sáng ở Khu phố, ngày nào cũng được.');
    const upToD = { chao: '2026-07-01', a: '2026-07-01', 'chon-x': '2026-07-01', b: '2026-07-01' };
    expect(hint({ seen: upToD })).toBe('Cần thân hơn với Bà Kim: ❤️ 0/2.');
    expect(hint({ seen: { ...upToD, b: '2026-07-02' }, rel: { 'ba-kim': 3 } })).toContain('Mai');
    // Giờ gặp lấy từ bản đồ thật.
    expect(W.whenText({ id: 'truyen-bua-toi', slot: 'toi', place: 'pho', days: 'ca' })).toBe('Buổi tối ở Khu phố, ngày thường tới 18:30, cuối tuần tới 21:00');
  });

  it('người quen, nơi đã đến, từ quanh mình; lần đầu không bị ghi đè', () => {
    expect(W.friendsOf(sc, { rel: { minji: 3, 'ba-kim': 1 }, seen: { a: '2026-07-01', chao: '2026-07-01' } }))
      .toEqual([{ who: 'minji', rel: 3, talks: 0 }, { who: 'ba-kim', rel: 1, talks: 2 }]);
    let w = W.keepFirst(W.emptyWorld(), 'noi', 'cho', '2026-07-01');
    expect(W.keepFirst(w, 'noi', 'cho', '2026-07-05')).toBe(w);
    const places = W.placesOf(sc, { noi: w.noi, seen: { a: '2026-06-01' } });
    expect(places.length).toBe(Object.keys(Town.MAP).length);
    expect(places.filter(p => p.date).map(p => [p.id, p.date])).toEqual([['pho', '2026-06-01'], ['cho', '2026-07-01']]);
    w = W.keepFirst(W.keepFirst(w, 'tu', '나무', '2026-07-01'), 'tu', '교통카드 충전기', '2026-07-02');
    expect(W.wordsOf(w)).toEqual([{ ko: '교통카드 충전기', vi: 'máy nạp thẻ giao thông', date: '2026-07-02' }, { ko: '나무', vi: 'cái cây', date: '2026-07-01' }]);
    expect(W.WORDS_TOTAL).toBeGreaterThan(50);
    expect(W.cleanWorld({ ...w, noi: { ...w.noi, la: '2026-07-01', ga: 'x' }, tu: { ...w.tu, abc: '2026-07-01' } })).toMatchObject({ noi: w.noi, tu: w.tu });
    // Mọi tên đồ vật đều sống sót qua sao lưu.
    const all = Object.fromEntries(Object.values(Town.THINGS).map(([ko]) => [ko, '2026-07-01']));
    expect(W.cleanWorld({ tu: all }).tu).toEqual(all);
  });
});
