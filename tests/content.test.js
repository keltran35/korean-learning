// Kiểm tra giáo trình trong content/. Chạy `npm test` trước khi gửi PR sửa nội dung.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { conjSegs, splitExercises } from '../src/lib/course/conj.js';
import { parse, splitDay, pairsOf, exerciseIds, answersOf, PLAN } from '../src/lib/course/course.js';
import { LEVELS, SKILLS, levelByDir } from '../src/lib/course/levels.js';
import { parseQuiz } from '../src/lib/course/quiz.js';
import { EXAMS, parseExam, checkExam } from '../src/lib/course/exam.js';
import { splitMcq, mcqKeys } from '../src/lib/course/mcq.js';
import { contentFiles, contentDir, levelDirs, loadDir } from './helpers/content.js';
import { parseScenes, checkScenes } from '../src/seoul/lib/scenes.js';
import { parseGreets, checkGreets } from '../src/seoul/lib/greets.js';
import { parseChapters, seasonNo, storyScenes, storyNext, storyBook } from '../src/seoul/lib/story.js';
import { parseGoods, checkGoods } from '../src/seoul/lib/goods.js';
import { MAP, PHONE, WEEKEND_PLACES } from '../src/seoul/lib/map.js';
import { PEOPLE } from '../src/seoul/art/people.js';
import { PLACES } from '../src/seoul/art/backdrops.js';

const shared = parse(loadDir('tai-lieu'));

describe('cấu trúc thư mục', () => {
  it('content/ chỉ chứa thư mục tai-lieu/, xep-lop/, huong-dan/, the-gioi/, thi-thu/ và thư mục của các cấp trong LEVELS', () => {
    const allowed = new Set(['tai-lieu', 'xep-lop', 'huong-dan', 'the-gioi', 'thi-thu', ...LEVELS.map(l => l.dir)]);
    const extra = readdirSync(contentDir).filter(f => !allowed.has(f) || !statSync(join(contentDir, f)).isDirectory());
    expect(extra, 'File để thẳng trong content/ sẽ không được app nạp').toEqual([]);
  });

  it('có ít nhất một cấp có nội dung', () => {
    expect(levelDirs().length).toBeGreaterThan(0);
  });

  it('tài liệu dùng chung không chứa buổi học', () => {
    expect(shared.days).toEqual([]);
  });

  it.each(contentFiles())('%s mở đầu bằng một tiêu đề ##', f => {
    const first = readFileSync(join(contentDir, f), 'utf8').split('\n').find(l => l.trim());
    expect(first).toMatch(/^## /);
  });
});

describe.each(levelDirs())('cấp %s', dir => {
  const level = levelByDir(dir);
  const course = parse(loadDir(dir), level.id);
  const refs = [...course.refs, ...shared.refs];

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

    it('số buổi bắt đầu từ 1, tăng dần, không trùng, không nhảy cóc', () => {
      let expected = 1;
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

    it('nhãn kỹ năng (nếu có) nằm trong danh sách SKILLS', () => {
      for (const d of course.days) for (const s of d.skills) expect(SKILLS, `${d.label}: "${s}"`).toContain(s);
    });

    it('bảng Markdown có số cột đều nhau', () => {
      for (const d of [...course.days, ...refs]) {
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
  });

  describe('bài đào sâu kỹ năng', () => {
    const last = course.days.at(-1);
    it.each(course.tracks.map(t => [t.skill, t]))('%s: bài đánh số từ 1, liên tục, có tên, nội dung và mốc "Sau ngày" hợp lệ', (_, t) => {
      expect(t.lessons.length).toBeGreaterThan(0);
      t.lessons.forEach((l, i) => {
        expect(l.n, l.label).toBe(i + 1);
        expect(l.title, l.label).toBeTruthy();
        expect(l.md.length, `${l.label} không có nội dung`).toBeGreaterThan(20);
        expect(l.after, `${l.label} thiếu dòng "Sau ngày: N"`).toBeGreaterThanOrEqual(1);
        expect(l.after, l.label).toBeLessThanOrEqual(last.end);
      });
      const afters = t.lessons.map(l => l.after);
      expect(afters, 'mốc "Sau ngày" phải tăng dần theo số bài').toEqual([...afters].sort((a, b) => a - b));
    });
    it('mỗi kỹ năng chỉ có một nhóm bài', () => {
      const skills = course.tracks.map(t => t.skill);
      expect(new Set(skills).size).toBe(skills.length);
    });
  });

  describe('bài tập và đáp án', () => {
    const answers = answersOf(course.refs.find(r => r.title.startsWith('Đáp án'))?.md || '');
    const lessons = course.tracks.flatMap(t => t.lessons);
    const ids = [...course.days, ...lessons].flatMap(d => exerciseIds(splitDay(d.md).ex).map(id => ({ id, d })));

    it('có mục Đáp án riêng của cấp', () => {
      expect(course.refs.some(r => r.title.startsWith('Đáp án'))).toBe(true);
    });

    it('buổi nào cũng có phần Bài tập (**Bài tập**, **Áp dụng** hoặc **Bài kiểm tra**)', () => {
      const missing = [...course.days, ...lessons].filter(d => !splitDay(d.md).ex).map(d => d.label);
      expect(missing).toEqual([]);
    });

    it('mã bài tập không trùng nhau', () => {
      const seen = new Map();
      for (const { id, d } of ids) {
        expect(seen.get(id), `Bài ${id} ở ${d.label} trùng với ${seen.get(id)}`).toBeUndefined();
        seen.set(id, d.label);
      }
    });

    it('bài tập có đánh số nào cũng có đáp án', () => {
      const missing = ids.filter(({ id }) => !answers[id]).map(({ id, d }) => `${id} (${d.label})`);
      expect(missing).toEqual([]);
    });

    it('dòng đáp án nào cũng trỏ tới một bài tập có thật', () => {
      const known = new Set(ids.map(x => x.id));
      expect(Object.keys(answers).filter(k => !known.has(k))).toEqual([]);
    });

    it('bài mở đầu bằng "Chia" hoặc "Đổi sang" nào cũng tách được để app chấm', () => {
      const bad = [];
      for (const d of [...course.days, ...lessons]) for (const md of splitExercises(splitDay(d.md).ex)) {
        const id = exerciseIds(md)[0];
        if (/^\*\*Bài tập [^*]+\*\* (Chia|Đổi sang) /.test(md.trim()) && !conjSegs(md, answers[id])) bad.push(`${id} (${d.label})`);
      }
      expect(bad).toEqual([]);
    });

    it('câu trắc nghiệm ①②③④ nào cũng tìm được đáp án trong mục Đáp án (để app tự chấm)', () => {
      const bad = [];
      for (const d of [...course.days, ...lessons]) {
        const ex = splitDay(d.md).ex;
        const { qs } = splitMcq(ex);
        if (!qs.length) continue;
        const ans = exerciseIds(ex).map(id => answers[id]).filter(Boolean).join(' · ');
        if (!mcqKeys(ans, qs)) bad.push(`${d.label}: ${qs.length} câu; ghi "Câu N: ②" cho từng câu trong đáp án`);
      }
      expect(bad).toEqual([]);
    });
  });

  describe('thẻ ôn', () => {
    it('đa số buổi học tạo được thẻ từ cặp "chữ Hàn (nghĩa)"', () => {
      const withPairs = course.days.filter(d => pairsOf(d.md).length > 0).length;
      expect(withPairs / course.days.length).toBeGreaterThan(0.5);
    });
  });
});

describe('bài test xếp lớp (content/xep-lop/xep-lop.md)', () => {
  const groups = parseQuiz(readFileSync(join(contentDir, 'xep-lop', 'xep-lop.md'), 'utf8'));
  const qs = groups.flatMap(g => g.questions);

  it('có ít nhất 2 nhóm, mỗi nhóm từ 3 câu, xếp theo thứ tự cấp, không trùng cấp', () => {
    expect(groups.length).toBeGreaterThanOrEqual(2);
    const order = groups.map(g => LEVELS.findIndex(l => l.id === g.level));
    expect(order.every(i => i >= 0), 'cấp trong (cap-N) phải có trong LEVELS').toBe(true);
    expect(order).toEqual([...new Set(order)].sort((a, b) => a - b));
    for (const g of groups) expect(g.questions.length, g.title).toBeGreaterThanOrEqual(3);
  });

  it('câu đánh số liên tục từ 1', () => {
    expect(qs.map(q => q.n)).toEqual(qs.map((_, i) => i + 1));
  });

  it('câu nào cũng có đề, 2–4 lựa chọn không trùng và đáp án hợp lệ', () => {
    for (const q of qs) {
      expect(q.q, `Câu ${q.n}`).toBeTruthy();
      expect(q.options.length, `Câu ${q.n}`).toBeGreaterThanOrEqual(2);
      expect(q.options.length, `Câu ${q.n}`).toBeLessThanOrEqual(4);
      expect(new Set(q.options).size, `Câu ${q.n} có lựa chọn trùng`).toBe(q.options.length);
      expect(q.answer, `Câu ${q.n}: Đáp án phải là số thứ tự một lựa chọn`).toBeGreaterThanOrEqual(0);
      expect(q.answer, `Câu ${q.n}`).toBeLessThan(q.options.length);
    }
  });

  it('câu nghe (🔊) có chữ Hàn để đọc', () => {
    for (const q of qs.filter(x => x.audio)) expect(q.audio, `Câu ${q.n}`).toMatch(/[가-힣]/);
  });
});

it('PLAN đủ 30 phút', () => {
  expect(PLAN.reduce((a, p) => a + p[1], 0)).toBe(30);
});

describe('game chia động từ mở đúng buổi', () => {
  // verbScope (src/lib/korean/conjugate.js) mở dạng chia theo số buổi của Sơ cấp 1; đổi thứ tự buổi thì sửa cả ở đó.
  const days = parse(loadDir('cap-1-so-cap-1'), 'cap-1').days;
  const title = n => days.find(d => d.n === n)?.title || '';
  it('buổi 29 dạy 아요/어요, buổi 33 dạy bất quy tắc ㅂ, buổi 51 dạy quá khứ', () => {
    expect(title(29)).toMatch(/아요 \/ 어요/);
    expect(days.find(d => d.n === 33)?.md).toMatch(/Bất quy tắc ㅂ/);
    expect(title(51)).toMatch(/Quá khứ/);
  });

  // ROLES (src/lib/korean/particles.js) và numberScope (src/lib/games/games.js) cũng gắn với số buổi Sơ cấp 1.
  it('buổi trợ từ, số thuần Hàn và giờ giấc đúng số buổi', () => {
    const want = { 17: /은 \/ 는/, 19: /이 \/ 가/, 24: /에 있어요/, 25: /의/, 32: /을 \/ 를/, 39: /랑/, 45: /Số thuần Hàn/, 46: /Giờ/, 48: /에/, 50: /에서/ };
    for (const [n, re] of Object.entries(want)) expect(title(+n)).toMatch(re);
  });
});

describe('đề thi thử', () => {
  const files = readdirSync(join(contentDir, 'thi-thu')).map(f => f.replace(/\.md$/, ''));
  it('mỗi file là một đề trong EXAMS', () => expect(files.sort()).toEqual(EXAMS.map(e => e.id).sort()));
  it.each(EXAMS)('$name: đủ câu, đủ đáp án, có đoạn nghe/đọc', e => {
    const p = parseExam(readFileSync(join(contentDir, 'thi-thu', `${e.id}.md`), 'utf8'));
    expect(checkExam(p, e)).toEqual([]);
    // Đáp án rải đều: không ký hiệu nào chiếm quá 35%.
    const keys = [...p.nghe, ...p.doc].flatMap(g => g.qs.map(q => q.answer));
    for (const k of [0, 1, 2, 3]) expect(keys.filter(x => x === k).length / keys.length, `đáp án ${k + 1}`).toBeLessThan(0.35);
  });
});

describe('một năm ở Seoul', () => {
  const scenes = parseScenes(loadDir('the-gioi'));
  it('cảnh đúng định dạng, có hình cho mọi nơi và nhân vật', () => {
    expect(scenes.length).toBeGreaterThan(0);
    expect(checkScenes(scenes, { places: new Set([...Object.keys(PLACES), ...Object.keys(MAP), 'nha-moi']), people: new Set(Object.keys(PEOPLE)) })).toEqual([]);
  });
  it('hàng đúng định dạng; cảnh mà khu phố dùng đều có', () => {
    const goods = parseGoods(loadDir('the-gioi'));
    expect(goods['tien-loi']?.length).toBeGreaterThanOrEqual(4);
    expect(goods['ca-phe']?.some(g => g.ko === '아이스 아메리카노')).toBe(true);
    expect(checkGoods(goods)).toEqual([]);
    // Mọi cảnh trên bản đồ đều có; người nói trong cảnh đúng là người đứng ở điểm đó; việc ở bàn có Kiểu; không cảnh nào bị bỏ quên.
    const placed = new Set();
    for (const m of Object.values(MAP)) for (const s of m.spots) {
      for (const id of [s.scene, ...(s.scenes || [])].filter(Boolean)) {
        const sc = scenes.find(x => x.id === id);
        expect(sc, id).toBeTruthy();
        placed.add(id);
        if (s.kind === 'npc') expect(sc.npc, id).toBe(s.who || s.id);
        if (s.kind === 'desk') expect(sc.kind, id).not.toBe('');
      }
    }
    for (const id of PHONE.scenes) { expect(scenes.find(x => x.id === id)?.kind, id).toBe('tin'); placed.add(id); }
    for (const s of scenes) expect(s.lv === 0 ? placed.has(s.alt) : placed.has(s.id), `${s.id} chưa có chỗ trên bản đồ`).toBe(true);
    for (const id of Object.keys(goods)) expect(MAP[id], id).toBeTruthy();
    // Lời chào: người có thật, cờ là mã cảnh hoặc sự kiện của code; ai có cảnh trên bản đồ cũng nên có câu chào.
    const greets = parseGreets(loadDir('the-gioi'));
    expect(checkGreets(greets, scenes, new Set(Object.keys(PEOPLE)))).toEqual([]);
    for (const who of ['ba-kim', 'minji', 'truong-phong']) expect(greets[who]?.length, who).toBeGreaterThan(2);
    // Cửa hàng tiện lợi, quán cà phê mở cả cuối tuần: cảnh của cửa phải ghi `Ngày: cả tuần`, không thì cuối tuần cửa đóng.
    for (const s of scenes.filter(x => ['tien-loi', 'ca-phe'].includes(x.place))) expect(s.days, s.id).toBe('ca');
    // Cảnh có trả tiền thì phải biết giá ({giá}, cảnh Nhập môn chưa học đọc số thì {giá-số}).
    for (const s of scenes) if (s.steps.some(st => st.act === 'tra-tien')) expect(JSON.stringify(s.steps), s.id).toContain(s.lv === 0 ? '{giá-số}' : '{giá}');
    // Chợ và rạp: đủ món tên từ mượn cho Nhập môn, giá phim giống bảng, cảnh chỉ diễn ra cuối tuần.
    expect(goods.cho.filter(g => g.loan && g.shelf !== 'an-vat').length).toBeGreaterThanOrEqual(4);
    expect(goods['rap-phim'].filter(g => g.shelf === 've').length).toBe(3);
    for (const s of scenes.filter(x => WEEKEND_PLACES.includes(x.place))) expect(s.days, s.id).toBe('cuoi');
    // Người học Nhập môn cần đủ món tên từ mượn để có danh sách mua.
    expect(goods['tien-loi'].filter(g => g.loan).length).toBeGreaterThanOrEqual(4);
  });
  it('cốt truyện: các chương liền nhau, đi hết được ở cả hai nhánh, buổi học không lùi', () => {
    const chapters = parseChapters(loadDir('the-gioi')), story = scenes.filter(s => s.chapter);
    expect(chapters.map(c => c.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    // Mùa 1 theo buổi Sơ cấp 1, Mùa 2 từ Sơ cấp 2 trở lên.
    for (const s of story) expect(s.lv > 1, s.id).toBe(seasonNo(s.chapter) === 2);
    for (const c of chapters) expect(c.intro && c.outro, c.name).toBeTruthy();
    expect(story.map(s => s.chapter)).toEqual([...story.map(s => s.chapter)].sort((a, b) => a - b));
    const at = story.map(s => s.lv * 1000 + s.after);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    // Mỗi lượt đi hết truyện chọn cùng một phía ở mọi ngã rẽ.
    const forks = story.flatMap(s => s.steps.filter(st => st.picks?.length).map(st => st.picks.map(p => p.code)));
    expect(forks).toEqual([['chon-o-lai', 'chon-theo-mo'], ['chon-bao-nghi', 'chon-di-lam'], ['chon-gan', 'chon-re'], ['chon-seoul', 'chon-ha-noi']]);
    const ends = [0, 1].map(side => {
      const seen = {}, order = [];
      for (let d = 1; d < 60; d++) {
        const date = `2026-0${1 + Math.floor(d / 28)}-${String(1 + (d % 28)).padStart(2, '0')}`, id = storyNext(scenes, seen, date);
        if (!id) break;
        const s = scenes.find(x => x.id === id);
        if (s.req?.startsWith('chon-')) expect(forks.map(f => f[side])).toContain(s.req);
        seen[id] = date; order.push(id);
        for (const st of s.steps) if (st.picks?.length) seen[st.picks[side].code] = date;
        expect(storyNext(scenes, seen, date)).toBe('');
      }
      expect(storyBook(chapters, scenes, seen).every(c => c.state === 'xong')).toBe(true);
      return order;
    });
    expect(ends[0].length).toBe(ends[1].length);
    expect(ends[0]).not.toEqual(ends[1]);
    expect(new Set(ends.flat()).size).toBe(story.length);
    expect(storyScenes(scenes, {}).length).toBe(story.length);
  });
  it('mỗi khung giờ có cảnh, cảnh mở theo buổi có thật của cấp đó', () => {
    for (const slot of ['sang', 'trua', 'chieu', 'toi']) expect(scenes.some(s => s.slot === slot), slot).toBe(true);
    const days = LEVELS.map(l => new Set(parse(loadDir(l.dir), l.id).days.map(d => d.n)));
    for (const s of scenes) expect(days[s.lv].has(s.after), `${s.id}: Mở sau ${s.after}`).toBe(true);
  });
});

describe('hướng dẫn sử dụng', () => {
  const guide = readFileSync(join(contentDir, 'huong-dan', 'huong-dan.md'), 'utf8');
  const tabs = [...readFileSync(join(contentDir, '..', 'index.html'), 'utf8').matchAll(/<\/svg>\s*([^<]+?)\s*</g)].map(m => m[1]);

  it('nhắc đủ các tab, các game và các phần của buổi học', async () => {
    const { GAMES } = await import('../src/lib/games/games.js');
    expect(tabs.length).toBe(5);
    for (const t of tabs) expect(guide, `thiếu tab ${t}`).toContain(`Tab ${t}`);
    for (const g of GAMES) expect(guide, `thiếu game ${g.name}`).toContain(g.name);
    const { TOPICS } = await import('../src/lib/games/quick.js');
    for (const t of TOPICS) expect(guide, `thiếu chủ đề Ôn nhanh ${t.name}`).toContain(t.name);
    for (const [name] of PLAN) expect(guide, `thiếu phần ${name}`).toContain(name);
  });

  it('cách chơi Một năm ở Seoul nằm ở file riêng, hướng dẫn chung và README có link tới', () => {
    const seoul = readFileSync(join(contentDir, 'huong-dan', 'seoul.md'), 'utf8'), refs = parse(seoul).refs;
    expect(refs.length).toBeGreaterThan(5);
    for (const r of refs) expect(r.md.length, r.title).toBeGreaterThan(40);
    expect(guide).toContain('(seoul.md)');
    expect(readFileSync(join(contentDir, '..', 'README.md'), 'utf8')).toContain('(content/huong-dan/seoul.md)');
    // Nơi cuối tuần nào cũng được nhắc tới.
    for (const id of WEEKEND_PLACES) expect(seoul.toLowerCase(), id).toContain(MAP[id].vi.toLowerCase());
  });

  it('không có buổi học, mục nào cũng có nội dung', () => {
    const g = parse(guide);
    expect(g.days).toEqual([]);
    expect(g.refs.length).toBeGreaterThan(8);
    for (const r of g.refs) expect(r.md.length, r.title).toBeGreaterThan(40);
  });
});
