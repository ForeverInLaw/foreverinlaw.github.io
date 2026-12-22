// Setting names in type as large as their place allows.

const SAMPLE = 100;
// Without motion every change of style still takes a moment (base.css), and a
// size read right after setting it would be the old one.
const SAMPLED = { position: 'absolute', fontSize: `${SAMPLE}px`, transitionProperty: 'none' };

/** How wide the text of `el` runs for each pixel of its font size. */
export function widthPerPixel(el) {
    const before = Object.fromEntries(Object.keys(SAMPLED).map((key) => [key, el.style[key]]));
    Object.assign(el.style, SAMPLED);
    const width = el.offsetWidth / SAMPLE;
    Object.assign(el.style, before);
    return width;
}

/** Settles once the type itself is there: measured before that, names come out wrong. */
export const typeReady = () => document.fonts.load(`800 ${SAMPLE}px Archivo`);
