import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PUBLISH_FOLDER,
  walkSlug,
  nextBuildSlug,
  normalizeSitename,
  normalizeSiteBase,
  siteLabel,
  siteKind,
  siteBaseFromPrefs,
  siteTargets,
  uploadSteps,
  defaultDescription,
  ogHeadHtml,
  publishedEntries,
  indexHtml,
  feedXml,
  siteRingJson,
} from '../public/lib/publish.js';

// Local-time constructors keep these fixtures timezone-independent.
const STARTED = new Date(2026, 9, 4, 12).getTime(); // Oct 4 2026, local noon

const WALK = {
  id: 'walk-1796941200000',
  seed: 'moss-fern-quartz',
  started: STARTED,
  voice: 'crow',
  distanceM: 3200,
  stops: [
    { seq: 0, reachedAt: STARTED + 600000, approached: false },
    { seq: 1, reachedAt: STARTED + 700000, approached: false },
    { seq: 2, reachedAt: STARTED + 800000, approached: false },
    { seq: 3, reachedAt: STARTED + 900000, approached: false },
    { seq: 4, reachedAt: STARTED + 1000000, approached: false },
  ],
};

test('PUBLISH_FOLDER is the fixed upload folder', () => {
  assert.equal(PUBLISH_FOLDER, 'aimless');
});

test('walkSlug is stable for the same walk and matches the format', () => {
  const slug = walkSlug(WALK);
  assert.equal(slug, walkSlug(WALK));
  assert.match(slug, /^walk-\d{8}-[a-z0-9]{1,6}$/);
});

test('walkSlug differs for ids 1 ms apart', () => {
  const a = walkSlug({ ...WALK, id: 'walk-1796941200000' });
  const b = walkSlug({ ...WALK, id: 'walk-1796941200001' });
  assert.notEqual(a, b);
});

test('walkSlug takes the date from started, not from the id ms', () => {
  const slug = walkSlug(WALK);
  assert.equal(slug.slice(0, 13), 'walk-20261004');
  // id ms (1796941200000) is a different date than `started`.
  const idDate = new Date(1796941200000);
  assert.notEqual(
    `${idDate.getFullYear()}${String(idDate.getMonth() + 1).padStart(2, '0')}${String(idDate.getDate()).padStart(2, '0')}`,
    '20261004',
  );
});

test('walkSlug tail is the base36 of the id digits', () => {
  const slug = walkSlug(WALK);
  const expected = Number('1796941200000').toString(36).slice(-6);
  assert.equal(slug, `walk-20261004-${expected}`);
});

test('walkSlug falls back to the seed when the id has no digits', () => {
  const slug = walkSlug({ ...WALK, id: 'walk-x', seed: 'Moss-Fern-Quartz!' });
  assert.equal(slug, 'walk-20261004-mossfe');
  assert.match(slug, /^walk-\d{8}-[a-z0-9]{1,6}$/);
});

test('nextBuildSlug is the plain slug for a walk with no builds', () => {
  for (const neocities of [undefined, null, {}]) {
    assert.equal(nextBuildSlug({ ...WALK, neocities }), walkSlug(WALK), JSON.stringify(neocities));
  }
});

test('nextBuildSlug appends the next build number after completed builds', () => {
  const walk = {
    ...WALK,
    neocities: { builds: 1, slug: walkSlug(WALK), pageUrl: 'https://rob.neocities.org/aimless/x.html' },
  };
  assert.equal(nextBuildSlug(walk), `${walkSlug(WALK)}-2`);
  assert.equal(nextBuildSlug({ ...walk, neocities: { ...walk.neocities, builds: 2 } }), `${walkSlug(WALK)}-3`);
});

test('normalizeSitename trims, lowercases and accepts hyphens', () => {
  assert.equal(normalizeSitename('  My-Site  '), 'my-site');
  assert.equal(normalizeSitename('rob'), 'rob');
  assert.equal(normalizeSitename('a'), 'a');
});

test('normalizeSitename strips a pasted scheme, domain suffix and slash', () => {
  assert.equal(normalizeSitename('x.neocities.org'), 'x');
  assert.equal(normalizeSitename('https://x.neocities.org/'), 'x');
  assert.equal(normalizeSitename('http://X.Neocities.ORG/'), 'x');
});

test('normalizeSitename rejects invalid names', () => {
  for (const bad of ['-x', 'x-', 'a b', '', '  ', 'x'.repeat(33), 'x..y', 'x_y', null, undefined]) {
    assert.equal(normalizeSitename(bad), null, JSON.stringify(bad));
  }
});

test('normalizeSitename accepts 32 chars', () => {
  assert.equal(normalizeSitename('x'.repeat(32)), 'x'.repeat(32));
});

test('siteTargets builds urls, paths and names for a Neocities base', () => {
  assert.deepEqual(siteTargets('https://rob.neocities.org/', 'walk-20261004-abc'), {
    pageUrl: 'https://rob.neocities.org/aimless/walk-20261004-abc.html',
    imageUrl: 'https://rob.neocities.org/aimless/walk-20261004-abc.jpg',
    indexUrl: 'https://rob.neocities.org/aimless/',
    htmlPath: 'aimless/walk-20261004-abc.html',
    imagePath: 'aimless/walk-20261004-abc.jpg',
    htmlName: 'walk-20261004-abc.html',
    imageName: 'walk-20261004-abc.jpg',
  });
});

test('siteTargets keeps a subpath base (GitHub Pages project site)', () => {
  const t = siteTargets('https://rob.github.io/walks/', 'walk-x');
  assert.equal(t.pageUrl, 'https://rob.github.io/walks/aimless/walk-x.html');
  assert.equal(t.imageUrl, 'https://rob.github.io/walks/aimless/walk-x.jpg');
  assert.equal(t.indexUrl, 'https://rob.github.io/walks/aimless/');
  assert.equal(t.htmlPath, 'aimless/walk-x.html');
});

test('normalizeSiteBase treats a bare name as Neocities shorthand', () => {
  assert.equal(normalizeSiteBase('rob'), 'https://rob.neocities.org/');
  assert.equal(normalizeSiteBase('  My-Site '), 'https://my-site.neocities.org/');
  assert.equal(normalizeSiteBase('bad_name'), null);
});

test('normalizeSiteBase accepts addresses with or without a scheme', () => {
  assert.equal(normalizeSiteBase('rob.neocities.org'), 'https://rob.neocities.org/');
  assert.equal(normalizeSiteBase('https://Rob.Neocities.ORG'), 'https://rob.neocities.org/');
  assert.equal(normalizeSiteBase('rob.github.io/walks'), 'https://rob.github.io/walks/');
  assert.equal(normalizeSiteBase('https://example.com/a/b//'), 'https://example.com/a/b/');
  assert.equal(normalizeSiteBase('example.com:8443'), 'https://example.com:8443/');
});

test('normalizeSiteBase keeps a typed http scheme', () => {
  assert.equal(normalizeSiteBase('http://example.com/'), 'http://example.com/');
});

test('normalizeSiteBase drops a pasted index.html, aimless folder, query and hash', () => {
  assert.equal(normalizeSiteBase('https://rob.neocities.org/aimless/'), 'https://rob.neocities.org/');
  assert.equal(normalizeSiteBase('rob.github.io/walks/aimless/index.html'), 'https://rob.github.io/walks/');
  assert.equal(normalizeSiteBase('https://example.com/index.html?x=1#y'), 'https://example.com/');
});

test('normalizeSiteBase rejects what cannot be a public site address', () => {
  for (const bad of ['', '  ', null, undefined, 'ftp://example.com', 'localhost:8080', 'https://localhost/',
    'https://user:pw@example.com/', 'exa mple.com', 'https://x..y/', 'javascript:alert(1)']) {
    assert.equal(normalizeSiteBase(bad), null, JSON.stringify(bad));
  }
});

test('siteLabel strips the scheme and trailing slash', () => {
  assert.equal(siteLabel('https://rob.neocities.org/'), 'rob.neocities.org');
  assert.equal(siteLabel('http://rob.github.io/walks/'), 'rob.github.io/walks');
});

test('siteKind recognises Neocities and GitHub Pages hosts', () => {
  assert.equal(siteKind('https://rob.neocities.org/'), 'neocities');
  assert.equal(siteKind('https://rob.github.io/walks/'), 'github');
  assert.equal(siteKind('https://example.com/'), 'other');
  assert.equal(siteKind('https://neocities.org.example.com/'), 'other');
});

test('siteBaseFromPrefs migrates the old Neocities sitename pref', () => {
  assert.equal(siteBaseFromPrefs({ neocitiesSitename: 'rob' }), 'https://rob.neocities.org/');
  assert.equal(siteBaseFromPrefs({ siteBase: 'https://example.com/', neocitiesSitename: 'rob' }), 'https://example.com/');
  assert.equal(siteBaseFromPrefs({ neocitiesSitename: '' }), '');
  assert.equal(siteBaseFromPrefs({}), '');
  assert.equal(siteBaseFromPrefs(undefined), '');
});

test('uploadSteps tailors the hand-off to the host', () => {
  const neo = uploadSteps('https://rob.neocities.org/');
  assert.equal(neo.link.url, 'https://neocities.org/dashboard');
  assert.ok(neo.steps.some((s) => s.includes('aimless')));
  const gh = uploadSteps('https://rob.github.io/walks/');
  assert.equal(gh.link.url, 'https://github.com/rob?tab=repositories');
  const other = uploadSteps('https://example.com/blog/');
  assert.equal(other.link, null);
  assert.ok(other.steps[0].includes('example.com/blog'));
});

test('defaultDescription is the fixed hashtag, date, distance, voice, tagline format', () => {
  assert.equal(
    defaultDescription(WALK),
    '#aimlesswalk October 4, 2026, 3.2 km. Voice of The Crow. Go Nowhere. Somewhere.',
  );
});

test('defaultDescription omits distance when distanceM is null or undefined', () => {
  for (const distanceM of [null, undefined]) {
    assert.equal(
      defaultDescription({ ...WALK, distanceM }),
      '#aimlesswalk October 4, 2026. Voice of The Crow. Go Nowhere. Somewhere.',
    );
  }
});

test('defaultDescription omits the voice sentence for none, myvoice and absent', () => {
  for (const voice of ['none', 'myvoice', undefined, null]) {
    assert.equal(
      defaultDescription({ ...WALK, voice }),
      '#aimlesswalk October 4, 2026, 3.2 km. Go Nowhere. Somewhere.',
      String(voice),
    );
  }
});

const OG = {
  title: 'A walk on October 4, 2026',
  description: 'A walk on October 4, 2026, 3.2 km, 5 of 5 stops reached.',
  url: 'https://rob.neocities.org/aimless/walk-20261004-abc.html',
  imageUrl: 'https://rob.neocities.org/aimless/walk-20261004-abc.jpg',
  width: 1200,
  height: 630,
  alt: 'A walk trace',
};

test('ogHeadHtml emits every tag exactly once', () => {
  const html = ogHeadHtml(OG);
  const expected = [
    '<meta name="description"',
    'property="og:type"',
    'property="og:title"',
    'property="og:description"',
    'property="og:url"',
    'property="og:image"',
    'property="og:image:type"',
    'property="og:image:width"',
    'property="og:image:height"',
    'property="og:image:alt"',
    'name="twitter:card"',
    'name="twitter:title"',
    'name="twitter:description"',
  ];
  for (const tag of expected) {
    assert.equal(html.split(tag).length - 1, 1, tag);
  }
  // og:image prefix also matches og:image:* tags, so count lines instead.
  assert.equal(html.split('property="og:image"').length - 1, 1);
  assert.equal(html.split('name="twitter:image"').length - 1, 1);
});

test('ogHeadHtml sets the fixed values', () => {
  const html = ogHeadHtml(OG);
  assert.ok(html.includes('<meta property="og:type" content="website">'));
  assert.ok(html.includes('<meta property="og:image:type" content="image/jpeg">'));
  assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'));
  assert.ok(html.includes('<meta property="og:image:width" content="1200">'));
  assert.ok(html.includes('<meta property="og:image:height" content="630">'));
});

test('ogHeadHtml escapes quotes and angle brackets in values', () => {
  const html = ogHeadHtml({ ...OG, title: 'He said "hi" <now>' });
  assert.ok(html.includes('He said &quot;hi&quot; &lt;now&gt;'));
  assert.ok(!html.includes('"hi"'));
  assert.ok(!html.includes('<now>'));
});

test('ogHeadHtml without url/imageUrl keeps the always tags and drops the rest', () => {
  const html = ogHeadHtml({ title: OG.title, description: OG.description });
  for (const tag of [
    '<meta name="description"',
    'property="og:type"',
    'property="og:title"',
    'property="og:description"',
    'name="twitter:card"',
    'name="twitter:title"',
    'name="twitter:description"',
  ]) {
    assert.equal(html.split(tag).length - 1, 1, tag);
  }
  for (const tag of [
    'property="og:url"',
    'property="og:image"',
    'name="twitter:image"',
  ]) {
    assert.ok(!html.includes(tag), tag);
  }
});

test('ogHeadHtml emits og:url alone when only url is supplied', () => {
  const html = ogHeadHtml({ title: OG.title, description: OG.description, url: OG.url });
  assert.equal(html.split('property="og:url"').length - 1, 1);
  assert.ok(!html.includes('property="og:image"'));
  assert.ok(!html.includes('name="twitter:image"'));
});

const PUB = { base: 'https://rob.neocities.org/', slug: walkSlug(WALK), builds: 1, builtAt: STARTED + 999999, indexed: true };

test('publishedEntries keeps only indexed walks, newest first', () => {
  const older = { ...WALK, id: 'walk-1796941200001', neocities: { ...PUB, slug: 'walk-a', builtAt: 100 } };
  const newer = { ...WALK, id: 'walk-1796941200002', neocities: { ...PUB, slug: 'walk-b', builtAt: 200 } };
  const unpublished = { ...WALK, id: 'walk-1796941200003' };
  const builtButUnlisted = { ...WALK, id: 'walk-1796941200004', neocities: { ...PUB, slug: 'walk-c', indexed: false } };
  const legacyBlock = { ...WALK, id: 'walk-1796941200005', neocities: { ...PUB, slug: 'walk-d' } };
  delete legacyBlock.neocities.indexed;
  const entries = publishedEntries([unpublished, builtButUnlisted, legacyBlock, older, newer]);
  assert.deepEqual(entries.map((e) => e.slug), ['walk-b', 'walk-a']);
  assert.equal(entries[0].title, WALK.seed);
});

test('publishedEntries falls back to started and to defaultDescription', () => {
  const noBuilds = { ...WALK, neocities: { slug: 'walk-x', indexed: true } };
  const [entry] = publishedEntries([noBuilds]);
  assert.equal(entry.builtAt, STARTED);
  assert.equal(entry.description, defaultDescription(WALK));
});

test('publishedEntries ignores a legacy stored description', () => {
  const legacy = { ...WALK, neocities: { ...PUB, description: 'old hand-written text' } };
  const [entry] = publishedEntries([legacy]);
  assert.equal(entry.description, defaultDescription(WALK));
  const xml = feedXml([entry], { base: PUB.base, now: STARTED });
  assert.ok(!xml.includes('old hand-written text'));
});

test('indexHtml is a script-free document with relative links and thumbs', () => {
  const entries = publishedEntries([{ ...WALK, neocities: PUB }]);
  const html = indexHtml(entries);
  assert.ok(!html.includes('<script'));
  assert.ok(html.startsWith('<!DOCTYPE html>'));
  assert.ok(html.includes(`href="${PUB.slug}.html"`));
  assert.ok(html.includes(`src="${PUB.slug}.jpg"`));
  assert.ok(!html.includes('neocities.org/aimless')); // no absolute URLs in the body
});

test('indexHtml escapes titles and renders no descriptions', () => {
  const html = indexHtml([{ slug: 's', title: 'a<b>"c"', started: STARTED, builtAt: 1, description: 'x < y' }]);
  assert.ok(!html.includes('a<b>'));
  assert.ok(html.includes('a&lt;b&gt;'));
  assert.ok(!html.includes('x < y') && !html.includes('x &lt; y'));
});

test('indexHtml head carries the app icon link tags', () => {
  const html = indexHtml([]);
  assert.ok(html.includes('<link rel="icon" href="data:image/png;base64,'));
  assert.ok(html.includes('<link rel="apple-touch-icon" href="data:image/png;base64,'));
});

test('indexHtml header matches walk pages: wordmark, then the display name as h1', () => {
  const named = indexHtml([], { name: 'Rob & co', subtitle: 'walks on rob.neocities.org' });
  assert.ok(named.includes('<a class="wordmark" href="https://aimless.earth">aimless</a>\n  <h1>Rob &amp; co</h1>'));
  assert.ok(named.includes('<title>Rob &amp; co - Aimless walks</title>'));
  assert.ok(!named.includes('data:image/svg+xml'), 'no sigil');
  const plain = indexHtml([]);
  assert.ok(plain.includes('class="wordmark"') && !plain.includes('<h1>'));
  assert.ok(plain.includes('<title>Aimless walks</title>'));
});

test('indexHtml renders an empty state with no entries', () => {
  const html = indexHtml([]);
  assert.ok(html.includes('No walks yet.'));
  assert.ok(!html.includes('class="idx-walk"'));
});

test('indexHtml head advertises feed.xml for feed readers', () => {
  const html = indexHtml([]);
  assert.ok(html.includes('<link rel="alternate" type="application/rss+xml" href="feed.xml"'));
});

test('feedXml emits a valid RSS 2.0 channel with absolute links', () => {
  const entries = publishedEntries([{ ...WALK, neocities: PUB }]);
  const xml = feedXml(entries, { base: 'https://rob.neocities.org/', now: STARTED });
  assert.ok(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.ok(xml.includes('<rss version="2.0"'));
  assert.ok(xml.includes('<title>Aimless walks on rob.neocities.org</title>'));
  assert.ok(xml.includes('<link>https://rob.neocities.org/aimless/</link>'));
  assert.ok(xml.includes('<atom:link href="https://rob.neocities.org/aimless/feed.xml" rel="self"'));
  const itemUrl = `https://rob.neocities.org/aimless/${PUB.slug}.html`;
  assert.ok(xml.includes(`<link>${itemUrl}</link>`));
  assert.ok(xml.includes(`<guid isPermaLink="true">${itemUrl}</guid>`));
  assert.ok(xml.includes(`<title>${WALK.seed}</title>`));
  assert.ok(xml.includes('<pubDate>'));
  assert.ok(xml.includes('GMT</pubDate>'));
  // no relative links anywhere
  assert.ok(!xml.includes(`<link>${PUB.slug}`));
});

test('feedXml builds absolute URLs under a subpath base too', () => {
  const xml = feedXml([{ slug: 'walk-a', title: 't', started: STARTED, builtAt: STARTED, description: 'd' }],
    { base: 'https://user.github.io/repo/', now: STARTED });
  assert.ok(xml.includes('<link>https://user.github.io/repo/aimless/</link>'));
  assert.ok(xml.includes('<link>https://user.github.io/repo/aimless/walk-a.html</link>'));
});

test('feedXml escapes XML in titles and descriptions', () => {
  const xml = feedXml([{ slug: 's', title: 'a<b&"c"', started: STARTED, builtAt: 1, description: 'x < y & z' }], { base: 'https://x.example/', now: STARTED });
  assert.ok(!xml.includes('a<b&'));
  assert.ok(xml.includes('a&lt;b&amp;&quot;c&quot;'));
  assert.ok(xml.includes('x &lt; y &amp; z'));
});

test('feedXml with no entries is still a well-formed empty channel', () => {
  const xml = feedXml([], { base: 'https://x.example/', now: STARTED });
  assert.ok(xml.includes('<channel>'));
  assert.ok(!xml.includes('<item>'));
  assert.ok(xml.includes('</rss>'));
});

test('ogHeadHtml adds the RSS discovery link only when feedUrl is given', () => {
  const withFeed = ogHeadHtml({ title: 'T', description: 'D', feedUrl: 'https://x.example/aimless/feed.xml' });
  assert.ok(withFeed.includes('<link rel="alternate" type="application/rss+xml" href="https://x.example/aimless/feed.xml"'));
  const withoutFeed = ogHeadHtml({ title: 'T', description: 'D' });
  assert.ok(!withoutFeed.includes('rel="alternate"'));
});



test('siteRingJson lists only ring-ticked published walks', () => {
  const ringWalk = {
    ...WALK,
    seed: 'in the ring',
    neocities: { slug: 'walk-20261004-k3f9z2', ring: true, indexed: false },
  };
  const listedNotRing = {
    ...WALK,
    id: 'walk-1796941200001',
    neocities: { slug: 'walk-20261004-000001', ring: false, indexed: true },
  };
  const ringNotBuilt = { ...WALK, id: 'walk-1796941200002', neocities: { ring: true } };
  const manifest = JSON.parse(siteRingJson([ringWalk, listedNotRing, ringNotBuilt]));
  assert.equal(manifest.version, 1);
  assert.deepEqual(manifest.walks, [{ slug: 'walk-20261004-k3f9z2', title: 'in the ring', date: '2026-10-04' }]);
});

test('siteRingJson keeps the rebuild -N suffix and sorts by slug', () => {
  const walks = [
    { ...WALK, id: 'walk-1796941200002', neocities: { slug: 'walk-20261005-bbbb02', ring: true } },
    { ...WALK, neocities: { slug: 'walk-20261004-k3f9z2-2', ring: true } },
  ];
  const manifest = JSON.parse(siteRingJson(walks));
  assert.deepEqual(manifest.walks.map((w) => w.slug), ['walk-20261004-k3f9z2-2', 'walk-20261005-bbbb02']);
  assert.equal(manifest.walks[0].date, '2026-10-04');
});

test('siteRingJson is null when nothing is in the ring', () => {
  assert.equal(siteRingJson([]), null);
  assert.equal(siteRingJson([{ ...WALK, neocities: { slug: 'walk-20261004-k3f9z2', indexed: true } }]), null);
});

test('siteRingJson keepEmpty emits an empty manifest so leaving the ring can be uploaded', () => {
  const unticked = [{ ...WALK, neocities: { slug: 'walk-20261004-k3f9z2', ring: false, indexed: true } }];
  const manifest = JSON.parse(siteRingJson(unticked, { keepEmpty: true }));
  assert.deepEqual(manifest, { version: 1, walks: [] });
  assert.equal(siteRingJson(unticked), null);
});
