// The main works as scenes. Scrolling lifts the next one in as a small frame
// around its object and opens it to the whole screen; once open, the name comes
// up letter by letter behind the object, the words follow, and the frame stands
// for a while before the next. Where the scrolling may stop is up to rests.js.

import { prefersReducedMotion } from './viewport.js';
import { initRests } from './rests.js';
import { carry, openFrame } from './scene-plan.js';
import { clamp } from './scrolling.js';
import { typeReady, widthPerPixel } from './type-fit.js';

// The pictures: their proportions, the box of the object in them (left, top,
// right, bottom), and for a wide screen how far into the object's width the
// name may run, how far down it hangs, and how far down the picture is moved.
const SETS = {
    redstone: { ratio: 1.5, box: [0.458, 0.169, 0.909, 0.87], reach: 1, hang: 0.05, drop: 0.09 },
    customerai: { ratio: 1.5, box: [0.382, 0.101, 0.933, 0.914], reach: 0.25, hang: 0.235 },
    g3: { ratio: 1.5, box: [0.395, 0.221, 0.97, 0.94], reach: 0.12, hang: 0.1 },
    mosh: { ratio: 1.5, box: [0.363, 0.101, 0.979, 0.921], reach: 0.4, hang: 0.1 },
    trellis: { ratio: 1.5, box: [0.44, 0.152, 0.943, 0.854], reach: -0.015, hang: 0.12 },
    balansear: { ratio: 1.5, box: [0.352, 0.069, 0.97, 0.86], reach: 0.5, hang: 0.07 },
    reed: { ratio: 1.5, box: [0.496, 0.111, 0.866, 0.968], reach: 0.14, hang: 0.1 },
};
// The tallest a name gets, in screens, and on an upright one.
const TALLEST = 0.62;
const TALLEST_UPRIGHT = 0.24;
// Capitals take this much of the font size, and that much of them goes behind.
const CAPITALS = 0.72;
const TUCKED = 0.14;
// How far down a name reaches, in font sizes: to its baseline, or with a tail.
const DEPTH = 0.92;
const DEPTH_WITH_TAIL = 1.12;
// The frame before it opens, in shares of the screen.
const SMALL = { width: 0.32, height: 0.46 };
const SMALL_UPRIGHT = { width: 0.68, height: 0.4 };
const ZOOM = 0.16;

// Open and shut apart, so that a trembling hand does not replay the name.
const OPEN_AT = 0.985;
const SHUT_AT = 0.5;

/** A screen too narrow for things to stand side by side. */
const isUpright = ({ width, height }) => width < height * 1.1;

const px = (value) => `${value.toFixed(1)}px`;

function splitName(title) {
    const name = title.textContent;
    title.ariaLabel = name;
    title.replaceChildren(...Array.from(name, (letter, i) => {
        const span = Object.assign(document.createElement('span'), { textContent: letter, ariaHidden: 'true' });
        span.style.setProperty('--i', i);
        return span;
    }));
}

/** The object to the right, the name from the left edge to behind it. */
function setWide({ set, size, edge, perPixel, words, depth }) {
    const { width, height } = size;
    const [left, head, right, bottom] = set.box;
    const photo = { width: height * set.ratio, height, top: height * (set.drop ?? 0) };
    photo.left = width - photo.width;
    const top = height * set.hang;
    const end = Math.min(width - edge, photo.left + photo.width * (left + (right - left) * set.reach));
    return {
        photo,
        name: { size: Math.min((end - edge) / perPixel, height * TALLEST, (height - words - top) / depth), top },
        middle: { x: photo.left + photo.width * (left + right) / 2, y: photo.top + height * (head + bottom) / 2 },
    };
}

/** The object across the screen, the name over it, the words below. */
function setUpright({ set, size, edge, perPixel, words, head }) {
    const { width, height } = size;
    const [left, top, right, bottom] = set.box;
    const room = height - words - head;
    const nameSize = Math.min((width - 2 * edge) / perPixel, height * TALLEST_UPRIGHT);
    const above = nameSize * CAPITALS * (1 - TUCKED);
    const across = Math.max(width, (width * 0.92) / (right - left));
    const photo = { width: Math.min(across, ((room - above) * 0.94 * set.ratio) / (bottom - top)) };
    photo.height = photo.width / set.ratio;
    photo.left = clamp(width / 2 - photo.width * (left + right) / 2, Math.min(0, width - photo.width), Math.max(0, width - photo.width));
    const tall = photo.height * (bottom - top);
    const nameTop = head + Math.max(0, room - above - tall) / 2;
    photo.top = nameTop + above - photo.height * top;
    return {
        photo,
        name: { size: nameSize, top: nameTop },
        middle: { x: width / 2, y: photo.top + photo.height * (top + bottom) / 2 },
    };
}

/** Puts the picture and the name of `scene` in their places; returns its small frame. */
function place({ frame, set }, { upright, size, edge, ...measured }) {
    const given = { set, size, edge, head: 76, ...measured };
    const { photo, name, middle } = upright ? setUpright(given) : setWide(given);
    Object.entries({
        '--photo-left': px(photo.left),
        '--object-left': px(photo.width * set.box[0]),
        '--photo-right': 'auto',
        '--photo-top': px(photo.top),
        '--photo-height': px(photo.height),
        // Narrower than the screen, it runs out to the sides as well.
        '--side': photo.width < size.width - 1 ? '14%' : '0%',
        '--name-size': px(name.size),
        '--name-top': px(name.top),
        '--middle': `${px(middle.x - photo.left)} ${px(middle.y - photo.top)}`,
    }).forEach(([key, value]) => frame.style.setProperty(key, value));
    const share = upright ? SMALL_UPRIGHT : SMALL;
    const small = { width: size.width * share.width, height: size.height * share.height };
    small.left = clamp(middle.x - small.width / 2, edge, size.width - edge - small.width);
    small.top = clamp(middle.y - small.height / 2, size.height * 0.1, size.height * 0.94 - small.height);
    return small;
}

const screenOf = ([{ frame }]) => ({ width: frame.clientWidth, height: frame.clientHeight });

/**
 * Lays the scenes out for the window as it is. Returns the `size` of the
 * screen, how far a frame scrolls while it `opens`, and the `spans` where
 * nothing moves: before the first scene, then while each of them stands.
 */
function lay(stack, scenes) {
    const size = screenOf(scenes);
    const upright = isUpright(size);
    stack.classList.toggle('is-upright', upright);
    const edge = parseFloat(getComputedStyle(scenes[0].title).left);
    const measured = scenes.map(({ title, about }) => ({
        perPixel: widthPerPixel(title),
        depth: /[gjpqy]/.test(title.textContent) ? DEPTH_WITH_TAIL : DEPTH,
        words: size.height - about.offsetTop + 20,
    }));
    const lead = stack.querySelector('.works__head');
    lead.style.setProperty('--lift', px(Math.min(0, size.height - lead.offsetHeight)));

    const down = (el) => el.getBoundingClientRect().top + window.scrollY;
    const start = down(stack);
    const opens = parseFloat(getComputedStyle(scenes[0].el).scrollMarginTop) * -1 - 2;
    scenes.forEach((scene, i) => {
        const from = down(scene.el);
        Object.assign(scene, {
            small: place(scene, { upright, size, edge, ...measured[i] }),
            from,
            held: from + opens,
            drawn: null,
        });
    });
    const end = start + stack.offsetHeight - size.height;
    const spans = [
        { from: start, to: scenes[0].from },
        ...scenes.map(({ held }, i) => ({ from: held, to: scenes[i + 1]?.from ?? end })),
    ];
    return { size, opens, spans };
}

/** Shows the scenes as they are with the page at `y`. */
function draw(scenes, { size, opens }, y) {
    scenes.forEach((scene, i) => {
        const { el, frame, small, from } = scene;
        const share = clamp((y - from) / opens);
        const next = scenes[i + 1];
        const gone = next ? clamp((y - next.from) / opens) : 0;
        // Most of them are far from here and stay as they are.
        const drawn = `${share} ${gone}`;
        if (drawn === scene.drawn) return;
        scene.drawn = drawn;
        const { inset, grown } = openFrame(share, small, size);
        // Out of sight, under the next one or not yet up, nothing is painted;
        // the keyboard still gets there.
        frame.style.opacity = share === 0 || gone === 1 ? 0 : '';
        frame.style.setProperty('--inset', inset.map(px).join(' '));
        frame.style.setProperty('--zoom', (1 + ZOOM * (1 - grown)).toFixed(4));
        frame.style.setProperty('--gone', gone.toFixed(3));
        if (share >= OPEN_AT) el.classList.add('is-open');
        else if (share < SHUT_AT) el.classList.remove('is-open');
    });
}

export function initScenes() {
    const stack = document.querySelector('.scenes');
    if (!stack) return;
    const live = !prefersReducedMotion();
    const scenes = Array.from(stack.querySelectorAll('.scene'), (el) => ({
        el,
        set: SETS[el.id],
        frame: el.querySelector('.scene__frame'),
        title: el.querySelector('h3'),
        about: el.querySelector('.scene__about'),
    }));
    stack.classList.toggle('is-live', live);
    if (live) scenes.forEach(({ title }) => splitName(title));

    let plan = lay(stack, scenes);
    let y = window.scrollY;
    const look = () => {
        // The browser moves a page that has changed shape before relay() hears.
        const { width, height } = screenOf(scenes);
        if (width !== plan.size.width || height !== plan.size.height) return;
        y = window.scrollY;
        draw(scenes, plan, y);
    };
    const relay = () => {
        const before = plan.spans;
        plan = lay(stack, scenes);
        if (!live) return;
        const there = carry(before, plan.spans, y);
        if (there !== y) window.scrollTo({ top: there, behavior: 'instant' });
        look();
    };
    // Whatever is above a scene moves it, not only the window: hence the page.
    new ResizeObserver(relay).observe(document.body);
    typeReady().then(relay);
    if (!live) return;

    // First of all that listen to the scrolling: it may put the page back.
    initRests(() => plan.spans);
    window.addEventListener('scroll', look, { passive: true });

    // What the keyboard reaches is shown: a frame open, and the letters of the
    // heading (letters.js) with none of the frames over them.
    stack.addEventListener('focusin', ({ target }) => {
        if (!target.matches('a:focus-visible')) return;
        const scene = scenes.find(({ frame }) => frame === target);
        const top = scene?.held ?? Math.min(window.scrollY, plan.spans[0].to);
        window.scrollTo({ top, behavior: 'instant' });
    }, { capture: true });
    look();
}
