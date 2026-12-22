// Where the page comes to rest among the works (scenes.js). A frame half open
// is no place to stop, so from there it goes on to the one ahead; and the first
// hard flick past a frame is spent on it, so that its words are not missed.
//
// The browser's own scroll snapping does not do for this: with sections longer
// than the screen on the same page, Safari and Firefox jump over frames and
// back to the start of a section.

import { glideTo, isGliding } from './glide.js';
import { settle } from './scene-plan.js';
import { onScrollEnd, placeLinked, send, wasSent } from './scrolling.js';

// How long a frame holds back the first flick past it.
const HOLD_MS = 1100;
// How lately the wheel or a finger must have moved for the page to go by it: a
// fling runs on for about this long.
const HAND_MS = 1200;
// Less than this against the way it was going is a tremble, not a turn.
const TURN = 12;

/**
 * Decides where a page that has scrolled to `y` should be, given the places
 * where frames open (`stops`, in order). If not `byHand`, it has been sent there,
 * by a link or a key, and is let go.
 */
export function createHold() {
    const passed = new Set();
    let since = null;
    return ({ stops, y, byHand, now }) => {
        const fresh = stops.filter((stop, i) => stop <= y + 1 && !passed.has(i));
        const pass = (stop) => passed.add(stops.indexOf(stop));
        if (!byHand) {
            fresh.forEach(pass);
            return y;
        }
        const [stop, next] = fresh;
        if (stop === undefined) return y;
        since ??= now;
        if (now - since < HOLD_MS) return stop;
        pass(stop);
        since = next === undefined ? null : now;
        return next ?? y;
    };
}

/** `spans()` gives the stretches where nothing moves (scene-plan.js). */
export function initRests(spans) {
    const hold = createHold();
    let heading = 1;
    let furthest = window.scrollY; // that way
    let moved = -Infinity;
    const byHand = () => { moved = performance.now(); };
    ['wheel', 'touchmove'].forEach((type) => window.addEventListener(type, byHand, { passive: true }));
    // A fling may still be running when a link is followed, so how lately the
    // hand moved does not tell that the next move of the page is the link's.
    window.addEventListener('keydown', send);
    window.addEventListener('popstate', send);
    window.addEventListener('click', ({ target }) => { if (placeLinked(target)) send(); });

    const check = () => {
        const now = performance.now();
        const { scrollY } = window;
        // While a frame stands nothing on the screen moves, so putting the page
        // back to where it opened cannot be seen.
        const y = hold({
            stops: spans().slice(1).map(({ from }) => from),
            y: scrollY,
            byHand: !wasSent() && now - moved < HAND_MS,
            now,
        });
        if (y !== scrollY) window.scrollTo({ top: y, behavior: 'instant' });
        if ((y - furthest) * heading < -TURN) heading = -heading;
        else if ((y - furthest) * heading < 0) return;
        furthest = y;
    };
    window.addEventListener('scroll', check, { passive: true });
    check();

    const askAgain = onScrollEnd(() => {
        if (isGliding()) return;
        const y = window.scrollY;
        const rest = settle(spans(), y, heading);
        if (Math.abs(rest - y) >= 1) glideTo(rest, askAgain);
    });
}
