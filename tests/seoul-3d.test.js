import { describe, expect, it } from 'vitest';
import { MAP } from '../src/lib/town.js';
import { has3d, KINDS_3D, lightAt } from '../src/ui/seoul-3d.js';

describe('Seoul 3D', () => {
  it('nơi đã dựng 3D có đủ cách dựng cho mọi đồ vật trên bản đồ', () => {
    const places = Object.keys(MAP).filter(has3d);
    expect(places.sort()).toEqual(['ca-phe', 'cong-ty', 'ga', 'pho', 'pho-cty', 'quan-an', 'tien-loi']);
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
    for (let t = 0; t <= 1500; t += 10) {
      const l = lightAt(t);
      for (const v of [l.sunPower, l.skyPower, l.night, l.sun.r, l.sky.g, l.ground.b]) expect(Number.isFinite(v), `phút ${t}`).toBe(true);
      expect(l.night).toBeGreaterThanOrEqual(0);
      expect(l.night).toBeLessThanOrEqual(1);
    }
  });
});
