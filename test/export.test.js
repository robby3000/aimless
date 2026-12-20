import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildHTMLExport, voiceName, formatWalkDate, parseMyVoiceText } from '../public/lib/export.js';
import { traceSVG } from '../public/lib/markup.js';
import { ogHeadHtml } from '../public/lib/publish.js';
import { SKINS, getSkin, BASE_CSS, PRINT_CSS } from '../public/lib/skins.js';

const WALK = {
  id: 'walk-1',
  seed: 'moss-fern-quartz',
  started: 1750000000000,
  voice: 'crow',
  budgetMin: 45,
  origin: { lat: 55.8642, lng: -4.2518 },
  distanceM: 1234,
  stops: [
    { seq: 0, lat: 55.87, lng: -4.25, reachedAt: 1750000600000, approached: false, cardText: 'First card.' },
    // An approached stop also has reachedAt set - reachStop stamps both.
    { seq: 1, lat: 55.86, lng: -4.24, reachedAt: 1750000700000, approached: true, cardText: 'Second card.' },
  ],
  trace: [{ lat: 55.8642, lng: -4.2518 }, { lat: 55.87, lng: -4.25 }],
  gaveUp: false,
};

const INNER_WALK = {
  ...WALK,
  id: 'walk-inner',
  voice: 'inner',
  stops: [
    {
      seq: 0, lat: 51.51, lng: -0.13, reachedAt: 1750000600000, approached: false,
      cardText: 'Sky pours without end,\nhold the line, let it unfold\ndawn keeps its own word.',
      hexagram: { number: 1, title: 'The Making', glyph: '䷀' },
    },
  ],
};

test('buildHTMLExport embeds a rendered data URL as-is', async () => {
  const dataUrl = 'data:image/jpeg;base64,QUJD';
  const html = await buildHTMLExport(WALK, [{ stopSeq: 0, dataUrl }], '<svg></svg>');
  assert.ok(html.includes(`src="${dataUrl}"`));
  assert.ok(html.includes('First card.'));
  assert.ok(html.includes('moss-fern-quartz'));
});

test('buildHTMLExport skips photos without a rendered dataUrl', async () => {
  // The caller renders photos through the engine first; anything without a
  // dataUrl (e.g. an unreadable legacy IndexedDB blob) is omitted.
  const html = await buildHTMLExport(WALK, [{ stopSeq: 0, blob: new Blob(['x']) }], '<svg></svg>');
  assert.ok(!html.includes('<img src='));
  assert.ok(html.includes('First card.'));
});

test('buildHTMLExport works with no photos at all', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>');
  // 1 truly reached (stop 0), 1 approached (stop 1) — approached does not count.
  assert.ok(html.includes('1</b> of 2 stops reached'));
});

test('header shows the voice, the spelled-out date and the distance', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>');
  assert.ok(html.includes('<div class="walk-voice">Voice of The Crow</div>'));
  assert.ok(html.includes(`${formatWalkDate(WALK.started)}, 1.2 km`));
});

test('header omits the voice line and distance when the record lacks them', async () => {
  const old = { ...WALK, voice: undefined, distanceM: undefined };
  const html = await buildHTMLExport(old, [], '<svg></svg>');
  assert.ok(!html.includes('<div class="walk-voice">'));
  assert.ok(!html.includes('km</div>'));
});

test('a walk given up on does not say "Walk ended early"', async () => {
  const html = await buildHTMLExport({ ...WALK, gaveUp: true }, [], '<svg></svg>');
  assert.ok(!html.includes('Walk ended early'));
});

test('the summary does not include the "close as I can get" count', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>');
  const summary = html.match(/<div class="summary">([\s\S]*?)<\/div>/);
  assert.ok(summary);
  assert.doesNotMatch(summary[1], /close as I can get|%/);
});

test('the footer never carries a KML link (Neocities rejects .kml uploads)', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { includeKml: true, kmlHref: 'walk-abc.kml' });
  assert.ok(!html.includes('Export KML'));
  assert.ok(!html.includes('vnd.google-earth.kml'));
  assert.ok(!html.includes('.kml'));
});

test('the footer links the walk index when indexHref is given', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { indexHref: 'https://rob.neocities.org/aimless/' });
  assert.ok(html.includes('<a href="https://rob.neocities.org/aimless/">Walk index</a>'));
});

test('the footer omits the walk index link without indexHref', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>');
  assert.ok(!html.includes('Walk index'));
});

test('the footer links the RSS feed when feedHref is given, omits it otherwise', async () => {
  const withFeed = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { feedHref: 'https://rob.neocities.org/aimless/feed.xml' });
  assert.ok(withFeed.includes('<a href="https://rob.neocities.org/aimless/feed.xml">RSS</a>'));
  const withoutFeed = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { indexHref: 'https://rob.neocities.org/aimless/' });
  assert.ok(!withoutFeed.includes('feed.xml'));
});

test('the footer separates its items with a marked interpunct', async () => {
  const both = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', {
    indexHref: 'https://rob.neocities.org/aimless/',
    feedHref: 'https://rob.neocities.org/aimless/feed.xml',
  });
  const footer = both.slice(both.indexOf('<footer>'));
  assert.equal(footer.match(/<span class="footer-sep">·<\/span>/g).length, 2);
  const bare = await buildHTMLExport(WALK, [], '<svg></svg>');
  assert.ok(!bare.includes('footer-sep'));
});

test('the footer carries the webring links only when opts.ring is set', async () => {
  const ringed = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { ring: { slug: 'walk-20261004-k3f9z2' } });
  const footer = ringed.slice(ringed.indexOf('<footer>'));
  assert.ok(footer.includes('<nav class="ring">'));
  for (const dir of ['prev', 'random', 'next']) {
    assert.ok(footer.includes(`dir=${dir}`));
  }
  assert.ok(footer.includes('from=walk-20261004-k3f9z2'));
  assert.ok(footer.includes('<a href="https://aimless.earth/ring/">webring</a>'));
  const bare = await buildHTMLExport(WALK, [], '<svg></svg>');
  assert.ok(!bare.includes('class="ring"'));
  assert.ok(!bare.includes('aimless.earth/ring/'));
});

test('a ringed artifact is still script-free and filter-free', async () => {
  const html = await buildHTMLExport(WALK, [{ stopSeq: 0, dataUrl: 'data:image/jpeg;base64,QUJD' }], '<svg></svg>', '', 'sky', {
    ring: { slug: 'walk-20261004-k3f9z2' },
    indexHref: 'https://rob.neocities.org/aimless/',
    feedHref: 'https://rob.neocities.org/aimless/feed.xml',
  });
  assertNoScriptOrFilters(html);
});

test('the footer no longer says "self-contained"', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>');
  assert.ok(!html.includes('self-contained'));
});

test('the header opens with the aimless wordmark linking to aimless.earth, no logo', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>');
  const head = html.slice(html.indexOf('<header>'), html.indexOf('</header>'));
  assert.ok(head.startsWith('<header>\n  <a class="wordmark" href="https://aimless.earth">aimless</a>'));
  assert.ok(!html.includes('data:image/svg+xml'), 'the sigil image is gone');
  assert.ok(!head.includes('<h1>'), 'no display name, no heading');
});

test('the display name is the header h1, escaped, under the wordmark', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { profile: { name: 'Rob <S>' } });
  const head = html.slice(html.indexOf('<header>'), html.indexOf('</header>'));
  assert.ok(head.includes('aimless</a>\n  <h1>Rob &lt;S&gt;</h1>'));
  assert.ok(head.indexOf('<h1>') < head.indexOf('class="seed"'));
});

test('inner stops render glyph and title without "Hexagram" or the number', async () => {
  const html = await buildHTMLExport(INNER_WALK, [], '<svg></svg>');
  assert.ok(html.includes('<span class="glyph">䷀</span>'));
  assert.ok(html.includes('<span class="hex-title">The Making</span>'));
  assert.ok(!html.includes('Hexagram'));
  assert.ok(!html.includes('hex-num'));
});

test('haiku lines become one block element per line', async () => {
  const html = await buildHTMLExport(INNER_WALK, [], '<svg></svg>');
  assert.ok(html.includes('<span class="haiku-line">Sky pours without end,</span>'));
  assert.ok(html.includes('<span class="haiku-line">dawn keeps its own word.</span>'));
  assert.equal((html.match(/<span class="haiku-line">/g) || []).length, 3);
});

test('every stop emits a .stop-num element for skins to opt into', async () => {
  // Waypoint numbers are a per-skin dial: the markup always carries them
  // and BASE_CSS hides them; a skin reveals and styles its own numerals.
  const html = await buildHTMLExport(WALK, [], '<svg></svg>');
  assert.equal((html.match(/class="stop-num"/g) || []).length, WALK.stops.length);
  assert.ok(html.includes('<div class="stop-num">1</div>'));
});

test('every stop emits a radio pair + label surfaces for skins to opt into', async () => {
  // The expansion hook is a real input pair: exports are script-free, so
  // CSS :checked ~ needs it physically present. Same-named radios give
  // single-open for free. Labels are the tap surfaces — label->input
  // activation works on iOS versions that ignore taps on styled inputs.
  // BASE_CSS hides all four hooks.
  const html = await buildHTMLExport(WALK, [], '<svg></svg>');
  assert.equal((html.match(/class="stop-open"/g) || []).length, WALK.stops.length);
  assert.equal((html.match(/class="stop-shut"/g) || []).length, WALK.stops.length);
  assert.equal((html.match(/class="stop-face"/g) || []).length, WALK.stops.length);
  assert.equal((html.match(/class="stop-back"/g) || []).length, WALK.stops.length);
  for (const s of WALK.stops) {
    assert.ok(html.includes(`id="stopopen-${s.seq}"`), 'open input needs a unique id');
    assert.ok(html.includes(`for="stopopen-${s.seq}"`), 'face label must point at its input');
    assert.ok(html.includes(`for="stopshut-${s.seq}"`), 'back label must point at its input');
  }
});

test('every photo frame emits a .zoom-open/.zoom-shut radio pair', async () => {
  // Tap-to-enlarge hooks for skins that offer it (Chapters, Carousel):
  // same-named radios keep it single-open and let the second tap close.
  const html = await buildHTMLExport(WALK, [
    { stopSeq: 0, dataUrl: 'data:image/jpeg;base64,QUJD' },
    { stopSeq: 1, dataUrl: 'data:image/jpeg;base64,QUJD' },
  ], '<svg></svg>');
  assert.equal((html.match(/class="zoom-open"/g) || []).length, 2);
  assert.equal((html.match(/class="zoom-shut"/g) || []).length, 2);
});

test('the title block is wrapped in a header element', async () => {
  // Layout families (Chapters, Carousel) snap the whole header as one
  // screen, so the loose title elements need a shared wrapper.
  const html = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { profile: { name: 'Rob' } });
  const head = html.slice(html.indexOf('<header>'), html.indexOf('</header>'));
  assert.ok(head.includes('class="wordmark"') && head.includes('<h1>') && head.includes('class="seed"') && head.includes('class="summary"'));
  assert.ok(html.indexOf('</header>') < html.indexOf('<div class="trace">'), 'header must close before the trace');
});

test('every skin exports a timed draw with a script-free pause until entry', async () => {
  for (const skin of SKINS) {
    const svg = traceSVG(WALK, WALK.trace, skin.trace);
    const html = await buildHTMLExport(WALK, [], svg, skin.css, skin.icon);
    assert.doesNotMatch(html, /<script\b/i, skin.id);
    assert.match(html, /animation:tr-draw /, skin.id);
    assert.match(html, /animation:tr-pop /, skin.id);
    assert.match(html, /html \.trace svg\s*\{[^}]*animation-range: entry 0% entry 100%/, skin.id);
    assert.match(html, /@container style\([^)]+\)\s*\{\s*html \.trace \.tr-line,\s*html \.trace \.tr-dot\s*\{\s*animation-play-state: paused/, skin.id);
    assert.doesNotMatch(html, /\.tr-line[^{}]*\{[^}]*animation-timeline:\s*view\(/, skin.id);
    assert.match(html, /prefers-reduced-motion:reduce\),print\{\.tr-line\{stroke-dashoffset:0;animation:none/, skin.id);
    if (skin.id === 'carousel') {
      assert.match(html, /view-timeline:\s*--carousel-entry inline/);
      assert.match(html, /--trace-timeline:\s*--carousel-entry/);
    }
  }
});

test('Slab overrides the black base heading colour for both creator headings', async () => {
  const skin = getSkin('slab');
  const html = await buildHTMLExport(WALK, [], '<svg></svg>', skin.css, skin.icon, {
    profile: { bioHeading: 'Who', bio: 'Walker', links: [{ label: 'Site', url: 'https://example.org' }] },
  });
  assert.match(html, /<h2 class="creator-biohead">Who<\/h2>/);
  assert.match(html, /<h2>Elsewhere<\/h2>/);
  assert.match(html, /color: var\(--fg-dim\)[\s\S]*\.creator-biohead, \.creator-links h2\s*\{\s*color: inherit/);
});

test('walk intro renders escaped under the route, inside the trace block', async () => {
  // Inside .trace so snap-layout skins keep it on the route's own slide.
  const html = await buildHTMLExport({ ...WALK, intro: '  Rain <b>&</b>\n puddles  ' }, [], '<svg></svg>');
  assert.ok(html.includes('<div class="trace"><svg></svg><p class="walk-intro">Rain &lt;b&gt;&amp;&lt;/b&gt; puddles</p></div>'));
  assert.ok(!html.includes('<script'));
});

test('walk intro is omitted when empty or absent, and capped at 200 chars', async () => {
  for (const intro of [undefined, '', '   ']) {
    const html = await buildHTMLExport({ ...WALK, intro }, [], '<svg></svg>');
    assert.ok(!html.includes('class="walk-intro"'), String(intro));
  }
  const long = await buildHTMLExport({ ...WALK, intro: 'x'.repeat(250) }, [], '<svg></svg>');
  assert.ok(long.includes(`<p class="walk-intro">${'x'.repeat(200)}</p>`));
});

const PROFILE = {
  name: 'Rob',
  bio: 'Walks <slowly> & badly.',
  links: [
    { label: 'My "site"', url: 'rob.neocities.org' },
    { label: 'Sneaky', url: 'javascript:alert(1)' },
  ],
};

test('creator block renders the bio and Elsewhere links, escaped, before the footer', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { profile: PROFILE });
  const block = html.slice(html.indexOf('<section class="creator">'), html.indexOf('</section>'));
  assert.ok(block.includes('<p class="creator-bio">Walks &lt;slowly&gt; &amp; badly.</p>'));
  assert.ok(block.includes('<h2>Elsewhere</h2>'));
  assert.ok(block.includes('<a href="https://rob.neocities.org/" target="_blank" rel="noopener noreferrer">My &quot;site&quot;'));
  assert.ok(!html.includes('javascript:'), 'invalid links are dropped at build time');
  assert.ok(html.indexOf('</section>') < html.indexOf('<footer>'));
  assert.ok(!html.includes('<script'));
});

test('creator block honours the per-walk include flags', async () => {
  const noBio = await buildHTMLExport({ ...WALK, profileInclude: { bio: false, links: true } }, [], '<svg></svg>', '', 'sky', { profile: PROFILE });
  assert.ok(!noBio.includes('class="creator-bio"') && noBio.includes('<h2>Elsewhere</h2>'));
  const noLinks = await buildHTMLExport({ ...WALK, profileInclude: { bio: true, links: false } }, [], '<svg></svg>', '', 'sky', { profile: PROFILE });
  assert.ok(noLinks.includes('class="creator-bio"') && !noLinks.includes('<h2>Elsewhere</h2>'));
  const neither = await buildHTMLExport({ ...WALK, profileInclude: { bio: false, links: false } }, [], '<svg></svg>', '', 'sky', { profile: PROFILE });
  assert.ok(!neither.includes('class="creator"'));
});

test('creator block renders the optional bio heading escaped, only with the bio', async () => {
  const headed = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { profile: { ...PROFILE, bioHeading: 'Who <am> I?' } });
  assert.ok(headed.includes('<h2 class="creator-biohead">Who &lt;am&gt; I?</h2><p class="creator-bio">'));
  const headingOnly = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { profile: { bioHeading: 'Who am I?' } });
  assert.ok(!headingOnly.includes('<h2 class="creator-biohead">'));
  const bioHidden = await buildHTMLExport({ ...WALK, profileInclude: { bio: false, links: true } }, [], '<svg></svg>', '', 'sky', { profile: { ...PROFILE, bioHeading: 'Who am I?' } });
  assert.ok(!bioHidden.includes('<h2 class="creator-biohead">') && bioHidden.includes('<h2>Elsewhere</h2>'));
});

test('creator block is omitted without a profile, and Elsewhere without valid links', async () => {
  assert.ok(!(await buildHTMLExport(WALK, [], '<svg></svg>')).includes('class="creator"'));
  const badOnly = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', { profile: { bio: 'hi', links: [{ label: 'x', url: 'ftp://x.com' }] } });
  assert.ok(badOnly.includes('class="creator-bio"') && !badOnly.includes('<h2>Elsewhere</h2>'));
});

test('photos embed as plain img in a .photo-frame wrapper', async () => {
  const html = await buildHTMLExport(WALK, [{ stopSeq: 0, dataUrl: 'data:image/jpeg;base64,QUJD' }], '<svg></svg>');
  assert.ok(html.includes('<img src="data:image/jpeg;base64,QUJD" alt="photo">'));
  assert.ok(html.includes('.photo-frame'));
});

test('photo frames carry the image aspect ratio as --ar for skins', async () => {
  // Layout skins size frames exactly to the image (no letterboxing) via
  // aspect-ratio: var(--ar). Emitted only when the ratio is known.
  const withAr = await buildHTMLExport(WALK, [{ stopSeq: 0, dataUrl: 'data:image/jpeg;base64,QUJD', ar: 1.3333 }], '<svg></svg>');
  assert.ok(withAr.includes('<div class="photo-frame" style="--ar:1.3333">'));
  const without = await buildHTMLExport(WALK, [{ stopSeq: 0, dataUrl: 'data:image/jpeg;base64,QUJD' }], '<svg></svg>');
  assert.ok(!without.includes('--ar:'));
});

test('without title/headHtml the head is the plain keepsake head', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>');
  assert.ok(html.includes('<title>Aimless — Walk '));
  assert.ok(!html.includes('og:'));
  assert.ok(html.includes('initial-scale=1.0">\n<title>'));
});

test('export head carries the app icon link tags', async () => {
  const html = await buildHTMLExport(WALK, [], '<svg></svg>');
  assert.ok(html.includes('<link rel="icon" href="data:image/png;base64,'));
  assert.ok(html.includes('sizes="16x16"'));
  assert.ok(html.includes('sizes="32x32"'));
  assert.ok(html.includes('<link rel="apple-touch-icon" href="data:image/png;base64,'));
  assert.ok(html.indexOf('rel="icon"') > html.indexOf('<title>'), 'icons not after <title>');
  assert.ok(html.indexOf('rel="icon"') < html.indexOf('<style'), 'icons not before <style>');
});

test('opts.title and opts.headHtml reach the head', async () => {
  const headHtml = '<meta property="og:title" content="x">';
  const html = await buildHTMLExport(WALK, [], '<svg></svg>', '', 'sky', {
    title: 'quiet "grammar" <of> fences',
    headHtml,
  });
  assert.ok(html.includes('<title>quiet &quot;grammar&quot; &lt;of&gt; fences</title>'));
  assert.ok(!html.includes('Aimless — Walk'));
  assert.equal(html.split(headHtml).length - 1, 1);
  assert.ok(html.indexOf(headHtml) < html.indexOf('<style'), 'headHtml not before <style>');
});

test('exported artifacts carry no script or filter machinery', async () => {
  const dataUrl = 'data:image/jpeg;base64,QUJD';
  const photos = [{ stopSeq: 0, dataUrl }];
  const headHtml = ogHeadHtml({
    title: 'A walk',
    description: 'A walk on a day.',
    url: 'https://rob.neocities.org/aimless/walk-20261004-abc.html',
    imageUrl: 'https://rob.neocities.org/aimless/walk-20261004-abc.jpg',
    width: 1200,
    height: 630,
    alt: 'A walk trace',
  });
  for (const html of [
    await buildHTMLExport(WALK, photos, '<svg></svg>'),
    await buildHTMLExport(WALK, photos, '<svg></svg>', '', 'sky', { title: 'A walk', headHtml }),
  ]) {
    assertNoScriptOrFilters(html);
  }
});

function assertNoScriptOrFilters(html) {
  assert.ok(!html.includes('<script'));
  assert.ok(!html.includes('filter:'));
  assert.ok(!html.includes('url(#'));
  assert.ok(!html.includes('filter-step'));
  assert.ok(!html.includes('filter-defs'));
  assert.ok(!html.includes('filter-composite'));
  assert.ok(!html.includes('filter-overlay'));
  assert.ok(html.includes('<body>'));
  assert.equal((html.match(/data:image\/jpeg;base64,QUJD/g) || []).length, 1);
}

test('skin CSS filter declarations are stripped from the embedded styles', async () => {
  const skin = 'img { border: 2px solid #33ff33; border-radius: 0; filter: contrast(1.1); }';
  const html = await buildHTMLExport(WALK, [], '<svg></svg>', skin);
  assert.ok(html.includes('border: 2px solid #33ff33'));
  assert.ok(!html.includes('filter:'));
});

test('skin CSS precedes the print reset so paper output wins', async () => {
  // Browsers drop backgrounds when printing; a dark skin's pale body text
  // must not outrank PRINT_CSS's "black on white" or exports print
  // unreadably.
  const skin = 'body { color: #e0d7ff; }';
  const html = await buildHTMLExport(WALK, [], '<svg></svg>', skin);
  const skinAt = html.indexOf('#e0d7ff');
  const printAt = html.indexOf('@media print');
  assert.ok(skinAt > -1 && printAt > -1);
  assert.ok(skinAt < printAt, 'skin rules must come before the print block');
});

test('paper rules only apply to print, even for skins with existing media queries', async () => {
  assert.ok(!BASE_CSS.includes(PRINT_CSS));
  for (const skin of SKINS) {
    const html = await buildHTMLExport(WALK, [], '<svg></svg>', skin.css, skin.icon);
    const css = html.match(/<style>([\s\S]*?)<\/style>/)[1];
    const start = css.indexOf(PRINT_CSS);
    assert.ok(start > 0, skin.id);
    assert.match(css.slice(0, start), /@media print\s*\{\s*$/, skin.id);
    assert.match(css.slice(start + PRINT_CSS.length), /^\s*\}\s*$/, skin.id);
  }
  assert.match(PRINT_CSS, /\.stop,[^{]*\{[^}]*break-inside: avoid/);
  assert.match(PRINT_CSS, /\.photo-frame > img\s*\{[^}]*position: static[^}]*height: auto[^}]*object-fit: contain/);
  assert.doesNotMatch(PRINT_CSS, /\.status[^{]*\{[^}]*(?:display|color|opacity|font-size):/);
});

test('each photo source appears exactly once', async () => {
  const walk = { ...WALK, stops: Array.from({ length: 7 }, (_, seq) => ({ seq, lat: 55.86 + seq / 1000, lng: -4.25, reachedAt: 1, cardText: `Card ${seq}` })) };
  const photos = walk.stops.map(({ seq }) => ({ stopSeq: seq, dataUrl: `data:image/jpeg;base64,PHOTO${seq}` }));
  const html = await buildHTMLExport(walk, photos, '<svg></svg>');
  photos.forEach(({ dataUrl }) => assert.equal(html.split(dataUrl).length - 1, 1));
});

test('voiceName maps slugs and tolerates unknowns', () => {
  assert.equal(voiceName('inner'), 'The Inner');
  assert.equal(voiceName('mystery'), 'Mystery');
  assert.equal(voiceName(undefined), null);
});

test('formatWalkDate spells out the month', () => {
  assert.equal(formatWalkDate(new Date(2026, 7, 8).getTime()), 'August 8, 2026');
  assert.equal(formatWalkDate(new Date(2026, 0, 31).getTime()), 'January 31, 2026');
});

test('parseMyVoiceText splits on blank lines and preserves internal breaks', () => {
  const blocks = parseMyVoiceText('line 1\nline 2\nline 3\n\nline 4\nline 5\n\n\nline 6');
  assert.deepEqual(blocks, ['line 1\nline 2\nline 3', 'line 4\nline 5', 'line 6']);
});

test('parseMyVoiceText tolerates CRLF and ragged blank lines', () => {
  const blocks = parseMyVoiceText('one\r\ntwo\r\n\r\n   \r\nthree');
  assert.deepEqual(blocks, ['one\ntwo', 'three']);
  assert.deepEqual(parseMyVoiceText(''), []);
  assert.deepEqual(parseMyVoiceText('\n\n\n'), []);
});

test('buildHTMLExport places My Voice blocks under photos in order', async () => {
  const walk = {
    ...WALK,
    voice: 'myvoice',
    stops: WALK.stops.map((s) => ({ ...s, cardText: undefined })),
    myVoice: ['first block\nstill first', 'second block'],
  };
  const photos = [
    { stopSeq: 1, dataUrl: 'data:image/jpeg;base64,P1' },
    { stopSeq: 0, dataUrl: 'data:image/jpeg;base64,P0' },
  ];
  const html = await buildHTMLExport(walk, photos, '<svg></svg>');
  // Block 0 belongs to the first photo (stopSeq 0), wherever it lands in the doc.
  // Full data URLs as markers: bare 'P0'/'P1' can also match inside icon base64.
  assert.ok(html.indexOf('first block') > html.indexOf('base64,P0'), 'first block not under photo 1');
  assert.ok(html.indexOf('first block') < html.indexOf('base64,P1'), 'first block after second photo');
  assert.ok(html.indexOf('second block') > html.indexOf('base64,P1'), 'second block not under photo 2');
  assert.ok(html.includes('<span class="haiku-line">still first</span>'), 'internal line break not preserved');
});

test('extra My Voice blocks trail the last stop as plain paragraphs', async () => {
  const walk = { ...WALK, voice: 'none', myVoice: ['only block', 'extra block', 'another extra'] };
  const html = await buildHTMLExport(walk, [{ stopSeq: 0, dataUrl: 'data:image/jpeg;base64,P0' }], '<svg></svg>');
  assert.ok(html.indexOf('extra block') > html.indexOf('only block'));
  assert.ok(html.indexOf('extra block') < html.indexOf('<footer>'), 'tail block not before footer');
  // The tail is a run of plain paragraphs — no card chrome per block.
  const tail = html.slice(html.indexOf('<div class="myvoice-tail">'), html.indexOf('<footer>'));
  assert.ok(tail.includes('<p>extra block</p><p>another extra</p>'));
  assert.ok(!tail.includes('card-haiku') && !tail.includes('stop-num'));
});

test('My Voice text is HTML-escaped', async () => {
  const walk = { ...WALK, voice: 'myvoice', myVoice: ['a <b> & "quote"'] };
  const html = await buildHTMLExport(walk, [{ stopSeq: 0, dataUrl: 'data:image/jpeg;base64,P0' }], '<svg></svg>');
  assert.ok(html.includes('a &lt;b&gt; &amp; &quot;quote&quot;'));
});
