import { test } from 'node:test';
import assert from 'node:assert/strict';

import { carry, openFrame, settle } from './scene-plan.js';

const screen = { width: 1000, height: 800 };
const small = { left: 600, top: 300, width: 300, height: 400 };

test('a frame starts below the screen and ends up filling it', () => {
    const start = openFrame(0, small, screen);
    assert.equal(start.inset[0], screen.height);
    assert.equal(start.grown, 0);
    assert.deepEqual(openFrame(1, small, screen), { inset: [0, 0, 0, 0], grown: 1 });
});

test('a frame keeps its size while it only rises', () => {
    const [top, right, bottom, left] = openFrame(0.2, small, screen).inset;
    assert.equal(Math.round(screen.height - top - bottom), small.height);
    assert.equal(screen.width - left - right, small.width);
});

test('one comes to rest on the frame ahead, and anywhere while a frame stands', () => {
    const spans = [{ from: 0, to: 100 }, { from: 900, to: 1500 }, { from: 2300, to: 2900 }];
    assert.equal(settle(spans, 101, 1), 900);
    assert.equal(settle(spans, 1600, 1), 2300);
    assert.equal(settle(spans, 2200, -1), 1500);
    assert.equal(settle(spans, 1300, 1), 1300);
    assert.equal(settle(spans, 1500, -1), 1500);
    assert.equal(settle(spans, 3000, 1), 3000);
    assert.equal(settle(spans, -50, 1), -50);
});

test('a new layout leaves one at the frame one was at', () => {
    const before = [{ from: 0, to: 100 }, { from: 900, to: 1500 }, { from: 2300, to: 2900 }];
    const after = [{ from: 0, to: 80 }, { from: 500, to: 800 }, { from: 1200, to: 1500 }];
    assert.equal(carry(before, after, 1000), 600);
    assert.equal(carry(before, after, 1450), 800); // it stands for less now
    assert.equal(carry(before, after, 1600), 800); // hardly begun to open
    assert.equal(carry(before, after, 2200), 1200); // all but open
    assert.equal(carry(before, after, -5), -5);
    assert.equal(carry(before, after, 4000), 2600);
});
