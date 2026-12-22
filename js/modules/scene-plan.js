// The sums behind the scenes of the works (scenes.js): no page needed.

import { clamp } from './scrolling.js';

const mix = (from, to, share) => from + (to - from) * share;
const easeOut = (share) => 1 - (1 - share) ** 3;
const easeInOut = (share) => (share < 0.5 ? 4 * share ** 3 : 1 - (2 - 2 * share) ** 3 / 2);

// The small frame has risen by the first of these shares of the way, and grows
// to the whole screen from the second on.
const RISEN = 0.5;
const GROWS = 0.3;

/**
 * The opening of a frame, `share` of the way through, on a screen `width` by
 * `height`: it rises from under the foot of the screen as `small`
 * (`{ left, top, width, height }`), and grows to fill it. Gives the `inset` to
 * clip by, in the order of CSS, and how far it is `grown`.
 */
export function openFrame(share, small, { width, height }) {
    const below = (1 - easeOut(clamp(share / RISEN))) * (height - small.top);
    const grown = easeInOut(clamp((share - GROWS) / (1 - GROWS)));
    const inset = [
        small.top + below,
        width - small.left - small.width,
        height - small.top - small.height - below,
        small.left,
    ].map((side) => mix(side, 0, grown));
    return { inset, grown };
}

/**
 * Where to come to rest having stopped at `y` while scrolling in `direction`.
 * Within one of the `spans` (`{ from, to }`, in order) nothing moves, so any
 * place will do; between two of them it is the near end of the one ahead. It
 * never leads back, so it cannot fight the hand that scrolls.
 */
export function settle(spans, y, direction) {
    const behind = spans.findLast(({ from }) => from <= y);
    const ahead = spans.find(({ from }) => from > y);
    if (!behind || !ahead || y <= behind.to) return y;
    return direction < 0 ? behind.to : ahead.from;
}

/**
 * Where a page that was at `y` belongs once it has been laid out anew and its
 * spans have gone from `before` to `after`: at the same frame, as far into its
 * stand. What is below the frames moves along with them.
 */
export function carry(before, after, y) {
    if (y < before[0].from) return y;
    if (y > before.at(-1).to) return y - before.at(-1).to + after.at(-1).to;
    const i = before.findLastIndex(({ from }) => from <= y);
    const past = y - before[i].to;
    if (past > 0) return past * 2 < before[i + 1].from - before[i].to ? after[i].to : after[i + 1].from;
    return clamp(after[i].from + y - before[i].from, after[i].from, after[i].to);
}
