// The names of the other works come up one by one as the page reaches them
// (credits.css); with motion reduced they just stand. The one under the mouse is lit.

import { onScroll } from './scrolling.js';
import { prefersReducedMotion } from './viewport.js';

/**
 * Marks the line under the mouse as .is-pointed. A page scrolling under a mouse
 * that stands still leaves :hover where it was, in Firefox until it has stopped.
 */
function watchMouse() {
    let mouse = null;
    let pointed = null;
    const look = () => {
        const under = mouse && document.elementFromPoint(mouse.x, mouse.y);
        const line = under?.closest('.credit a') ?? null;
        if (line === pointed) return;
        pointed?.classList.remove('is-pointed');
        line?.classList.add('is-pointed');
        pointed = line;
    };
    const move = ({ pointerType, clientX, clientY }) => {
        mouse = pointerType === 'touch' ? null : { x: clientX, y: clientY };
        look();
    };
    // The wheel tells where the mouse is before it has ever moved.
    ['pointermove', 'pointerdown', 'wheel'].forEach((type) => window.addEventListener(type, move, { passive: true }));
    document.documentElement.addEventListener('pointerleave', () => {
        mouse = null;
        look();
    });
    onScroll(look);
}

export function initCredits() {
    const section = document.querySelector('.credits');
    if (!section) return;
    watchMouse();
    if (prefersReducedMotion()) return;
    section.classList.add('is-live');

    const watch = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            target.classList.add('is-up');
            watch.unobserve(target);
        }
    }, { threshold: 0.6 });
    section.querySelectorAll('.credit').forEach((credit) => watch.observe(credit));
}
