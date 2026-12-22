// What time it is for the author, wherever the page has a clock ([data-clock]),
// with a word on what that hour is worth ([data-clock-state]). The zone is the one the commits are told in
// (github-data.js); until it is known the clock is blank. Runs on a 1s interval, paused when the tab is
// hidden. Minute and hour changes go through swapText (.t-text-swap), which
// changes the text at once for anyone who asked for less motion.
import { loadGithub } from './github-data.js';
import { swapText } from './text-swap.js';

export async function initLocalTime() {
    const clocks = document.querySelectorAll('[data-clock]');
    const states = document.querySelectorAll('[data-clock-state]');
    if (!clocks.length) return;

    const { hours: { timeZone } } = await loadGithub();
    const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone });

    const stateFor = (hour) => {
        if (hour >= 0 && hour < 5) return 'peak hours';
        if (hour >= 5 && hour < 9) return 'too early';
        if (hour >= 9 && hour < 18) return 'daylight wasted';
        if (hour >= 18 && hour < 22) return 'warming up';
        return 'almost time'; // 22–24
    };

    let timerId = 0;

    const tick = () => {
        const hhmm = clock.format(new Date());
        // swapText leaves alone what already reads right.
        clocks.forEach((time) => {
            time.dateTime = hhmm;
            swapText(time, hhmm);
        });
        states.forEach((state) => swapText(state, stateFor(Number(hhmm.slice(0, 2)))));
    };

    const start = () => {
        if (timerId) return;
        tick();
        timerId = window.setInterval(tick, 1000);
    };

    const stop = () => {
        if (!timerId) return;
        clearInterval(timerId);
        timerId = 0;
    };

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
        else start();
    });

    start();
}
