// The creator profile: a display name, a short about line and up to ten
// "Elsewhere" links, kept in local prefs and baked into artifacts at build
// time. Pure: validation and cleaning only. No DOM, no storage.

export const PROFILE_LIMITS = { name: 40, bio: 140, bioHeading: 40, links: 10, label: 40 };

/**
 * A link URL as typed: trims, prepends https:// when no scheme is given,
 * and returns the normalised href - or null for anything that is not a
 * plain http(s) address with a dotted host and no embedded credentials.
 */
export function normalizeLinkUrl(raw) {
  const s = String(raw ?? '').trim();
  if (!s) return null;
  let url;
  try {
    url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : `https://${s}`);
  } catch {
    return null;
  }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) return null;
  if (!/^[a-z0-9-][a-z0-9.-]*\.[a-z0-9-]{2,}$/.test(url.hostname)) return null;
  return url.href;
}

const oneLine = (value, max) => String(value ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

/**
 * A profile safe to store and render: trimmed single-line fields within
 * their limits, and only links with both a label and a valid URL, capped
 * at ten. Accepts anything (absent prefs, an old shape) and never throws.
 */
export function cleanProfile(raw) {
  const links = (Array.isArray(raw?.links) ? raw.links : [])
    .map((l) => ({ label: oneLine(l?.label, PROFILE_LIMITS.label), url: normalizeLinkUrl(l?.url) }))
    .filter((l) => l.label && l.url)
    .slice(0, PROFILE_LIMITS.links);
  return {
    name: oneLine(raw?.name, PROFILE_LIMITS.name),
    bio: oneLine(raw?.bio, PROFILE_LIMITS.bio),
    bioHeading: oneLine(raw?.bioHeading, PROFILE_LIMITS.bioHeading),
    links,
  };
}
