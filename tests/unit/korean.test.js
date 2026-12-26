import { describe, it, expect } from 'vitest';
import { verbQuestions } from '../../src/lib/games/games.js';
import { topicLock, openTopics } from '../../src/lib/games/quick.js';
import { VERBS, FORMS, typeOf, conjugate, mistakes, variants, verbScope, split, join } from '../../src/lib/korean/conjugate.js';
import { spoken, syllable } from '../../src/lib/korean/hangul.js';
import { S, JAMO, strokeLength } from '../../src/lib/korean/strokes.js';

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
