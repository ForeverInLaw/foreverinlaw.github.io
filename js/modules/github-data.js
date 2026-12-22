// assets/github.json (scripts/github-stats.mjs), asked for once: the
// sheet on the desk quotes it and the GitHub section draws the rest.

import { fetchJson } from './remote.js';

const DATA_URL = 'assets/github.json';

let request;

export const loadGithub = () => (request ??= fetchJson(DATA_URL, { cache: 'no-cache' }));

/**
 * What a commit's line says: the first of its message. A merge goes by the branch
 * it brought in: "Merge pull request #163 from org/branch" opens on words every
 * merge shares and leaves the telling part where a narrow line cuts it off.
 */
export function commitTitle(message) {
    const [title] = message.split('\n');
    const merge = /^Merge pull request #(\d+) from [^/]+\/(.+)$/.exec(title);
    return merge ? `Merge ${merge[2]} (#${merge[1]})` : title;
}
