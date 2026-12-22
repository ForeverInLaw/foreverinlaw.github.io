import { initDeskMusic } from './modules/desk-music.js';
import { initSheet } from './modules/sheet.js';
import { initLetters } from './modules/letters.js';
import { initScenes } from './modules/scenes.js';
import { initCredits } from './modules/credits.js';
import { initLinks } from './modules/links.js';
import { initWays } from './modules/ways.js';
import { initDawn } from './modules/dawn.js';
import { initAvatar } from './modules/avatar.js';
import { initEmailLinks } from './modules/email-links.js';
import { initGithubActivity } from './modules/github-activity.js';
import { stageGrind } from './modules/grind-reveal.js';
import { initLocalTime } from './modules/local-time.js';
import { prefersReducedMotion } from './modules/viewport.js';

document.addEventListener('DOMContentLoaded', () => {
    const lastCover = document.querySelector('.dawn .sleeve img');
    initDeskMusic({ onCover: (src) => { lastCover.src = src; } });
    initSheet();
    initLetters();
    initScenes();
    initCredits();
    initWays();
    initLinks();
    initAvatar();
    initEmailLinks();
    initGithubActivity().then(() => {
        if (!prefersReducedMotion()) stageGrind(document.querySelector('.grind'));
    });
    initLocalTime().catch((error) => console.error('No clock:', error));
    initDawn();
});
