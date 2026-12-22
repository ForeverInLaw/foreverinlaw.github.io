import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readAnswer } from './now-playing.js';

const track = { name: 'Premonition', artists: 'Killstation', url: 'https://open.spotify.com/track/1', albumArt: 'https://i.scdn.co/image/ab67616d00001e02ff' };

test('a paused track is still the one to show', () => {
    assert.equal(readAnswer({ track, isPlaying: false }).state, 'stopped');
    assert.equal(readAnswer({ track, isPlaying: true }).state, 'playing');
});

test('the cover is asked for in its larger size', () => {
    assert.equal(readAnswer({ track }).track.cover, 'https://i.scdn.co/image/ab67616d0000b273ff');
});

test('an address that is not a web page is dropped', () => {
    assert.equal(readAnswer({ track: { ...track, url: 'javascript:alert(1)' } }).track.url, '');
});

test('no track is silence, not an error', () => {
    assert.deepEqual(readAnswer({ track: null }), { state: 'silent', track: null });
    assert.deepEqual(readAnswer(null), { state: 'silent', track: null });
});
