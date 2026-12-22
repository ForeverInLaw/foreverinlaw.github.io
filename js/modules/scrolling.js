// What the parts of the page that go by its scrolling have in common.

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** How much of a box `height` tall, with its top at `top`, lies above `line`: 0..1. */
export const shareAbove = (top, height, line) => (height > 0 ? clamp((line - top) / height) : 0);

const looks = new Set();

/** Calls `look` now, and again whenever the page moves or the window changes. */
export function onScroll(look) {
    looks.add(look);
    window.addEventListener('scroll', look, { passive: true });
    window.addEventListener('resize', look);
    look();
}

/** Has them look once more, when what is on the screen has changed without a move. */
export const lookAgain = () => looks.forEach((look) => look());

/** Calls `took` whenever the visitor sets about moving the page. */
export const onHand = (took, options) => ['wheel', 'touchmove', 'keydown']
    .forEach((type) => window.addEventListener(type, took, { passive: true, ...options }));

/** The place in the page that a click on `target` leads to. A bare "#" leads nowhere. */
export function placeLinked(target) {
    const hash = target.closest?.('a[href^="#"]')?.hash;
    return hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null;
}

let sent = false;

/** Says that the next move of the page is a link's or a key's, not the hand's. */
export const send = () => { sent = true; };

/** Whether the move just made was; asked once a move. */
export function wasSent() {
    const was = sent;
    sent = false;
    return was;
}

// Still for this long, the page counts as at rest. The browsers' own scrollend
// comes for some ways of scrolling and not for others.
const STILL_MS = 120;

/**
 * Calls `done` each time scrolling is over: the fling has run out and no finger
 * is down. Returns a function that asks for one more call, unless it goes on.
 */
export function onScrollEnd(done) {
    let touching = false;
    let still = 0;
    const wait = () => {
        clearTimeout(still);
        if (!touching) still = setTimeout(done, STILL_MS);
    };
    window.addEventListener('scroll', wait, { passive: true });
    // A finger may also stop a page and lift without having moved it.
    ['touchstart', 'touchend', 'touchcancel'].forEach((type) => window.addEventListener(type, ({ touches }) => {
        touching = touches.length > 0;
        wait();
    }, { passive: true }));
    return wait;
}
