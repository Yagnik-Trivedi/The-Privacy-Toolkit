// Removes tracking from links. Nothing is opened or sent anywhere.
const TRACKERS = /^(utm_\w+|fbclid|gclid|gbraid|wbraid|dclid|msclkid|yclid|twclid|ttclid|igshid|igsh|mc_cid|mc_eid|_hsenc|_hsmi|mkt_tok|vero_id|oly_enc_id|oly_anon_id)$/i;

// Names too common to remove everywhere: only on these sites.
const BY_SITE = [
  [/(^|\.)(youtube\.com|youtu\.be|spotify\.com)$/, /^(si|feature|pp)$/],
  [/(^|\.)(x|twitter)\.com$/, /^(s|t|ref_src|ref_url)$/],
];

// Links that only pass you on: the real address is in one of their parameters.
const WRAPPERS = [
  [/^www\.google\.[a-z.]+$/, '/url', ['q', 'url']],
  [/^lm?\.(facebook|instagram|messenger)\.com$/, '/', ['u']],
  [/^www\.youtube\.com$/, '/redirect', ['q']],
];

const web = (text) => {
  try {
    const u = new URL(text);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u : null;
  } catch { return null; }
};

function unwrap(u) {
  const w = WRAPPERS.find(([host, path]) => host.test(u.hostname) && u.pathname.startsWith(path));
  return w && w[2].map((name) => web(u.searchParams.get(name))).find(Boolean);
}

/** { url, removed } for a web address, or null when the text isn't one. */
export function cleanLink(text) {
  const words = text.trim();
  let u = web(words) || (/^[\w-]+(\.[\w-]+)+([/?#]|$)/.test(words) ? web(`https://${words}`) : null);
  if (!u) return null;
  const removed = [];
  for (let next = unwrap(u); next && removed.length < 5; next = unwrap(u)) {
    removed.push(`${u.hostname} redirect`);
    u = next;
  }
  const site = BY_SITE.find(([host]) => host.test(u.hostname));
  // Cut the text itself: writing searchParams back would change the parameters that stay.
  const kept = u.search.slice(1).split('&').filter((part) => {
    let name = part.split('=')[0];
    try { name = decodeURIComponent(name); } catch { /* keep it as written */ }
    if (!TRACKERS.test(name) && !site?.[1].test(name)) return true;
    removed.push(name);
    return false;
  });
  if (removed.length) u.search = kept.join('&');
  return { url: u.href, removed };
}
