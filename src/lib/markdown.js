// Trình chuyển Markdown tối giản, chỉ hỗ trợ đúng những gì giáo trình dùng:
// tiêu đề ##–####, đoạn văn, danh sách, bảng, trích dẫn, **đậm**, ~~gạch bỏ~~, `code`, [link](https://...), [link](#màn-hình) trong app.
import { esc } from './util.js';

export function inl(s) {
  return esc(s.replace(/\\([\[\]\\*_`|().!#+-])/g, '$1'))
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/~~(.+?)~~/g, '<s>$1</s>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
    .replace(/\[([^\]]+)\]\((#[a-z0-9-]+)\)/g, '<a href="$2">$1</a>');
}

const BLOCK_START = /^(#{2,4} |\||>|\s*[-*] |\d+\. )/;
const cells = row => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim());

export function md2html(md) {
  const L = md.split('\n');
  let o = '', i = 0, m;
  while (i < L.length) {
    const l = L[i];
    if (!l.trim()) { i++; continue; }

    if ((m = l.match(/^(#{2,4}) (.*)/))) {
      const n = Math.min(4, m[1].length + 1);
      o += `<h${n}>${inl(m[2])}</h${n}>`; i++; continue;
    }
    if (/^\|/.test(l)) {
      const rows = [];
      while (i < L.length && /^\|/.test(L[i])) rows.push(L[i++]);
      const head = cells(rows[0]), body = rows.slice(2).map(cells);
      o += `<div class="scroll"><table><thead><tr>${head.map(c => `<th>${inl(c)}</th>`).join('')}</tr></thead>` +
        `<tbody>${body.map(r => `<tr>${r.map(c => `<td>${inl(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      continue;
    }
    if (/^>/.test(l)) {
      const b = [];
      while (i < L.length && /^>/.test(L[i])) b.push(L[i++].replace(/^> ?/, ''));
      o += `<blockquote>${md2html(b.join('\n'))}</blockquote>`; continue;
    }
    if (/^\s*[-*] /.test(l) || /^\d+\. /.test(l)) {
      // Danh sách, có thể có một cấp con: dòng thụt vào "  - " nằm dưới mục ngay trước nó.
      const ordered = /^\d+\. /.test(l), item = ordered ? /^\d+\. / : /^[-*] /;
      const b = [];
      while (i < L.length) {
        if (item.test(L[i]) || (!b.length && /^\s+[-*] /.test(L[i]))) b.push({ t: L[i++].replace(/^\s*(?:[-*]|\d+\.) /, ''), sub: [] });
        else if (/^\s+[-*] /.test(L[i]) && b.length) b.at(-1).sub.push(L[i++].replace(/^\s+[-*] /, ''));
        else break;
      }
      const tag = ordered ? 'ol' : 'ul';
      o += `<${tag}>${b.map(x => `<li>${inl(x.t)}${x.sub.length ? `<ul>${x.sub.map(s => `<li>${inl(s)}</li>`).join('')}</ul>` : ''}</li>`).join('')}</${tag}>`;
      continue;
    }
    const p = [];
    while (i < L.length && L[i].trim() && !BLOCK_START.test(L[i])) p.push(L[i++]);
    o += `<p>${p.map(inl).join('<br>')}</p>`;
  }
  return o;
}
