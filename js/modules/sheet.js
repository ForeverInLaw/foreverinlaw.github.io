// The printout on the desk: the year on GitHub in one number, the latest
// commits and the months, as a line printer would have them. Lines are written
// whole; the paper is as wide as it is and cuts them (desk.css).

import { calendarDays } from './day-label.js';
import { commitTitle, loadGithub } from './github-data.js';

const COMMITS = 5;
const MONTHS = 6;
// How many marks the longest month is drawn with.
const LONGEST = 24;

/** Contributions by month out of the days of the year, the latest month first. */
export function monthsOf({ start, counts }) {
    const dayAt = calendarDays(start);
    const months = new Map();
    counts.forEach((count, day) => {
        const month = dayAt(day).toISOString().slice(0, 7);
        months.set(month, (months.get(month) ?? 0) + count);
    });
    return [...months].map(([month, count]) => ({ month, count })).reverse();
}

const line = (text) => Object.assign(document.createElement('li'), { textContent: text });

const commitLine = ({ url, message }) => line(`${url.split('/').at(-1).slice(0, 7)} ${commitTitle(message)}`);

function monthLines(calendar) {
    const months = monthsOf(calendar).slice(0, MONTHS);
    const most = Math.max(...months.map(({ count }) => count), 1);
    return months.map(({ month, count }) => {
        const name = new Date(month).toLocaleString('en', { month: 'short', timeZone: 'UTC' });
        return line(`${name} ${String(count).padStart(5)} ${'#'.repeat(Math.ceil((count / most) * LONGEST))}`);
    });
}

/** Prints the year on `sheet`. */
function print(sheet, { totals, commits, calendar }) {
    const rest = `${totals.pullRequests} PRs, ${totals.issues} issues, ${totals.repos} repos`;
    sheet.querySelector('.sheet__total').textContent = totals.commits;
    sheet.querySelector('.sheet__rest').textContent = rest;
    sheet.querySelector('.sheet__commits').replaceChildren(...commits.slice(0, COMMITS).map(commitLine));
    sheet.querySelector('.sheet__months').replaceChildren(...monthLines(calendar));
    // Said for what it means, not for how it is printed.
    sheet.ariaLabel = `The year on GitHub: ${totals.commits} commits, ${rest}`;
}

export async function initSheet() {
    const sheet = document.querySelector('.desk .sheet');
    if (!sheet) return;
    try {
        print(sheet, await loadGithub());
    } catch (error) {
        console.error('Nothing to print:', error);
        sheet.querySelector('.sheet__rest').textContent = 'fatal: no answer from GitHub';
    }
}
