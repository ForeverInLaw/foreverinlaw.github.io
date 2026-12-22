// The heading of the works, each letter of it a project (shelf.css). The one
// under the hand takes its color there; here the wall beside it says what it is,
// and all of them turn once, one after another, as the shelf comes into view.

import { motionMs, motionToken } from './motion-tokens.js';
import { prefersReducedMotion } from './viewport.js';

// Long enough to get from one letter to the next without the wall going back.
const LINGER_MS = 90;
const WAVE = { lasts: 1100, apart: 70 };

const line = (root, selector) => root.querySelector(selector).textContent;

/** What the page says of a project further down. */
function about({ hash }) {
    const project = document.querySelector(hash);
    return {
        name: line(project, 'h3'),
        what: line(project, '.work__desc, .credit__line'),
        facts: Array.from(project.querySelectorAll('.work__meta span, .credit__when span'), (el) => el.textContent).slice(0, 3),
    };
}

/** Changes what is written on the wall; without a project, back to what it was. */
function writer(wall) {
    const [title, text, facts] = wall.children;
    const idle = { name: title.textContent, what: text.textContent, facts: [] };
    let current = null;
    return (link) => {
        if (link === current) return;
        current = link;
        const said = link ? about(link) : idle;
        title.textContent = said.name;
        text.textContent = said.what;
        facts.replaceChildren(...said.facts.map((fact) => Object.assign(document.createElement('span'), { textContent: fact })));
        if (prefersReducedMotion()) return;
        wall.animate(
            [{ opacity: 0, translate: `0 ${motionToken('--distance-micro')}` }, { opacity: 1, translate: '0 0' }],
            { duration: motionMs('--duration-quick'), easing: motionToken('--ease-out') },
        );
    };
}

/** Each without its neighbours, who are in colors of their own by then. A thing in
    the place of a letter has its color already, and no such cut (shelf-places.css). */
function wave(shelf) {
    const clipPath = 'var(--alone)';
    const letters = Array.from(shelf.querySelectorAll('.shelf__turned'))
        .filter((el) => getComputedStyle(el).getPropertyValue('--alone'));
    letters.forEach((letter, i) => letter.animate(
        [{ opacity: 0, clipPath }, { opacity: 1, clipPath, offset: 0.3 }, { opacity: 1, clipPath, offset: 0.45 }, { opacity: 0, clipPath }],
        { duration: WAVE.lasts, delay: i * WAVE.apart, easing: motionToken('--ease-in-out') },
    ));
}

/** Calls back once, when `el` is that much in view. */
function once(el, options, seen) {
    const watch = new IntersectionObserver((entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        watch.disconnect();
        seen();
    }, options);
    watch.observe(el);
}

export function initLetters() {
    const shelf = document.querySelector('.shelf');
    if (!shelf) return;
    const write = writer(shelf.querySelector('.shelf__says'));
    let leaving = 0;
    const come = ({ target, pointerType }) => {
        // A finger is already on its way to the project.
        if (pointerType === 'touch') return;
        const link = target.closest('a');
        clearTimeout(leaving);
        if (link) write(link);
        else leave();
    };
    const leave = () => {
        clearTimeout(leaving);
        leaving = setTimeout(write, LINGER_MS, null);
    };
    shelf.addEventListener('pointerover', come);
    shelf.addEventListener('pointerleave', leave);
    shelf.addEventListener('focusin', (event) => {
        come(event);
        // The link has no box of its own for the browser to scroll to.
        const { target } = event;
        if (target.matches(':focus-visible')) target.querySelector('.shelf__hit').scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
    shelf.addEventListener('focusout', leave);

    // The colored letters are fetched a screen ahead.
    once(shelf, { rootMargin: '100%' }, () => shelf.classList.add('is-near'));
    if (prefersReducedMotion()) return;
    once(shelf.querySelector('.shelf li:nth-child(4) .shelf__hit'), { threshold: 0.9 }, () => wave(shelf));
}
