import { describe, it, expect } from 'vitest';
import { pickVoice, chunks } from '../../src/lib/korean/voice.js';

const v = (name, lang = 'ko-KR', localService = true) => ({ name, lang, localService });

describe('giọng đọc', () => {
  it('chọn giọng nghe rõ: Yuna thay vì giọng hiệu ứng đứng trước, bản nâng cao thay vì bản thường', () => {
    expect(pickVoice([v('Eddy (한국어(대한민국))'), v('Grandma (Korean (South Korea))'), v('Yuna')]).name).toBe('Yuna');
    expect(pickVoice([v('Yuna'), v('Yuna (Enhanced)')]).name).toBe('Yuna (Enhanced)');
    expect(pickVoice([v('Microsoft Heami - Korean (Korean)'), v('Google 한국의', 'ko-KR', false)]).name).toBe('Google 한국의');
  });
  it('mất mạng thì dùng giọng trong máy', () => {
    expect(pickVoice([v('Google 한국의', 'ko-KR', false), v('Microsoft Heami')], false).name).toBe('Microsoft Heami');
  });
  it('nhận mã ko_KR của Android, bỏ tiếng khác (kể cả kok), không có thì null; chỉ có giọng hiệu ứng thì vẫn dùng', () => {
    expect(pickVoice([v('Konkani', 'kok-IN'), v('Korean', 'ko_KR')]).name).toBe('Korean');
    expect(pickVoice([v('Konkani', 'kok-IN'), v('Linh', 'vi-VN')])).toBeNull();
    expect(pickVoice([v('Eddy')]).name).toBe('Eddy');
  });
  it('chia lời dài ở cuối câu, không mất chữ', () => {
    expect(chunks('네, 안녕하세요.')).toEqual(['네, 안녕하세요.']);
    expect(chunks('')).toEqual([]);
    expect(chunks('가나다. 라마바. 사아자', 7)).toEqual(['가나다.', '라마바.', '사아자']);
    const long = '오늘은 날씨가 좋아서 친구와 함께 공원에 갔습니다, 그리고 점심을 먹었습니다. '.repeat(4).trim();
    const out = chunks(long);
    expect(out.every(c => c.length <= 71)).toBe(true);
    expect(out.join(' ')).toBe(long);
    expect(chunks('가'.repeat(150)).join('')).toBe('가'.repeat(150));
  });
});
