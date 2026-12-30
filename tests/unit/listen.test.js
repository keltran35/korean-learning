import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

// Bộ nhận giọng nói giả: mỗi máy báo kết quả một kiểu, test tự bắn sự kiện.
let rec, startError;
class FakeRec {
  constructor() { rec = this; this.aborted = false; }
  start() { if (startError) throw startError; }
  stop() {}
  abort() { this.aborted = true; }
}
const seg = (final, ...alts) => Object.assign(alts.map(transcript => ({ transcript })), { isFinal: final });
const send = (...results) => rec.onresult({ results });

describe('nghe một câu qua micro', () => {
  let listen;
  beforeEach(async () => {
    vi.useFakeTimers();
    vi.resetModules();
    startError = null;
    vi.stubGlobal('window', { webkitSpeechRecognition: FakeRec });
    ({ listen } = await import('../../src/ui/listen.js'));
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('máy báo xong câu: trả các cách nghe, tốt nhất trước', async () => {
    const h = listen();
    send(seg(true, '안녕하세요', '안녕 하세요'));
    rec.onend();
    expect(await h.done).toEqual(['안녕하세요', '안녕 하세요']);
  });
  it('máy chỉ có chữ tạm mà không báo xong câu (Safari): vẫn dùng chữ đã nghe', async () => {
    const h = listen();
    send(seg(false, '물 주세요'));
    rec.onend();
    expect(await h.done).toEqual(['물 주세요']);
  });
  it('nói ngắt quãng thành nhiều đoạn: ghép đủ các đoạn', async () => {
    const h = listen();
    send(seg(true, '저는 학생이고'), seg(true, '서울에 살아요', '서울에 사라요'));
    rec.onend();
    expect(await h.done).toEqual(['저는 학생이고 서울에 살아요', '저는 학생이고 서울에 사라요']);
  });
  it('máy lặp lại đoạn trước trong đoạn sau (Android): không nhân đôi chữ', async () => {
    const h = listen();
    send(seg(true, '저는'), seg(true, '저는 학생이에요'));
    rec.onend();
    expect(await h.done).toEqual(['저는 학생이에요']);
  });
  it('lỗi sau khi đã nghe được thì giữ chữ đã nghe; bị dừng không phải lỗi', async () => {
    const h = listen();
    send(seg(false, '네'));
    rec.onerror({ error: 'network' });
    expect(await h.done).toEqual(['네']);
    const h2 = listen();
    rec.onerror({ error: 'aborted' });
    expect(await h2.done).toEqual([]);
  });
  it('chưa cho phép micro: lời nhắn tiếng Việt', async () => {
    const h = listen();
    rec.onerror({ error: 'not-allowed' });
    await expect(h.done).rejects.toThrow('Chưa cho phép dùng micro');
  });
  it('không mở được micro thì báo lỗi qua done, không ném ra ngoài', async () => {
    startError = new Error('InvalidStateError');
    await expect(listen().done).rejects.toThrow('Chưa mở được micro');
  });
  it('bấm dừng mà máy không báo kết thúc: tự xong, tắt micro', async () => {
    const h = listen();
    send(seg(false, '감사합니다'));
    h.stop();
    vi.advanceTimersByTime(2000);
    expect(await h.done).toEqual(['감사합니다']);
    expect(rec.aborted).toBe(true);
  });
  it('app mở từ màn hình chính iPhone, iPad: không dùng micro của trình duyệt mà dùng bàn phím', async () => {
    const on = async navigator => { vi.resetModules(); vi.stubGlobal('navigator', navigator); const m = await import('../../src/ui/listen.js'); return [m.canListen(), m.canDictate()]; };
    expect(await on({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X)', standalone: true })).toEqual([false, true]);
    expect(await on({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', maxTouchPoints: 5, standalone: true })).toEqual([false, true]);
    expect(await on({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X)', standalone: false })).toEqual([true, true]);
    expect(await on({ userAgent: 'Mozilla/5.0 (Linux; Android 15) Chrome/140' })).toEqual([true, true]);
    expect(await on({ userAgent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/140', maxTouchPoints: 0 })).toEqual([true, false]);
    vi.stubGlobal('window', {});
    expect(await on({ userAgent: 'Mozilla/5.0 (Windows NT 10.0) Firefox/140' })).toEqual([false, false]);
  });
  it('máy im lặng mãi không báo gì: tự xong sau tối đa 20 giây', async () => {
    const h = listen();
    vi.advanceTimersByTime(20000);
    expect(await h.done).toEqual([]);
  });
});
