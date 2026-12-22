// The music on the desk. The sleeve and the record are the track that is on; the
// cassettes are the playlists. A cassette in hand slides out of the row, the
// sleeve shows its cover and the words under the row read what it is.
//
// A finger has no hover: its first tap takes the cassette, the second opens the
// playlist, and a tap anywhere else puts it back.

import { watchNowPlaying } from './now-playing.js';
import { loadPlaylists } from './playlists.js';
import { createSleeve } from './sleeve.js';
import { softSwap } from './text-swap.js';

// Long enough to cross from one cassette to the next without the track between.
const LET_GO_MS = 180;
// How many letters go round the label of the record.
const LABEL_LETTERS = 56;

const el = (tag, textContent) => Object.assign(document.createElement(tag), { textContent });

const SAYS = {
    playing: (track) => [track.name, `Now playing, ${track.artists}`],
    stopped: (track) => [track.name, `Last played, ${track.artists}`],
    silent: () => ['Nothing playing', 'Spotify is quiet right now.'],
    down: () => ['No signal', 'Can’t reach Spotify right now.'],
};

/** Prints the track on the label of the record, which turns while it plays. */
function printLabel(label, { state, track }) {
    label.classList.toggle('is-turning', state === 'playing');
    const line = track ? `${track.name}, ${track.artists}   ` : '';
    label.querySelector('textPath').textContent = line.repeat(Math.max(1, Math.round(LABEL_LETTERS / (line.length || 1))));
    const cover = label.querySelector('img');
    if (track?.cover) cover.src = track.cover;
    else cover.removeAttribute('src');
}

/** Fills the row of blank cassettes from `lists`; returns the links in it. */
function labelTapes(row, lists) {
    const tapes = [...row.children];
    tapes.slice(lists.length).forEach((spare) => spare.remove());
    return lists.slice(0, tapes.length).map((list, i) => {
        const link = tapes[i].querySelector('a');
        link.href = list.url;
        link.ariaLabel = `${list.name}, ${list.tracks} tracks`;
        link.querySelector('.tape__count').textContent = list.tracks;
        link.querySelector('.tape__name').textContent = list.name;
        return link;
    });
}

/** Tells `onHold` which of `links` is in hand, by its index, and `null` when none is. */
function watchHand(links, onHold) {
    let held = null;
    let letting = 0;
    let finger = false;
    const hold = (index) => {
        clearTimeout(letting);
        if (index === held) return;
        held = index;
        links.forEach((link, i) => link.classList.toggle('is-out', i === index));
        onHold(index);
    };
    const letGo = () => {
        clearTimeout(letting);
        letting = setTimeout(hold, LET_GO_MS, null);
    };
    links.forEach((link, index) => {
        link.addEventListener('pointerenter', (event) => {
            if (event.pointerType === 'mouse') hold(index);
        });
        link.addEventListener('pointerleave', (event) => {
            if (event.pointerType === 'mouse') letGo();
        });
        link.addEventListener('focus', () => {
            if (link.matches(':focus-visible')) hold(index);
        });
        link.addEventListener('blur', letGo);
        link.addEventListener('click', (event) => {
            if (!finger || held === index) return;
            event.preventDefault();
            hold(index);
        });
    });
    document.addEventListener('pointerdown', (event) => {
        finger = event.pointerType !== 'mouse';
        if (finger && held !== null && !links.some((link) => link.contains(event.target))) hold(null);
    });
}

/** `onCover` hears the address of each new cover: the sleeve is on the desk of the morning too. */
export function initDeskMusic({ onCover } = {}) {
    const desk = document.querySelector('.desk');
    if (!desk) return;
    const link = desk.querySelector('.sleeve');
    const sleeve = createSleeve(link);
    const words = desk.querySelector('.playing');
    const say = ([name, about]) => softSwap(words, el('strong', name), el('span', about));

    let track = null; // what to say of the track, once it is known
    let list = null; // the playlist in hand
    watchNowPlaying((news) => {
        track = SAYS[news.state](news.track);
        if (!list) say(track);
        printLabel(desk.querySelector('.label'), news);
        sleeve.keep(news.track?.cover ?? '');
        if (news.track) {
            link.href = news.track.url;
            onCover?.(news.track.cover);
        } else {
            link.removeAttribute('href');
        }
        link.ariaLabel = track.join('. ');
    });

    loadPlaylists()
        .then((lists) => {
            watchHand(labelTapes(desk.querySelector('.tapes'), lists), (index) => {
                list = lists[index] ?? null;
                if (list) {
                    say([list.name, list.about]);
                    sleeve.lay(list.image);
                } else {
                    if (track) say(track);
                    sleeve.clear();
                }
            });
            // So that the first cassette pulled out has its cover ready.
            (window.requestIdleCallback ?? setTimeout)(() => lists.forEach(({ image }) => { new Image().src = image; }));
        })
        .catch((error) => {
            console.error('Error loading playlists:', error);
            desk.querySelector('.tape__name').textContent = 'No tapes tonight';
        });
}
