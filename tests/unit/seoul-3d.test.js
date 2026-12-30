import { describe, expect, it } from 'vitest';
import { MAP } from '../../src/seoul/lib/map.js';
import { has3d, KINDS_3D } from '../../src/seoul/3d/stage.js';
import { lightAt } from '../../src/seoul/3d/light.js';

describe('Seoul 3D', () => {
  it('nơi đã dựng 3D có đủ cách dựng cho mọi đồ vật trên bản đồ', () => {
    const places = Object.keys(MAP).filter(has3d);
    expect(places.sort()).toEqual(['benh-vien', 'ca-phe', 'cho', 'cong-ty', 'cong-vien', 'ga', 'ngan-hang', 'nha-dat', 'pho', 'pho-cty', 'phong-gan', 'phong-re', 'quan-an', 'rap-phim', 'song-han', 'tien-loi']);
    for (const loc of places) for (const p of MAP[loc].props) expect(KINDS_3D, `${loc}: ${p.kind}`).toContain(p.kind);
  });
  it('nơi lạ thì không nhận là 3D', () => {
    expect(has3d('khong-co')).toBe(false);
    expect(has3d('toString')).toBe(false);
  });
  it('ánh sáng: trưa sáng, đêm bật đèn, không có mốc nào hỏng', () => {
    expect(lightAt(12 * 60).night).toBe(0);
    expect(lightAt(21 * 60).night).toBe(1);
    expect(lightAt(12 * 60).sunPower).toBeGreaterThan(lightAt(21 * 60).sunPower);
    // Trời mưa thì nắng yếu hơn, đèn đường sáng sớm hơn.
    expect(lightAt(12 * 60, 'mua').sunPower).toBeLessThan(lightAt(12 * 60).sunPower);
    expect(lightAt(12 * 60, 'mua').night).toBeGreaterThan(0);
    for (let t = 0; t <= 1500; t += 10) {
      const l = lightAt(t, ['quang', 'mua', 'tuyet'][(t / 10) % 3]);
      for (const v of [l.sunPower, l.skyPower, l.night, l.sun.r, l.sky.g, l.ground.b]) expect(Number.isFinite(v), `phút ${t}`).toBe(true);
      expect(l.night).toBeGreaterThanOrEqual(0);
      expect(l.night).toBeLessThanOrEqual(1);
    }
  });
});
