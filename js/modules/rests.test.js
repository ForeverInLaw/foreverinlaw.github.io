import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createHold } from './rests.js';

const stops = [1000, 2000, 3000];
const flick = { stops, byHand: true };

test('the first flick past a frame is spent on it, for a while and once', () => {
    const hold = createHold();
    assert.equal(hold({ ...flick, y: 1300, now: 0 }), 1000);
    assert.equal(hold({ ...flick, y: 1400, now: 500 }), 1000);
    assert.equal(hold({ ...flick, y: 1200, now: 1200 }), 1200);
    assert.equal(hold({ ...flick, y: 1300, now: 9000 }), 1300);
    assert.equal(hold({ ...flick, y: 2100, now: 9000 }), 2000);
    // Let go of there, it has flown past the next one already.
    assert.equal(hold({ ...flick, y: 3400, now: 10200 }), 3000);
});

test('a link or a key leads where it leads', () => {
    const hold = createHold();
    assert.equal(hold({ ...flick, byHand: false, y: 3000, now: 0 }), 3000);
    // What was left behind on the way holds nobody back later.
    assert.equal(hold({ ...flick, y: 1300, now: 5000 }), 1300);
});
