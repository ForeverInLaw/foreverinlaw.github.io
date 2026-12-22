// Takes the page to a place at a pace of our own: the smooth scrolling of the
// browsers is another in each, and too quick for a frame that opens to the
// whole screen. Whoever scrolls meanwhile, by whatever means, has the page.

import { clamp, onHand } from './scrolling.js';

const MS_PER_PIXEL = 1.3;
const SHORTEST_MS = 380;
const LONGEST_MS = 780;
// A browser rounds what it is told to; more than this is somebody else.
const ROUNDED = 2;

const easeInOut = (share) => (share < 0.5 ? 2 * share ** 2 : 1 - (2 - 2 * share) ** 2 / 2);

let end = null; // ends the glide under way: the page has but one

export const isGliding = () => end !== null;

/** Glides to `to`, in place of any glide under way. `onBroken` hears if it is given up half way. */
export function glideTo(to, onBroken) {
    end?.();
    const from = window.scrollY;
    const lasts = clamp(Math.abs(to - from) * MS_PER_PIXEL, SHORTEST_MS, LONGEST_MS);
    const began = performance.now();
    const over = new AbortController();
    let set = from;
    let frame = 0;
    end = () => {
        cancelAnimationFrame(frame);
        over.abort();
        end = null;
    };
    const giveUp = () => {
        end();
        onBroken?.();
    };
    const step = (now) => {
        if (Math.abs(window.scrollY - set) > ROUNDED) {
            giveUp();
            return;
        }
        const share = clamp((now - began) / lasts);
        set = from + (to - from) * easeInOut(share);
        window.scrollTo({ top: set, behavior: 'instant' });
        if (share < 1) frame = requestAnimationFrame(step);
        else end();
    };
    onHand(giveUp, { signal: over.signal });
    frame = requestAnimationFrame(step);
}
