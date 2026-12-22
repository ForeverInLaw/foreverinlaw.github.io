// Email addresses are kept in pieces in the markup, away from scrapers. Here
// they are put together, for whoever reads the link and whoever follows it.

const addressOf = ({ user, host, tld }) => `${user}@${host}.${tld}`;

export function initEmailLinks() {
    document.querySelectorAll('a[data-user][data-host]').forEach((link) => {
        const address = addressOf(link.dataset);
        const written = link.querySelector('[data-address]');
        if (written) written.textContent = address;
        link.addEventListener('click', (event) => {
            event.preventDefault();
            window.location.href = `mailto:${address}`;
        });
    });
}
