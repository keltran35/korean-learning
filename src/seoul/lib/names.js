// Tên nhân vật và các chỗ điền {tên}, {giá}… trong câu thoại.

// ---- Tên nhân vật

/** Âm tiết cuối có patchim không (để chọn 이에요/예요). */
export const hasFinal = word => {
  const c = String(word).trim().slice(-1).charCodeAt(0) - 0xac00;
  return c >= 0 && c < 11172 && c % 28 !== 0;
};

/** Tên tiếng Hàn hợp lệ: 1–4 âm tiết Hangul. Trả về tên đã cắt khoảng trắng, hoặc '' nếu không hợp lệ. */
export const cleanName = s => (/^[가-힣]{1,4}$/.test(String(s ?? '').trim()) ? String(s).trim() : '');

/** Tên tiếng Việt để hiện: tối đa 20 ký tự, bỏ ký tự điều khiển; '' nếu rỗng. */
export const cleanViName = s => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 20);

/** Tên gợi ý cho người Việt (phiên âm thường dùng). */
export const NAMES = [['Lan', '란'], ['Mai', '마이'], ['Hoa', '호아'], ['Linh', '린'], ['Hà', '하'], ['An', '안'], ['Nam', '남'], ['Minh', '민']];

/** Giá trị cho các chỗ điền về tên. */
export function nameFills(ko, vi) {
  const f = hasFinal(ko);
  return { 'tên': ko, 'tên-vi': vi, 'tên+이에요': ko + (f ? '이에요' : '예요'), 'tên+이야': ko + (f ? '이야' : '야') };
}

/** Thay các chỗ điền {…} trong một câu; chỗ không có giá trị giữ nguyên. */
export const fillText = (t, vals) => (typeof t === 'string' ? t.replace(/\{([^{}]+)\}/g, (all, k) => (k in vals ? String(vals[k]) : all)) : t);

/** Bản sao của cảnh với các chỗ điền đã thay (fillText). Không sửa cảnh gốc. */
export function fillScene(scene, vals) {
  const f = t => fillText(t, vals);
  return {
    ...scene,
    steps: scene.steps.map(st => ({
      ...st,
      ...(st.ko !== undefined && { ko: f(st.ko), vi: f(st.vi) }),
      ...(st.text !== undefined && { text: f(st.text) }),
      ...(st.replies && { replies: st.replies.map(r => ({ ...r, ko: f(r.ko), vi: f(r.vi), note: f(r.note) })) }),
      ...(st.picks && { picks: st.picks.map(p => ({ ...p, ko: f(p.ko), vi: f(p.vi) })) }),
      ...(st.accept && { accept: st.accept.map(f) }),
    })),
  };
}
