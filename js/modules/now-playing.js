// What is on Spotify, asked for every few seconds and told only when it changes.

import { apiEndpoint, fetchJson, safeUrl } from './remote.js';

const API = apiEndpoint('/api/now-playing', 'https://spotify-now-playing.foreverinlaw.workers.dev/');
const POLL_MS = 15000;
// One missed answer is a blip and changes nothing; this many is an outage.
const OUTAGE = 2;

// Spotify names its covers by size: this is the 300px one it sends, asked for
// at 640px, since the sleeve is larger than that on most screens.
const largeCover = (url) => safeUrl(url).replace('ab67616d00001e02', 'ab67616d0000b273');

/** An answer of the worker as the page tells it; `track` is `null` when there is none. */
export function readAnswer(data) {
    if (!data?.track) return { state: 'silent', track: null };
    const { name, artists, url, albumArt } = data.track;
    return {
        state: data.isPlaying ? 'playing' : 'stopped',
        track: { name, artists, url: safeUrl(url), cover: largeCover(albumArt) },
    };
}

/** Calls `onChange` with what readAnswer() returns, or with the state "down". */
export function watchNowPlaying(onChange) {
    let told = '';
    let asking = false;
    let missed = 0;

    const tell = (news) => {
        const text = JSON.stringify(news);
        if (text === told) return;
        told = text;
        onChange(news);
    };

    const ask = async () => {
        if (asking || document.hidden) return;
        asking = true;
        try {
            tell(readAnswer(await fetchJson(API, { cache: 'no-store' })));
            missed = 0;
        } catch (error) {
            console.error('now-playing fetch failed:', error);
            missed += 1;
            if (missed >= OUTAGE) tell({ state: 'down', track: null });
        } finally {
            asking = false;
        }
    };

    ask();
    setInterval(ask, POLL_MS);
    // Back in view: catch up with whatever played meanwhile.
    document.addEventListener('visibilitychange', ask);
}
