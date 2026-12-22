// The end of the page is the end of the night: the desk again in the morning,
// getting light as it scrolls up (--dawn, dawn.css).

import { onScroll, shareAbove } from './scrolling.js';
import { prefersReducedMotion } from './viewport.js';

// It starts this share of the screen above its foot, and is light at the end of
// the page.
const STARTS = 0.25;

export function initDawn() {
    const section = document.querySelector('.dawn');
    if (!section || prefersReducedMotion()) return;
    onScroll(() => {
        const screen = window.innerHeight;
        const { top, height } = section.getBoundingClientRect();
        const light = shareAbove(top, height - screen * STARTS, screen * (1 - STARTS));
        section.style.setProperty('--dawn', light.toFixed(3));
    });
}
