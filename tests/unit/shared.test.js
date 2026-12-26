import { describe, it, expect } from 'vitest';
import { md2html, inl } from '../../src/lib/markdown.js';
import { REPO, TREATS, donateReady, safeLink, fromPrefill, formReady, formBody, MAX_MESSAGE, fmtVnd, deviceInfo, issueUrl } from '../../src/lib/support.js';

describe('markdown', () => {
  it('thoát HTML', () => {
    expect(inl('<b>x</b>')).toBe('&lt;b&gt;x&lt;/b&gt;');
  });
  it('chỉ tạo link cho http(s)', () => {
    expect(inl('[a](https://x.vn)')).toContain('href="https://x.vn"');
    expect(inl('[a](javascript:alert(1))')).not.toContain('href');
  });
  it('bỏ dấu \\ trước ngoặc vuông', () => {
    expect(inl('\\[한구거\\]')).toBe('[한구거]');
  });
  it('~~gạch bỏ~~ cho cách viết sai', () => {
    expect(inl('không nói ~~못 바빠요~~')).toBe('không nói <s>못 바빠요</s>');
    expect(inl('~~<i>~~')).toBe('<s>&lt;i&gt;</s>');
  });
  it('vẽ bảng', () => {
    const h = md2html('| A | B |\n| --- | --- |\n| 1 | 2 |');
    expect(h).toContain('<th>A</th>');
    expect(h).toContain('<td>2</td>');
  });
  it('vẽ danh sách, trích dẫn, tiêu đề', () => {
    expect(md2html('- a\n- b')).toBe('<ul><li>a</li><li>b</li></ul>');
    expect(md2html('> x')).toBe('<blockquote><p>x</p></blockquote>');
    expect(md2html('### T')).toBe('<h4>T</h4>');
  });
  it('danh sách có một cấp con (dòng thụt vào "  - ")', () => {
    expect(md2html('**Bài 1:**\n- (1) Đổi:\n  - 가\n  - 나\n- (2) Viết')).toBe(
      '<p><strong>Bài 1:</strong></p><ul><li>(1) Đổi:<ul><li>가</li><li>나</li></ul></li><li>(2) Viết</li></ul>');
    expect(md2html('1. a\n   - x\n2. b')).toBe('<ol><li>a<ul><li>x</li></ul></li><li>b</li></ol>');
    expect(md2html('  - lẻ\n  - loi')).toBe('<ul><li>lẻ<ul><li>loi</li></ul></li></ul>');
    expect(md2html('1. a\n- b')).toBe('<ol><li>a</li></ol><ul><li>b</li></ul>');
  });
});

describe('báo lỗi, góp ý, mời cà phê', () => {
  it('link issue điền sẵn tiêu đề, nhãn và thông tin máy', () => {
    const u = new URL(issueUrl('bug', { version: '2026-12-23 · abc1234', standalone: true, width: 390, height: 844, ua: 'iPhone' }));
    expect(u.origin + u.pathname).toBe(`https://github.com/${REPO}/issues/new`);
    expect(u.searchParams.get('title')).toBe('[Lỗi] ');
    expect(u.searchParams.get('labels')).toBe('bug');
    const body = u.searchParams.get('body');
    expect(body).toContain('Các bước để gặp lại lỗi');
    expect(body).toContain('- Cách mở: App ở màn hình chính');
    expect(body).toContain('- Màn hình: 390×844');
    const idea = new URL(issueUrl('idea'));
    expect(idea.searchParams.get('labels')).toBe('enhancement');
    expect(idea.searchParams.get('title')).toBe('[Góp ý] ');
    expect(issueUrl('bug', { ua: 'x'.repeat(5000) }).length).toBeLessThan(4000);
  });
  it('thông tin máy bỏ dòng trống', () => {
    expect(deviceInfo({ standalone: false })).toBe('- Cách mở: Trình duyệt');
    expect(deviceInfo({})).toBe('');
  });
  it('chỉ hiện mời cà phê khi đã điền cách nhận', () => {
    expect(donateReady({ bank: { name: 'A', account: '', holder: 'B' } })).toBe(false);
    expect(donateReady({ bank: { name: 'A', account: '123', holder: 'B' } })).toBe(true);
    expect(donateReady({ bank: {}, link: 'https://example.com' })).toBe(true);
    expect(donateReady({ bank: {}, link: 'javascript:alert(1)' })).toBe(false);
    expect(safeLink('javascript:alert(1)')).toBe('');
    expect(fmtVnd(25000)).toBe('25.000đ');
    expect(TREATS.every(t => t.amount > 0 && t.line)).toBe(true);
  });
  it('Google Form: đọc link điền sẵn, dựng dữ liệu gửi', () => {
    const link = 'https://docs.google.com/forms/d/e/1FAIpQLSf_x-9/viewform?usp=pp_url&entry.11=B%C3%A1o+l%E1%BB%97i&entry.22=a&entry.33=b&entry.44=c';
    const cfg = fromPrefill(link);
    expect(cfg).toEqual({ action: 'https://docs.google.com/forms/d/e/1FAIpQLSf_x-9/formResponse',
      fields: { kind: 'entry.11', message: 'entry.22', contact: 'entry.33', device: 'entry.44' } });
    expect(formReady(cfg)).toBe(true);
    expect(fromPrefill('https://evil.example/forms/d/e/x/viewform?entry.1=a&entry.2=b')).toBeNull();
    expect(fromPrefill('khong phai link')).toBeNull();
    expect(formReady({ action: 'https://evil.example/formResponse', fields: { kind: 'entry.1', message: 'entry.2' } })).toBe(false);
    const body = formBody(cfg, { kind: 'idea', message: ' thêm game ', contact: '', device: '- Màn hình: 390×844' });
    expect(body.get('entry.11')).toBe('Góp ý');
    expect(body.get('entry.22')).toBe('thêm game');
    expect(body.has('entry.33')).toBe(false);
    expect(body.get('entry.44')).toBe('- Màn hình: 390×844');
    expect(formBody(cfg, { message: 'x'.repeat(9999) }).get('entry.22')).toHaveLength(MAX_MESSAGE);
  });
});
