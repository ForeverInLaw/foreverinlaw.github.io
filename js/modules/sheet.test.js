import assert from 'node:assert/strict';
import { test } from 'node:test';
import { monthsOf } from './sheet.js';

test('days add up to their months, the latest first', () => {
    assert.deepEqual(monthsOf({ start: '2026-01-30', counts: [1, 2, 4, 8] }), [
        { month: '2026-02', count: 12 },
        { month: '2026-01', count: 3 },
    ]);
});
