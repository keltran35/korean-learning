// Đọc giáo trình Markdown thành dữ liệu: giai đoạn, buổi học, tài liệu tham khảo.
import { S } from '../korean/strokes.js';
import { hangulRun } from '../korean/hangul.js';
import { DEFAULT_LEVEL, SKILLS, SKILL_KEYS, dayId, lessonId } from './levels.js';

/** 5 phần của một buổi 30 phút: [tên, số phút]. */
export const PLAN = [['Ôn bài cũ', 5], ['Bài giảng', 10], ['Bài tập', 7], ['Phản xạ', 6], ['Flashcard', 2]];

/**
 * - `## Tuần …: Tên` mở một giai đoạn, `### Ngày N – Tên` (hoặc `Ngày N–M`) mở một buổi.
 * - Dòng `Kỹ năng: A, B` ngay dưới tiêu đề buổi → `d.skills` (không hiện trong bài).
 * - `## Kỹ năng: Nghe` mở một nhóm bài đào sâu (`tracks`), `### Bài N – Tên` mở một bài;
 *   dòng `Sau ngày: 21` ngay dưới tiêu đề bài → bài được xếp sau buổi chính Ngày 21.
 * - Mọi `## …` khác là một mục tài liệu tham khảo.
 * `level` là mã cấp của giáo trình đang đọc; mỗi buổi có `d.id = 'cap-1:15'`, bài đào sâu 'cap-1:nghe-3'.
 */
export function parse(md, level = DEFAULT_LEVEL) {
  const phases = [], refs = [], days = [], tracks = [];
  let phase = null, track = null, cur = null, m;
  for (const ln of md.replace(/\r/g, '').split('\n')) {
    if (/^# /.test(ln)) continue;
    if ((m = ln.match(/^## (.*)/))) {
      const t = m[1].trim();
      track = null;
      if (/^Tuần \d/.test(t)) {
        const [wk, ...name] = t.split(': ');
        phase = { wk, name: name.join(': '), intro: [], days: [] };
        phases.push(phase); cur = phase.intro;
      } else if ((m = t.match(/^Kỹ năng:\s*(.+)$/)) && SKILLS.includes(m[1].trim())) {
        const skill = m[1].trim();
        track = { skill, key: SKILL_KEYS[skill], intro: [], lessons: [] };
        tracks.push(track); phase = null; cur = track.intro;
      } else {
        const r = { id: refs.length, title: t, md: [] };
        refs.push(r); phase = null; cur = r.md;
      }
      continue;
    }
    if (track && (m = ln.match(/^### Bài (\d+) – (.*)/))) {
      const n = +m[1], { skill, key } = track;
      const l = { n, end: n, title: m[2].trim(), md: [], level, id: lessonId(level, skill, n), skills: [skill],
        skill, track: key, label: `${skill} · Bài ${n}`, after: null, phase: { wk: 'Đào sâu', name: skill } };
      track.lessons.push(l); cur = l.md; continue;
    }
    const lesson = track?.lessons.at(-1);
    if (lesson && cur === lesson.md && !cur.some(l => l.trim()) && (m = ln.match(/^Sau ngày:\s*(\d+)\s*$/))) {
      lesson.after = +m[1];
      lesson.week = Math.min(12, Math.ceil(lesson.after / 7));
      continue;
    }
    if (phase && (m = ln.match(/^### Ngày (\d+)(?:[–-](\d+))? – (.*)/))) {
      const d = { n: +m[1], end: m[2] ? +m[2] : +m[1], title: m[3].trim(), md: [], phase, level, id: dayId(level, +m[1]), skills: [] };
      d.label = m[2] ? `Ngày ${m[1]}–${m[2]}` : `Ngày ${m[1]}`;
      phase.days.push(d); days.push(d); cur = d.md; continue;
    }
    const last = days.at(-1);
    if (last && cur === last.md && !cur.some(l => l.trim()) && (m = ln.match(/^Kỹ năng:\s*(.+)/))) {
      last.skills = m[1].split(',').map(s => s.trim()).filter(Boolean);
      continue;
    }
    if (cur) cur.push(ln);
  }
  phases.forEach(p => (p.intro = p.intro.join('\n').trim()));
  refs.forEach(r => (r.md = r.md.join('\n').trim()));
  days.forEach(d => (d.md = d.md.join('\n').trim()));
  tracks.forEach(t => {
    t.intro = t.intro.join('\n').trim();
    t.lessons.forEach(l => (l.md = l.md.join('\n').trim()));
  });
  return { phases, refs, days, tracks };
}

/** Tuần của buổi học; bài đào sâu thuộc tuần của buổi chính đứng trước nó. */
export const weekOf = d => d.week ?? Math.min(12, Math.ceil(d.n / 7));

/** Bỏ phần phiên âm trong ngoặc vuông, vd. \[한구거\]. */
export const stripBrackets = md => md.replace(/\\?\[[^\]]*?\\?\]/g, ' ');

/**
 * Chia nội dung một buổi theo phần:
 * đoạn mở đầu bằng **Bài tập / Áp dụng / Bài kiểm tra** → Bài tập,
 * **Phản xạ** → Phản xạ, còn lại → Bài giảng.
 * Danh sách/bảng/trích dẫn/đoạn nghe 🔊 ngay sau một đoạn bài tập thuộc về bài tập đó.
 */
export function splitDay(md) {
  const lec = [], ex = [], rf = [];
  let mode = null;
  for (const b of md.split(/\n{2,}/)) {
    const t = b.trim();
    if (!t) continue;
    if (/^\*\*(Bài tập|Áp dụng|Bài kiểm tra)/.test(t)) { mode = 'ex'; ex.push(b); continue; }
    if (/^\*\*Phản xạ/.test(t)) { mode = 'rf'; rf.push(b); continue; }
    if (mode && /^(\s*[-*] |\d+\. |\||>|🔊)/.test(t)) { (mode === 'ex' ? ex : rf).push(b); continue; }
    mode = null; lec.push(b);
  }
  return { lec: lec.join('\n\n'), ex: ex.join('\n\n'), rf: rf.join('\n\n') };
}

// Mã bài tập: '3.2' ở buổi chính, '<Kỹ năng> N' ở bài đào sâu (vd. 'Nghe 3').
const EX_ID = `\\d+\\.\\d+|(?:${SKILLS.join('|')}) \\d+`;

/** Mã các bài tập có đánh số trong đoạn Markdown: `**Bài tập 3.2:**` → '3.2', `**Bài tập Nghe 3:**` → 'Nghe 3'. */
export const exerciseIds = md =>
  md.split(/\n{2,}/).map(b => b.trim().match(new RegExp(`^\\*\\*(?:Bài tập|Bài kiểm tra) (${EX_ID})(?=[\\s:*(])`))).filter(Boolean).map(m => m[1]);

/** Bảng đáp án → { '3.2': 'nội dung đáp án' }. Chỉ lấy dòng có cột đầu là mã bài dạng số.số. */
export function answersOf(md) {
  const out = {};
  for (const ln of md.split('\n')) {
    if (!ln.startsWith('|')) continue;
    const [k, ...rest] = ln.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map(c => c.trim());
    if (new RegExp(`^(?:${EX_ID})$`).test(k)) out[k] = rest.join(' · ');
  }
  return out;
}

/** Các cặp `chữ Hàn (nghĩa tiếng Việt)` trong bài → dùng làm thẻ ôn và thẻ phản xạ. */
export function pairsOf(md) {
  const t = stripBrackets(md).replace(/\*\*/g, '');
  const re = /([가-힣][가-힣 ?.!,~]*[가-힣?.!]|[가-힣])\s*\(([^)\n]{1,50})\)/g;
  const out = [], seen = new Set();
  let m;
  while ((m = re.exec(t))) {
    const ko = m[1].trim(), vi = m[2].trim();
    // Bỏ mẫu câu có chỗ trống: "\_\_에서 왔습니다 (…)", "(으)로", "아/어서 (Vì \_\_ nên…)" không phải một từ để ôn.
    if (/[_)]$|아\/$/.test(t.slice(Math.max(0, m.index - 2), m.index)) || vi.includes('\\_')) continue;
    if (!/[a-zà-ỹ]/i.test(vi) || seen.has(ko)) continue;
    seen.add(ko); out.push({ ko, vi });
  }
  return out;
}

/** Thẻ ôn (SRS) của một buổi: các cặp chữ Hàn – nghĩa, tối đa 30 (bài nhiều từ nhất hiện có 25) để bộ thẻ không phình quá nhanh. */
export const cardsOf = md => pairsOf(md).slice(0, 30);

/** Các cụm chữ Hàn trong bài (khi bài không có cặp nghĩa). */
export const phrasesOf = md => [...new Set(stripBrackets(md).match(hangulRun()) || [])].slice(0, 24).map(ko => ({ ko }));

/** Chữ cái và từ để luyện viết trong một buổi. */
export function itemsFor(day) {
  const txt = stripBrackets(day.md);
  const jamo = [...new Set(txt.match(/[ㄱ-ㅣ]/g) || [])].filter(c => S[c]);
  const words = [...new Set((txt.match(/[가-힣]+/g) || []).filter(w => w.length <= 4))].slice(0, 30);
  return { jamo, words };
}
