// Gom logic của src/seoul/lib/ theo nhóm để test gọi ngắn: W cảnh và tiến độ, Town bản đồ và hàng, E cuối tuần.
import * as calendar from '../../src/seoul/lib/calendar.js';
import * as clock from '../../src/seoul/lib/clock.js';
import * as goods from '../../src/seoul/lib/goods.js';
import * as greets from '../../src/seoul/lib/greets.js';
import * as map from '../../src/seoul/lib/map.js';
import * as money from '../../src/seoul/lib/money.js';
import * as move from '../../src/seoul/lib/move.js';
import * as names from '../../src/seoul/lib/names.js';
import * as objects from '../../src/seoul/lib/objects.js';
import * as progress from '../../src/seoul/lib/progress.js';
import * as reply from '../../src/seoul/lib/reply.js';
import * as scenes from '../../src/seoul/lib/scenes.js';
import * as story from '../../src/seoul/lib/story.js';
import * as weekend from '../../src/seoul/lib/weekend.js';

export const W = { ...calendar, ...greets, ...names, ...progress, ...reply, ...scenes, ...story };
export const Town = { ...clock, ...goods, ...map, ...money, ...move, ...objects };
export const E = weekend;
