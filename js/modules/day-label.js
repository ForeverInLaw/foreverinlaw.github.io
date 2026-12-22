// The days of the year of contributions: when each was, and how it reads.

const DAY_MS = 86_400_000;

const dateFormat = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

/** `dayAt(index)` for a calendar starting on `start` ("2026-01-31"): the date of its day `index`. */
export function calendarDays(start) {
    const startMs = Date.parse(`${start}T00:00:00Z`);
    return (i) => new Date(startMs + i * DAY_MS);
}

/** "12 contributions on Sun, 2 Nov 2026". */
export const describeDay = (count, date) =>
    `${count ? count.toLocaleString('en') : 'No'} contribution${count === 1 ? '' : 's'} on ${dateFormat.format(date)}`;
