// Cấp độ học và kỹ năng. Mỗi cấp có một thư mục nội dung riêng: content/<dir>/.

/** Các cấp theo thứ tự từ dễ đến khó. Cấp chưa có thư mục nội dung hiện là "sắp có". */
export const LEVELS = [
  { id: 'cap-0', dir: 'cap-0-nhap-mon', name: 'Nhập môn', topik: 'Trước TOPIK', desc: 'Chưa biết chữ Hàn: học bảng chữ cái, ghép âm tiết, patchim.' },
  { id: 'cap-1', dir: 'cap-1-so-cap-1', name: 'Sơ cấp 1', topik: 'TOPIK I · cấp 1', desc: 'Đã đọc được chữ: phát âm chuẩn, ngữ pháp và giao tiếp cơ bản.' },
  { id: 'cap-2', dir: 'cap-2-so-cap-2', name: 'Sơ cấp 2', topik: 'TOPIK I · cấp 2', desc: 'Kính ngữ, định ngữ, nối câu nâng cao, đọc đoạn văn ngắn.' },
  { id: 'cap-3', dir: 'cap-3-trung-cap-1', name: 'Trung cấp 1', topik: 'TOPIK II · cấp 3', desc: 'Diễn đạt ý kiến, văn viết, nghe tin tức đơn giản.' },
  { id: 'cap-4', dir: 'cap-4-trung-cap-2', name: 'Trung cấp 2', topik: 'TOPIK II · cấp 4', desc: 'Lập luận, viết đoạn văn TOPIK II, đọc báo.' },
];

/** Cấp mặc định cho người học cũ (giáo trình trước khi chia cấp). */
export const DEFAULT_LEVEL = 'cap-1';

/** 7 kỹ năng có thể chọn để đào sâu. */
export const SKILLS = ['Phát âm', 'Từ vựng', 'Ngữ pháp', 'Nghe', 'Đọc', 'Nói', 'Viết'];

/** Mã kỹ năng dùng trong URL và mã buổi: 'Nghe' → 'nghe', 'Phát âm' → 'phat-am'. */
export const SKILL_KEYS = { 'Phát âm': 'phat-am', 'Từ vựng': 'tu-vung', 'Ngữ pháp': 'ngu-phap', Nghe: 'nghe', 'Đọc': 'doc', 'Nói': 'noi', 'Viết': 'viet' };
export const skillByKey = key => SKILLS.find(s => SKILL_KEYS[s] === key);

export const levelById = id => LEVELS.find(l => l.id === id);
export const levelByDir = dir => LEVELS.find(l => l.dir === dir);

/** Mã buổi học dùng để lưu tiến độ: 'cap-1:15'. */
export const dayId = (level, n) => `${level}:${n}`;

/** Mã bài đào sâu kỹ năng: 'cap-1:nghe-3'. */
export const lessonId = (level, skill, n) => `${level}:${SKILL_KEYS[skill]}-${n}`;

/** Đoạn dùng trong URL: 'cap-1-15' (#day-cap-1-15); bài đào sâu: 'cap-1-nghe-3'. */
export const daySlug = d => (d.track ? `${d.level}-${d.track}-${d.n}` : `${d.level}-${d.n}`);

/** Đọc lại đoạn URL thành { level, track, n }; dạng cũ chỉ có số ('15') thuộc cấp mặc định. */
export function parseSlug(s) {
  const m = String(s).match(/^(?:(cap-\d+)-)?(?:([a-z]+(?:-[a-z]+)*)-)?(\d+)$/);
  if (!m || (m[2] && !skillByKey(m[2]))) return null;
  return { level: m[1] || DEFAULT_LEVEL, track: m[2] || null, n: +m[3] };
}

/** Tiến độ cũ lưu số buổi (15) → mã mới ('cap-1:15'). Giá trị đã đúng dạng thì giữ nguyên. */
export const migrateDone = list =>
  [...new Set((Array.isArray(list) ? list : []).map(x => (typeof x === 'number' ? dayId(DEFAULT_LEVEL, x) : String(x))))];
