// Mưa, tuyết rơi trong "Một năm ở Seoul": một lớp canvas 2D nằm trên khung cảnh, dùng chung cho bản 3D và bản SVG.
// Tách khỏi cảnh 3D để lúc người chơi đứng yên cảnh 3D vẫn không phải vẽ lại; lớp này chỉ vẽ vài chục nét, 30 hình/giây.

const mod = (a, n) => ((a % n) + n) % n;

/**
 * `kind`: 'mua' | 'tuyet'. Trả về { size(rộng, cao), cam(x, y) (góc khung nhìn, px), run(bật), stop() }.
 * Hạt gần trôi theo camera nhiều hơn hạt xa nên khi đi lại thấy có chiều sâu.
 */
export function fall(canvas, kind) {
  const g = canvas.getContext('2d'), rain = kind === 'mua', M = 30;
  let w = 0, h = 0, cx = 0, cy = 0, id = 0, last = 0, clock = 0, bits = [], rings = [];
  const seed = () => {
    const n = Math.min(170, Math.round((w * h) / (rain ? 3400 : 3000)));
    bits = Array.from({ length: n }, (_, i) => ({ x: Math.random() * 4000, y: Math.random() * 4000, near: i % 3 === 0, k: 0.75 + Math.random() * 0.5, p: Math.random() * 7 }));
    rings = rain ? Array.from({ length: Math.round(n / 5) }, () => ({ x: 0, y: 0, age: Math.random() })) : [];
  };
  const at = (b, p) => [mod(b.x - cx * p, w + 2 * M) - M, mod(b.y - cy * p, h + 2 * M) - M];
  const draw = dt => {
    clock += dt;
    g.clearRect(0, 0, w, h);
    for (const near of [false, true]) {
      const p = near ? 1.15 : 0.9;
      g.beginPath();
      for (const b of bits) {
        if (b.near !== near) continue;
        const v = (rain ? (near ? 900 : 680) : near ? 62 : 40) * b.k;
        b.y += v * dt;
        if (rain) {
          b.x -= v * dt * 0.16;
          const [x, y] = at(b, p), len = near ? 19 : 12;
          g.moveTo(x, y); g.lineTo(x + len * 0.16, y - len);
        } else {
          const [x0, y] = at(b, p), x = x0 + Math.sin(clock * 1.1 * b.k + b.p) * 9, r = (near ? 2.7 : 1.7) * b.k;
          g.moveTo(x + r, y); g.arc(x, y, r, 0, 7);
        }
      }
      if (rain) { g.lineWidth = near ? 1.5 : 1; g.strokeStyle = near ? 'rgba(240,247,255,.62)' : 'rgba(225,236,250,.42)'; g.stroke(); }
      else { g.fillStyle = near ? '#fff' : 'rgba(255,255,255,.85)'; g.fill(); }
    }
    // Giọt nước chạm đất: vòng tròn loang ra rồi biến mất, đứng yên trên mặt đất khi camera đi.
    for (const r of rings) {
      r.age += dt * 2.6;
      if (r.age >= 1) { r.age = 0; r.x = Math.random() * w + cx; r.y = Math.random() * h + cy; }
      g.beginPath();
      g.ellipse(r.x - cx, r.y - cy, 1 + r.age * 6, 0.6 + r.age * 3.6, 0, 0, 7);
      g.lineWidth = 1; g.strokeStyle = `rgba(240,247,255,${(0.55 * (1 - r.age)).toFixed(2)})`;
      g.stroke();
    }
  };
  const loop = ts => {
    id = requestAnimationFrame(loop);
    if (ts - last < 30) return;
    const dt = Math.min(0.06, (ts - last) / 1000);
    last = ts;
    if (w && h) draw(dt);
  };
  const stop = () => { cancelAnimationFrame(id); id = 0; };
  return {
    size(nw, nh) {
      if (nw === w && nh === h) return;
      w = nw; h = nh;
      const res = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * res); canvas.height = Math.round(h * res);
      g.setTransform(res, 0, 0, res, 0, 0);
      seed();
    },
    cam(x, y) { cx = x; cy = y; },
    run(on) {
      canvas.hidden = !on;
      if (on && !id) id = requestAnimationFrame(loop);
      if (!on) stop();
    },
    stop,
  };
}
