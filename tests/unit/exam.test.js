import { describe, it, expect } from 'vitest';
import { EXAMS, byKind, checkExam, cleanExams, clockOf, examById, gradeOf, nextPart, pagesOf, parseExam, scoreExam, startExam, submitExam, LOG_MAX } from '../../src/lib/course/exam.js';

const md = `## Đề mẫu
## Phần: Nghe
### [1~1] 고르십시오. = Chọn câu đáp.
**Câu 1:**
🔊 남자: 네?
🔊 여자: 아니요.
① 가 ② 나 ③ 다 ④ 라
Đáp án: ② | vì thế
### [2~3] 답하십시오. = Nghe đoạn.
🔊 여러분, 안녕하십니까?
**Câu 2:** 무엇?
① 가 ② 나 ③ 다 ④ 라
Đáp án: ① | a
**Câu 3:** 왜?
① 가 ② 나 ③ 다 ④ 라
Đáp án: ④ | b
## Phần: Đọc
### [4~4] 읽으십시오. = Đọc.
**Câu 4:**
> 첫 줄
> 둘째 **줄**
① 가 ② 나 ③ 다 ④ 라
Đáp án: ③ | c
`;
const p = parseExam(md), exam = { count: { nghe: 3, doc: 1 } };

describe('thi thử TOPIK', () => {
  it('đọc đề: câu riêng, đoạn chung, người nói, đáp án', () => {
    expect(checkExam(p, exam)).toEqual([]);
    expect(p.nghe.map(g => g.shared)).toEqual([false, true]);
    expect(p.nghe[0].qs[0]).toMatchObject({ n: 1, audio: [{ who: '남자', ko: '네?' }, { who: '여자', ko: '아니요.' }], options: ['가', '나', '다', '라'], answer: 1, why: 'vì thế' });
    expect(p.nghe[1].audio).toEqual([{ who: '', ko: '여러분, 안녕하십니까?' }]);
    expect(p.doc[0].qs[0].text).toEqual(['첫 줄', '둘째 **줄**']);
    expect(pagesOf(p.nghe).map(x => [x.key, x.qs.length, x.audio.length])).toEqual([['1', 1, 2], ['2', 2, 1]]);
  });
  it('báo lỗi đề sai', () => {
    const e = checkExam(parseExam(md.replace('④ 라\nĐáp án: ② | vì thế', '').replace('**Câu 3:**', '**Câu 5:**').replace('> 첫 줄\n> 둘째 **줄**\n', '')), exam).join('\n');
    for (const want of ['Câu 1: cần đủ 4', 'Câu 1: thiếu đáp án', 'Câu 5: số câu', 'Nhóm [2~3]', 'Câu 4: thiếu đoạn đọc']) expect(e).toContain(want);
  });
  it('chấm điểm, ước lượng cấp, theo dạng', () => {
    const s = scoreExam(p, ['nghe', 'doc'], { 1: 1, 2: 0, 3: 0, 4: 2 });
    expect(s).toEqual({ nghe: { right: 2, total: 3, pts: 67 }, doc: { right: 1, total: 1, pts: 100 }, sum: 167, max: 200 });
    const [t1, t2] = EXAMS;
    expect([79, 80, 139, 140].map(sum => gradeOf(t1, { sum, max: 200 }))).toEqual(['Chưa đạt cấp', 'Cấp 1', 'Cấp 1', 'Cấp 2']);
    expect([79, 80, 100].map(sum => gradeOf(t2, { sum, max: 200 }))).toEqual(['Chưa đạt cấp', 'Cấp 3', 'Cấp 4']);
    expect(gradeOf(t1, scoreExam(p, ['doc'], {}))).toBe('');
    expect(byKind(p, ['nghe'], { 1: 1 }).map(k => [k.right, k.total])).toEqual([[1, 1], [0, 2]]);
    expect([clockOf(3600), clockOf(65.9), clockOf(0)]).toEqual(['60:00', '1:05', '0:00']);
  });
  it('làm bài: sang phần, nộp, làm sạch dữ liệu hỏng', () => {
    const e = examById('topik-1-de-1'), cur = { ...startExam(e, ['nghe', 'doc']), ans: { 1: 2 }, page: 9 };
    expect(cur.left).toBe(2400);
    const doc = nextPart(cur);
    expect(doc).toMatchObject({ part: 'doc', left: 3600, page: 0, ans: { 1: 2 } });
    expect(nextPart(doc)).toBe(null);
    let store = { cur: doc, log: [] };
    for (let i = 0; i < LOG_MAX + 3; i++) store = submitExam({ ...store, cur: doc }, '2026-07-01');
    expect([store.cur, store.log.length]).toEqual([null, LOG_MAX]);
    expect(cleanExams(store)).toEqual(store);
    expect(cleanExams([])).toBe(null);
    expect(cleanExams({ cur: { ...doc, left: 1e9, ans: { 1: 9, x: 1, 2: 3 }, plays: { 1: 50 } }, log: [{ id: 'la', date: '2026-07-01', parts: ['nghe'] }, null] }))
      .toEqual({ cur: { ...doc, left: 3600, ans: { 2: 3 }, plays: {} }, log: [] });
    expect(cleanExams({ cur: { ...doc, parts: ['nghe'] } }).cur).toBe(null);
  });
});
