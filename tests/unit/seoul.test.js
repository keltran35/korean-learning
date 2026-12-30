import { describe, it, expect } from 'vitest';
import { addPoints } from '../../src/lib/games/score.js';
import { W, E, Town } from '../helpers/seoul.js';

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
    expect(Town.cameraAt(1170, 590, pho)).toEqual([pho.w - 360, 300]);
    // Màn điện thoại cao: chừa thanh trên/dưới; phòng nhỏ hơn phần còn thấy thì đặt giữa.
    const tall = { w: 360, h: 700, top: 50, bottom: 170 };
    expect(Town.cameraAt(90, 380, Town.MAP['tien-loi'], tall)).toEqual([0, -80]);
    expect(Town.cameraAt(125, 216, pho, tall)).toEqual([0, -50]);
    expect(Town.cameraAt(1100, 590, pho, tall)).toEqual([pho.w - 360, 70]);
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

describe('Seoul cuối tuần: chợ, rạp phim, lương tuần', () => {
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
    const { onDay, talkScene } = W;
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

describe('Seoul Đợt 2: cờ sự kiện, cảnh một lần, việc tùy chọn, lời chào nhớ chuyện cũ', () => {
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

describe('nhà mới ở Mùa 2', () => {
  const moved = { 'truyen2-chuyen-nha': '2026-03-07' }, gan = { ...moved, 'chon-gan': '2026-03-05' }, re = { ...moved, 'chon-re': '2026-03-05' };
  it('homeOf: chỉ đổi nhà sau khi đã dọn, theo phòng đã chọn', () => {
    expect(Town.homeOf()).toBe('nha');
    expect(Town.homeOf({ 'chon-gan': '2026-03-05' })).toBe('nha');
    expect(Town.homeOf(moved)).toBe('nha');
    expect(Town.homeOf(gan)).toBe('phong-gan');
    expect(Town.homeOf(re)).toBe('phong-re');
  });
  it('ngày mới bắt đầu trước cửa nhà đang ở', () => {
    const at = seen => { const { loc, x, y } = W.startDay({ ...W.emptyWorld(), date: '2026-03-07', seen }, '2026-03-09', []).today; return [loc, x, y]; };
    const door = to => ['pho', ...Town.MAP.pho.spots.find(s => s.kind === 'door' && s.to === to).at];
    expect(at({})).toEqual(['pho', ...Town.MAP.pho.start]);
    expect(at(gan)).toEqual(door('phong-gan'));
    expect(at(re)).toEqual(door('phong-re'));
  });
  it('mỗi phòng thuê có giường và cửa trên phố; `khi` chỉ gồm cảnh có thật trong người đó hoặc cảnh tân gia', () => {
    for (const id of Object.keys(Town.ROOMS)) {
      expect(Town.MAP[id].spots.some(s => s.kind === 'bed'), id).toBe(true);
      for (const s of Town.MAP[id].spots.filter(x => x.kind === 'npc')) for (const sc of s.scenes) expect(s.khi, `${id} ${s.id}`).toContain(sc);
    }
  });
  it('chỉ đường tới cảnh trong phòng mình', () => {
    expect(W.whenText({ slot: 'toi', place: 'nha-moi', days: 'ca-tuan', id: 'x' })).toBe('Buổi tối ở nhà mới của bạn, ngày nào cũng được');
  });
});
