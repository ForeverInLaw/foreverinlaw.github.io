import { test } from 'node:test';
import assert from 'node:assert/strict';

import { commitTitle } from './github-data.js';

test('a merge goes by its branch and any other commit by its first line', () => {
    assert.equal(commitTitle('Merge pull request #163 from redstone-md/build/libwebrtc-headers\n\nMore'), 'Merge build/libwebrtc-headers (#163)');
    assert.equal(commitTitle('fix(client): keep the link\n\nA longer story.'), 'fix(client): keep the link');
});
