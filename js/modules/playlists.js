// The playlists, written every few hours by scripts/playlists.mjs, covers
// included: the page reads its own files and asks Spotify for nothing.

import { fetchJson, safeUrl } from './remote.js';

const DATA_URL = 'assets/playlists.json';

// Spotify sends descriptions HTML-encoded ("&#x27;", the odd <a>); DOMParser
// reads them without running anything, and textContent keeps only the words.
const plainText = (html) => new DOMParser().parseFromString(html, 'text/html').documentElement.textContent.trim();

/** A name as it is printed: without the emoji and the space they leave. */
export const printedName = (name) => name.replace(/\s*[\p{Extended_Pictographic}\uFE0F]+/gu, '').trim();

export async function loadPlaylists() {
    const lists = await fetchJson(DATA_URL);
    return lists.map(({ name, description, url, image, tracks }) => ({
        name: printedName(name),
        about: plainText(description ?? ''),
        url: safeUrl(url),
        image,
        tracks,
    }));
}
