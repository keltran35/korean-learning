// Chấm câu đọc to (src/lib/korean/speech-check.js).
import { describe, it, expect } from 'vitest';
import { checkSpeech, digitsToKo, jamo, speakPoints, tipFor } from '../../src/lib/korean/speech-check.js';
import { speakItems, lockReason } from '../../src/lib/games/games.js';

describe('đọc to', () => {
  it('đổi chữ số thành cách đọc theo đơn vị', () => {
    expect(digitsToKo('3시 30분이에요')).toBe('세시 삼십분이에요');
    expect(digitsToKo('5,000원')).toBe('오천원');
    expect(digitsToKo('커피 2 잔')).toBe('커피 두 잔');
    expect(digitsToKo('3개월, 10월')).toBe('삼개월, 십월');
    expect(digitsToKo('스물 20살')).toBe('스물 스무살');
  });
  it('khớp cả câu dù khác khoảng trắng, dấu câu, chữ số, ㅐ/ㅔ', () => {
    for (const [a, b] of [['지금 세 시예요.', '지금 3시예요'], ['네, 알겠어요.', '내 알겠어요'], ['얼마예요?', '얼마 예요']])
      expect(checkSpeech(a, [b])).toMatchObject({ exact: true, score: 1, tips: [] });
  });
  it('lấy cách nghe khớp nhất', () => {
    const r = checkSpeech('물 주세요', ['불 주세요', '물 주세요']);
    expect(r.exact).toBe(true);
    expect(r.heard).toBe('물 주세요');
  });
  it('chỉ ra âm tiết khác và mẹo', () => {
    const r = checkSpeech('팔이 아파요', ['발이 아파요']);
    expect(r.ans.map(x => x.ok)).toEqual([false, true, true, true, true]);
    expect(r.tips).toHaveLength(1);
    expect(r.tips[0]).toMatch(/^팔: ㅍ bật hơi mạnh.*ㅂ/);
    expect(r.exact).toBe(false);
  });
  it('thiếu, thừa âm tiết', () => {
    expect(checkSpeech('학교에 가요', ['학교 가요']).ans.map(x => x.ok)).toEqual([true, true, false, true, true]);
    const r = checkSpeech('학교 가요', ['우리 학교 가요']);
    expect(r.ans.every(x => x.ok)).toBe(true);
    expect(r.exact).toBe(false);
    expect(r.score).toBeLessThan(1);
  });
  it('không nghe được gì, hoặc máy ghi chữ Latinh', () => {
    expect(checkSpeech('물 주세요', [])).toMatchObject({ score: 0, exact: false });
    expect(checkSpeech('물 주세요', ['hello'])).toMatchObject({ score: 0, exact: false, heard: 'hello' });
  });
  it('mẹo theo phụ âm đầu, nguyên âm, patchim', () => {
    expect(jamo('값')).toEqual(['ㄱ', 'ㅏ', 'ㅄ']);
    expect(tipFor('서', '소')).toMatch(/ㅓ.*không tròn/);
    expect(tipFor('싸', '사')).toMatch(/ㅆ căng họng/);
    expect(tipFor('물', '무')).toMatch(/patchim ㄹ/);
    expect(tipFor('무', '문')).toMatch(/không có patchim/);
    expect(tipFor('가', '하')).toBe('');
    expect(tipFor('가', '')).toBe('');
  });
  it('điểm và câu để đọc', () => {
    expect([speakPoints({ exact: true, score: 1 }, 1), speakPoints({ exact: true, score: 1 }, 2), speakPoints({ exact: false, score: 0.8 }, 1)]).toEqual([20, 15, 8]);
    const pool = ['물', '학교', '안녕하세요', '감사합니다', '물 주세요', '어디에 가요?', '집에 가요'].map(ko => ({ ko, vi: ko }));
    expect(speakItems(pool, 8).map(c => c.ko).sort()).toEqual(['감사합니다', '물 주세요', '안녕하세요', '어디에 가요?', '집에 가요'].sort());
    expect(lockReason('doc-to', pool)).toBe('');
    expect(lockReason('doc-to', pool.slice(0, 4))).not.toBe('');
  });
});
