// Đồng hồ trong game và giờ có mặt của các nhân vật.

// ---- Đồng hồ trong game (phút tính từ 0:00). Chỉ chạy theo hành động, không theo giờ thật.

export const START = 7 * 60 + 50;   // ra khỏi nhà lúc 7:50
export const WORK = 9 * 60;         // vào làm (tới công ty muộn hơn là đi làm muộn)
export const LUNCH = 12 * 60;       // nghỉ trưa 12:00–13:00
export const BACK = 13 * 60;
export const OFF = 18 * 60;         // tan làm
export const MIDNIGHT = 24 * 60;    // quá nửa đêm thì tự về ngủ
/** Phút trong game cho mỗi việc; `ride` = đi tàu một ga, `lost` = thêm khi lên nhầm chiều tàu. */
export const COST = { reply: 1, retry: 1, talk: 1, pay: 1, wait: 3, pick: 0.5, ride: 4, lost: 10 };
/** Đi bộ: số đơn vị bản đồ mỗi phút trong game. */
export const WALK = 120;

export const clockText = t => {
  const m = Math.floor(t);
  return `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

/** Khung giờ theo giờ trong game: sáng tới 12:00, trưa tới 13:00, chiều tới 18:00, sau đó là tối. */
export const slotAt = t => (t < LUNCH ? 'sang' : t < BACK ? 'trua' : t < OFF ? 'chieu' : 'toi');

/** Người có mặt lúc `t` không (theo `hours`, cuối tuần theo `weekend` nếu có; không ghi thì luôn có mặt). */
export const present = (spot, t, weekend = false) => {
  const hours = (weekend && spot.weekend) || spot.hours;
  return !hours || hours.some(([a, b]) => t >= a && t < b);
};

/** Mốc giờ tiếp theo khi ngồi làm việc ở bàn: tới giờ nghỉ trưa, tới giờ tan làm; null nếu đã hết giờ làm. */
export const workUntil = t => (t < LUNCH ? LUNCH : t < BACK ? BACK : t < OFF ? OFF : null);
