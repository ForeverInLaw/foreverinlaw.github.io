// The record sleeve on the desk. It has a cover of its own, the track that is
// on, and other covers can be slid over it from the left and back out.

import { motionMs, motionToken } from './motion-tokens.js';
import { prefersReducedMotion } from './viewport.js';

const AWAY = 'translateX(-101%)';

export function createSleeve(el) {
    const own = el.querySelector('img');

    const slide = (cover, transform) =>
        cover.animate({ transform }, {
            duration: prefersReducedMotion() ? 0 : motionMs('--slide-dur'),
            easing: motionToken('--slide-ease'),
            fill: 'forwards',
        }).finished;
    const covers = () => [...el.querySelectorAll('.sleeve__over')];
    let asked = 0; // counts the changes, so that a cover late to load is not laid after them

    /** Slides the cover at `src` in over whatever shows, once there is a picture to slide. */
    const lay = async (src) => {
        const turn = ++asked;
        const cover = Object.assign(new Image(), { src, alt: '', className: 'sleeve__over' });
        const loaded = await cover.decode().then(() => true, () => false);
        if (!loaded || turn !== asked) return;
        el.append(cover);
        await slide(cover, [AWAY, 'none']);
        // Whatever it went over is out of sight now.
        const all = covers();
        all.slice(0, all.indexOf(cover)).forEach((under) => under.remove());
    };

    /** Slides everything back out, from wherever it has got to. */
    const clear = () => {
        asked += 1;
        covers().forEach(async (cover) => {
            await slide(cover, [getComputedStyle(cover).transform, AWAY]);
            cover.remove();
        });
    };

    /** Gives the sleeve another cover of its own; `src` empty leaves it plain paper. */
    const keep = async (src) => {
        el.dataset.own = src;
        if (src) {
            const next = Object.assign(new Image(), { src });
            // A cover that will not load leaves the one before it.
            const loaded = await next.decode().then(() => true, () => false);
            if (!loaded || el.dataset.own !== src) return;
            if (own.hasAttribute('src') && !covers().length) await lay(src);
            own.src = src;
            if (covers().length === 1 && covers()[0].src === own.src) covers()[0].remove();
        } else {
            own.removeAttribute('src');
        }
    };

    return { lay, clear, keep };
}
