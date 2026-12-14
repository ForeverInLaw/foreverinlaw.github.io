// Reads the curated playlists from the Spotify API and writes them to
// assets/playlists.json, with each cover saved beside it in assets/playlists/,
// so the page renders them from its own files (js/modules/playlists.js).
// Runs every few hours from .github/workflows/stats.yml; locally:
// SPOTIFY_CLIENT_ID=... SPOTIFY_CLIENT_SECRET=... node scripts/playlists.mjs
//
// The playlists are public, so the app's own token reads them; no user login.
// Nothing is written unless every playlist and every cover arrived: a failed
// run leaves the files of the last good one in place.

import { mkdir, writeFile } from 'node:fs/promises';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';

// In the order the row shows them.
const PLAYLIST_IDS = [
    '0Ne5hkctsl5Iw7qelG880O', // wave / hardwave
    '1rJx32q5gJBlErYiNY4MEW', // dissociating in sorrow
    '2hiCOKHVrOR6C3DlZu8YSR', // drum and bass
    '4CdR4U4H0mNVN71laSoK02', // witch house
    '0BSI9m9B0hXR4MZyIM8El3'  // breakcore
];
const OUT = new URL('../assets/playlists.json', import.meta.url);
const COVERS = new URL('../assets/playlists/', import.meta.url);
const coverPath = (id) => `assets/playlists/${id}.jpg`; // as the page requests it
const FIELDS = 'id,name,description,external_urls.spotify,images,tracks.total';
const ATTEMPTS = 4;

/**
 * A fetch that waits and tries again when Spotify is busy (429, 5xx), then
 * throws. `what` names the request in the error, which ends up in a public
 * Actions log: it never carries the response body or a credential.
 */
async function request(what, url, init) {
    for (let attempt = 1; ; attempt++) {
        const response = await fetch(url, init);
        if (response.ok) return response;
        const busy = response.status === 429 || response.status >= 500;
        if (!busy || attempt === ATTEMPTS) throw new Error(`${what}: status ${response.status}`);
        const wait = Number(response.headers.get('retry-after')) || attempt * 2;
        await sleep(wait * 1000);
    }
}

async function appToken(clientId, clientSecret) {
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
    const response = await request('token', 'https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { Authorization: `Basic ${basic}`, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'grant_type=client_credentials'
    });
    return (await response.json()).access_token;
}

/** One playlist as the page reads it, and the bytes of its cover. */
async function playlist(id, token) {
    const response = await request(`playlist ${id}`, `https://api.spotify.com/v1/playlists/${id}?fields=${FIELDS}`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json();
    const image = data.images?.[0]?.url;
    if (!image) throw new Error(`playlist ${id}: no cover`);

    const cover = await request(`cover ${id}`, image);
    const type = cover.headers.get('content-type');
    if (type !== 'image/jpeg') throw new Error(`cover ${id}: unexpected type ${type}`);

    return {
        entry: {
            id,
            name: data.name,
            description: data.description,
            url: data.external_urls.spotify,
            image: coverPath(id),
            tracks: data.tracks.total
        },
        cover: Buffer.from(await cover.arrayBuffer())
    };
}

async function main() {
    const { SPOTIFY_CLIENT_ID: clientId, SPOTIFY_CLIENT_SECRET: clientSecret } = process.env;
    if (!clientId || !clientSecret) throw new Error('Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET.');

    const token = await appToken(clientId, clientSecret);
    // One at a time: asked for all at once, Spotify answers some with a 503.
    const playlists = [];
    for (const id of PLAYLIST_IDS) playlists.push(await playlist(id, token));

    await mkdir(COVERS, { recursive: true });
    await Promise.all(playlists.map(({ entry, cover }) => writeFile(new URL(`${entry.id}.jpg`, COVERS), cover)));
    await writeFile(OUT, `${JSON.stringify(playlists.map(({ entry }) => entry), null, 2)}\n`);
    console.log(`Wrote ${playlists.length} playlists to ${OUT.pathname}`);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch((error) => {
        console.error(error.message);
        process.exit(1);
    });
}
