/**
 * Live clocks in the HUD.
 *
 * Rendered as `--:--` in the HTML rather than a build-time value: this is a
 * static site, so a server-rendered time would be the time the site was
 * *deployed*, which is worse than obviously-empty.
 */
const nodes = Array.from(document.querySelectorAll<HTMLElement>('[data-clock]'));

if (nodes.length > 0) {
  const formatters = new Map<string, Intl.DateTimeFormat>();

  const formatterFor = (zone: string): Intl.DateTimeFormat => {
    let f = formatters.get(zone);
    if (!f) {
      f = new Intl.DateTimeFormat('en-GB', {
        timeZone: zone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      formatters.set(zone, f);
    }
    return f;
  };

  const tick = () => {
    const now = new Date();
    for (const node of nodes) {
      const zone = node.dataset.clock;
      if (!zone) continue;
      node.textContent = formatterFor(zone).format(now);
    }
  };

  tick();

  // Align to the next minute boundary, then tick once a minute. Polling every
  // second to render minutes would be 60x the wakeups for no visible gain.
  const msToNextMinute = 60_000 - (Date.now() % 60_000);
  setTimeout(() => {
    tick();
    setInterval(tick, 60_000);
  }, msToNextMinute);
}
