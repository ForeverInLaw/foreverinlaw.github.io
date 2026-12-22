import { test } from 'node:test';
import assert from 'node:assert/strict';

import { safeUrl } from './remote.js';

test('safeUrl passes http(s) only', () => {
    assert.equal(safeUrl('https://open.spotify.com/x'), 'https://open.spotify.com/x');
    assert.equal(safeUrl('  http://example.com  '), 'http://example.com');
    assert.equal(safeUrl('javascript:alert(1)'), '');
    assert.equal(safeUrl('data:text/html,<script>'), '');
    assert.equal(safeUrl('//evil.example.com'), '');
    assert.equal(safeUrl(undefined), '');
});
