// Following a link within the page. What is near is scrolled to. Further off,
// scrolling would flash every work on the way past, so the place opens to the
// whole screen out of the link itself, as the frames of the works do (links.css).
//
// The keyboard gets there at once, and so does everyone who asked for less motion.

import { glideTo } from './glide.js';
import { clamp, lookAgain, onHand, placeLinked, send } from './scrolling.js';
import { prefersReducedMotion } from './viewport.js';

// In screens.
const NEAR = 1.5;
// A picture not there by then comes up in its open frame.
const PATIENCE_MS = 500;

/** Where the page has to be for `target` to be shown, as the browser would have it. */
function placeOf(target) {
    const { scrollHeight, clientHeight } = document.documentElement;
    const top = target.getBoundingClientRect().top + window.scrollY - parseFloat(getComputedStyle(target).scrollMarginTop);
    return clamp(top, 0, scrollHeight - clientHeight);
}

/** Settles when the pictures of `target` can be shown, or patience is out. */
function pictures(target) {
    const loading = Array.from(target.querySelectorAll('img'), (img) => {
        img.loading = 'eager';
        return img.decode();
    });
    return Promise.race([
        Promise.allSettled(loading),
        new Promise((resolve) => { setTimeout(resolve, PATIENCE_MS); }),
    ]);
}

/**
 * What else a browser does on following a link: the address, and where Tab goes
 * on from. Before the page moves, as Back returns to where it was by then.
 */
function arrive(target) {
    const hash = `#${target.id}`;
    if (hash !== window.location.hash) window.history.pushState(null, '', hash);
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
}

/** Clicks once more at the place of `event`, on what is there by now. */
function clickAgain({ clientX, clientY, detail }) {
    const there = document.elementFromPoint(clientX, clientY);
    there?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX, clientY, detail }));
}

/** Opens the page at `target` to the whole screen out of the box `from`. */
function open(target, from) {
    const { clientWidth, clientHeight } = document.documentElement;
    const inset = [from.top, clientWidth - from.right, clientHeight - from.bottom, from.left];
    document.documentElement.style.setProperty('--opens-from', inset.map((side) => `${Math.max(0, side).toFixed(1)}px`).join(' '));
    const opening = document.startViewTransition(() => {
        arrive(target);
        send();
        window.scrollTo({ top: placeOf(target), behavior: 'instant' });
    });
    // Whoever scrolls on or clicks does not wait for the rest of it. The page
    // takes no clicks until it is over: they land on the root.
    const over = new AbortController();
    const { signal } = over;
    onHand(() => opening.skipTransition(), { signal });
    window.addEventListener('click', (event) => {
        if (event.target !== document.documentElement) return;
        opening.skipTransition();
        opening.finished.then(() => clickAgain(event));
    }, { signal });
    opening.finished.finally(() => {
        over.abort();
        lookAgain();
    });
    // Skipped before it began, it still leads there.
    opening.ready.catch(() => {});
}

export function initLinks() {
    let asked = 0;
    // A link is followed until another is, or the visitor goes on by themselves.
    const drop = () => { asked += 1; };
    onHand(drop);
    document.addEventListener('click', async (event) => {
        const target = placeLinked(event.target);
        const byKeyboard = event.detail === 0;
        const elsewhere = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
        if (!target || byKeyboard || elsewhere || prefersReducedMotion()) return;
        const near = Math.abs(placeOf(target) - window.scrollY) <= NEAR * window.innerHeight;
        if (!near && !document.startViewTransition) return;

        event.preventDefault();
        drop();
        if (near) {
            arrive(target);
            glideTo(placeOf(target));
            return;
        }
        const turn = asked;
        const from = event.target.getBoundingClientRect();
        await pictures(target);
        if (turn === asked) open(target, from);
    });
}
