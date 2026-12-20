// Walk Result skins. Each skin is a CSS fragment written against the shared
// walk-result markup vocabulary (body, h1/h2, .seed, .walk-voice, .date,
// .summary, .trace, .stop, .stop-num, .status, .card-text, footer; The
// Inner voice adds an optional .card-hex > .glyph + .hex-title block before
// .card-text, which gains .card-haiku containing one .haiku-line per line).
// .stop-num is emitted for every stop but hidden by default in BASE_CSS -
// a skin reveals it (and styles it) when numerals suit its design.
// .stop-open/.stop-shut are a hidden radio pair per stop: CSS-only card
// expansion with single-open and tap-to-close (Contact Sheet's lightbox).
// .zoom-open/.zoom-shut are the same pair per photo frame: tap-to-enlarge.
// The export uses them as tap surfaces; in-app they stay display:none
// while JS flips .checked.
// The same fragment skins the in-app detail view (scoped to #detail-content
// via scopeCSS) and the self-contained HTML export (embedded as-is). CSS
// only - exports must never contain scripts.
//
// Photos are styled via their .photo-frame wrapper, never the leaf element:
// the leaf is <img> in exports but <canvas> in-app, while the frame exists
// in both markups unchanged.
//
// Skins control decoration and layout against the same two markups. A skin may
// add purely decorative layers on its own pseudo-elements (Aquarium's fish
// are a fixed full-viewport body::before) - pointer-events: none, always, so
// the page underneath stays usable.
//
// Two things a skin cannot style with CSS are carried as data instead:
//   card  - palette + font for the share-card canvas
//   trace - colours for the trace SVG (its fills/strokes are attributes)
//   icon  - a logo variant ('light' | 'dark' | 'sky'). Exports no longer
//           draw a logo (the wordmark replaced it); the field stays part
//           of the skin record format.

/**
 * Base walk-result styles. The HTML export embeds this verbatim; the in-app
 * Walk result view injects it scoped to #detail-content. Because the default
 * decoration comes from the same injectable fragment mechanism as the skins
 * (and the app's own stylesheet carries no result decoration), a skin can
 * override any of it - this is what makes skins apply fully in-app, not
 * just in exports.
 */
export const BASE_CSS = `
/* The skinnable surface: a palette/typography skin should only need to set
   these. Defaults reproduce the original dark look. */
:root {
  --bg: #23221f; --surface: #161616; --fg: #e8e8e8; --fg-dim: #888; --accent: #7ab8ff;
  --body-font: -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
  /* --heading-font intentionally undeclared: an unset var() makes
     font-family fall back to inherit, so headings follow body font unless
     a skin sets it explicitly. */
  --mono-font: monospace;
  --rule: #3d3c36;
  --badge-reached-bg: #2a4a2a;    --badge-reached-fg: #8c8;
  --badge-approached-bg: #4a3a2a; --badge-approached-fg: #fc8;
  --badge-missed-bg: #4a2a2a;     --badge-missed-fg: #e0a3a3;
}
* { margin: 0; padding: 0; box-sizing: border-box; }
body {
  background: var(--bg); color: var(--fg);
  font-family: var(--body-font);
  line-height: 1.6; padding: 10px 24px 24px; max-width: 640px; margin: 0 auto;
}
h1 { font-family: var(--heading-font); font-size: 1.4rem; margin-bottom: 4px; overflow-wrap: anywhere; }
h1 a { color: inherit; text-decoration: none; }
.seed { font-family: var(--mono-font); color: var(--accent); font-size: 0.9rem; }
.walk-voice { font-size: 0.9rem; color: inherit; opacity: 0.85; margin-top: 2px; }
.date { color: var(--fg-dim); font-size: 0.9rem; margin-bottom: 16px; }
.summary { color: var(--fg-dim); font-size: 0.9rem; margin-bottom: 24px; }
.summary b { color: var(--fg); }
.trace { background: var(--surface); border-radius: 12px; padding: 16px; margin-bottom: 36px; text-align: center; }
.trace svg { max-width: 100%; height: auto; }
.walk-intro { margin-top: 14px; font-size: 1rem; line-height: 1.6; text-align: left; overflow-wrap: break-word; }
.stop {
  margin-bottom: 28px;
  border-bottom: 1px solid var(--rule); padding-bottom: 24px;
}
.stop-meta { margin-bottom: 8px; }
/* Waypoint numbers are a per-skin dial: always emitted, hidden here. A skin
   that wants them opts in and styles them itself (.stop-num { display: ... }). */
.stop-num { display: none; }
/* Expansion state hooks: hidden same-named radio pairs — .stop-open plus
   .stop-shut per stop (open one card, previous closes; the shut surface on
   the open card is tap-to-close) and .zoom-open plus .zoom-shut per photo
   frame (tap-to-enlarge). The input. prefix matters: bare class selectors
   tie with a skin's .photo-frame > * rules on specificity and lose by
   source order — which once leaked visible radio pills into the sheet. */
input.stop-open, input.stop-shut, input.zoom-open, input.zoom-shut,
label.stop-face, label.stop-back, label.zoom-face, label.zoom-back { display: none; }
/* Quiet status marks: every stop reports its outcome, but as small dim
   text, not a pill — it reports, it doesn't badge. */
.status { font-size: 0.8rem; font-style: italic; color: var(--fg-dim); }
.status.approached { color: var(--badge-approached-fg); }
.status.missed { color: var(--badge-missed-fg); }
.card-text { font-size: 1.1rem; line-height: 1.6; }
/* The Inner voice: a large hexagram glyph beside its title, then the haiku
   below a faint rule. No colour is set so every skin's palette flows through. */
.card-hex { display: flex; align-items: flex-end; gap: 14px; }
/* The hexagram glyphs are full-width cells: the bars are drawn narrower,
   so the font bakes in side bearing on both sides. A small negative margin
   optically left-aligns the bars with the text column. */
.card-hex .glyph { font-size: 3rem; line-height: 1; flex-shrink: 0; margin-left: -0.1em; }
.card-hex .hex-title { font-family: var(--heading-font); font-size: 1.15rem; font-weight: 700; line-height: 1.3; }
/* Title binds to its verse: no rule between them — separation lives at the
   .stop boundary. A rule here made the title read as a caption for the
   previous stop's photo. */
.card-haiku { margin-top: 8px; }
.haiku-line { display: block; overflow-wrap: break-word; }
/* My Voice overflow: blocks beyond the photo count trail the content as
   plain paragraphs — no card frame, rule, or stop number. */
.myvoice-tail { margin-top: 24px; }
.myvoice-tail p { margin: 0 0 1.1em; font-size: 1.1rem; line-height: 1.6; overflow-wrap: break-word; }
/* Creator block: the walker's about line and Elsewhere links, closing the
   walk content above the footer. Whitespace sets it apart - the last
   stop's own rule already divides, a second rule would double it. */
.creator { margin-top: 40px; overflow-wrap: break-word; }
.creator-bio { font-size: 1rem; line-height: 1.6; }
.creator-bio + .creator-links { margin-top: 18px; }
/* The optional bio heading takes the same quiet small-caps form as the
   Elsewhere heading below it. */
.creator-biohead, .creator-links h2 { font-family: var(--body-font); font-size: 0.75rem; font-weight: 400; text-transform: uppercase; letter-spacing: 0.12em; color: var(--fg-dim); margin-bottom: 6px; }
.creator-links ul { list-style: none; display: flex; flex-wrap: wrap; gap: 4px 18px; }
.creator-links a { color: var(--accent); text-decoration: none; }
.ext-icon { width: 0.75em; height: 0.75em; margin-left: 0.25em; vertical-align: -0.05em; }
footer { margin-top: 32px; color: var(--fg-dim); font-size: 0.8rem; text-align: center; }
footer a { color: inherit; }
/* Webring nav on published artifacts: a quiet row inside the footer, so
   it inherits each skin's dim footer styling. */
.ring { display: flex; justify-content: center; flex-wrap: wrap; gap: 4px 16px; margin-top: 10px; }
/* The small lowercase wordmark that opens every page, above the creator's
   display name (h1). Quiet by design: the walk and the walker lead. */
.wordmark { display: block; width: fit-content; margin: 0 auto 20px; font-family: var(--mono-font); font-size: 1rem; letter-spacing: 0.12em; text-transform: lowercase; color: var(--fg-dim); text-decoration: none; }
`;

/** Embedded only inside the walk export's final @media print block. */
export const PRINT_CSS = `
body { background: white; color: black; max-width: none; }
/* Paper may lose all backgrounds. Keep each skin's type and layout, but
   remove dark panels and glows even when background printing is enabled. */
body, header, .trace, .trace svg, .stop, .stop-body, .photo-frame,
.myvoice-tail, .creator, footer { background: none !important; }
*, *::before, *::after {
  box-shadow: none !important; text-shadow: none !important;
  animation: none !important; transition: none !important;
}
header, h1, .summary b, .walk-intro, .card-hex, .card-hex > *,
.card-text, .myvoice-tail p, .creator, .creator-bio { color: #202020 !important; }
.wordmark, .walk-voice, .date, .summary, .creator h2, .trace::before,
.trace::after, footer, footer a { color: #454545 !important; }
.creator-links a { color: #234967 !important; text-decoration: underline; }
.seed { color: #383856; }
/* Outcomes are deliberately quiet or absent in some skins. Leave
   emphasis to the skin and avoid ink-heavy badge fills. */
.status { background: none !important; }
.trace svg path { stroke: #777; }
.trace svg .tr-line { stroke: #233e54; stroke-dashoffset: 0; }
.trace svg .tr-dot { fill: #28343c; opacity: var(--o, 1); }
.trace svg .tr-dot:first-of-type { fill: #924021; }

header, .trace, .stop, .stop-body, .photo-frame, .creator, footer, .myvoice-tail p {
  break-inside: avoid;
}
.stop { border-bottom: 1px solid #ddd; }
.creator { break-after: avoid; margin-block: 4mm !important; padding-block: 3mm !important; }
.creator-bio + .creator-links { margin-top: 2mm; }
footer { break-before: avoid; margin-block: 2mm !important; padding-block: 2mm !important; }
/* An open lightbox must not repeat a fixed photo on every page.
   Cap the long edge to leave space for the verse on A4 and Letter. */
input, label { display: none !important; }
.photo-frame { height: auto !important; aspect-ratio: auto !important; }
.photo-frame > img {
  position: static !important; transform: none !important;
  width: auto !important; height: auto !important;
  max-width: 100% !important; max-height: 130mm !important;
  object-fit: contain !important; margin: 0 auto !important;
  padding: 0 !important; background: none !important;
}
`;

// Aquarium's fish: the guide's two silhouettes (docs/ignore/aquarium.html)
// as data URIs, tinted per fish; flip bakes in a mirror so the fish swims
// left. CSS custom properties can't interpolate into url(), so each
// tint/direction combination is baked into its own URI.
const fishUri = (viewBox, body, flip) => `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='${viewBox}'%3E${flip ? `%3Cg transform='translate(100 0) scale(-1 1)'%3E${body}%3C/g%3E` : body}%3C/svg%3E")`;
const fishA = (tint, flip) => fishUri('0 0 100 60', `%3Cpath d='M4 30 L22 14 L22 46 Z' fill='${tint}' opacity='0.85'/%3E%3Cellipse cx='60' cy='30' rx='36' ry='21' fill='${tint}'/%3E%3Cpath d='M50 12 L62 2 L68 16 Z' fill='${tint}' opacity='0.8'/%3E%3Cpath d='M50 48 L60 58 L66 44 Z' fill='${tint}' opacity='0.65'/%3E%3Ccircle cx='86' cy='24' r='3.2' fill='%230B2A38'/%3E`, flip);
const fishB = (tint, flip) => fishUri('0 0 100 80', `%3Cpath d='M6 40 L26 20 L26 60 Z' fill='${tint}' opacity='0.85'/%3E%3Cpath d='M30 40 C30 14 50 4 62 4 C72 4 82 20 88 40 C82 60 72 76 62 76 C50 76 30 66 30 40 Z' fill='${tint}'/%3E%3Ccircle cx='76' cy='30' r='3.4' fill='%230B2A38'/%3E`, flip);
const CORAL = '%23F2946B';
const GOLD = '%23E8C468';
const SEAFOAM = '%2382D6C3';

export const SKINS = [
  {
    id: 'default',
    name: 'Default',
    // Status labels read as numbered margin notes: "3. reached". The numeral
    // is a CSS counter, not the hidden .stop-num element. Colour is re-asserted
    // on the tinted compound selectors, which outrank .status on specificity.
    css: `
body { counter-reset: stopnum; }
.stop { counter-increment: stopnum; }
.status { font-weight: 400; font-size: 0.75rem; color: #777; }
.status.approached, .status.missed { color: #777; }
.status::before { content: counter(stopnum) ". "; }
`,
    icon: 'sky',
    trace: { planStroke: '#555555', traceStroke: '#7ab8ff', originFill: '#7ab8ff', stopFill: '#e8e8e8' },
    card: {
      bg: '#161616',
      fg: '#e8e8e8',
      accent: '#7ab8ff',
      font: "600 52px -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    },
  },

  {
    id: 'oldskool',
    name: 'Old Skool',
    css: `
body {
  background: #efe6d0;
  color: #3b2f23;
  font-family: Georgia, 'Times New Roman', serif;
}
h1, h2 {
  font-variant: small-caps;
  letter-spacing: 0.08em;
  border-bottom: 3px double #8a7355;
  padding-bottom: 6px;
}
.seed { font-family: Georgia, serif; font-style: italic; color: #6b5233; }
.seed::before { content: "No. "; }
.date { font-style: italic; color: #7a6a50; }
.summary { color: #5d4c37; }
.summary b { color: #3b2f23; }
.trace {
  background: #f7f0dd;
  border: 1px solid #b3a284;
  outline: 1px solid #b3a284;
  outline-offset: 4px;
  border-radius: 0;
}
.stop { border-bottom: 1px dotted #a08b64; }
.status { font-style: italic; text-transform: none; letter-spacing: 0; background: transparent; padding: 0; }
/* The base skin's .status.* backgrounds win on specificity, so each variant
   must re-declare transparent here. */
.status.reached { background: transparent; color: #4a5d2a; }
.status.approached { background: transparent; color: #7a4a12; }
.status.missed { background: transparent; color: #8a2e1e; }
/* The glyph rides a touch high against the title — a 4px optical drop. */
.card-hex .glyph { transform: translateY(4px); }
.card-text { font-size: 1.05rem; color: #46392a; }
.card-text::first-letter { font-size: 1.6em; font-weight: 700; color: #6b5233; }
.photo-frame { border: 1px solid #8a7355; padding: 6px; background: #f7f0dd; }
footer { font-style: italic; color: #93826a; }
footer::before { content: "~ "; }
footer::after { content: " ~"; }
`,
    icon: 'dark',
    trace: { planStroke: '#b3a284', traceStroke: '#6b5233', originFill: '#6b5233', stopFill: '#3b2f23' },
    card: {
      bg: '#efe6d0',
      fg: '#3b2f23',
      accent: '#8a7355',
      font: "600 52px Georgia, 'Times New Roman', serif",
    },
  },

  {
    id: 'eighties',
    name: '1980s',
    css: `
body {
  background: #000;
  color: #33ff33;
  font-family: 'Courier New', ui-monospace, monospace;
}
h1, h2 { color: #33ff33; text-transform: uppercase; }
h1::before, h2::before { content: "C:\\> "; color: #2aa02a; }
.seed { color: #33cc33; font-family: 'Courier New', monospace; }
.seed::before { content: "SEED="; }
.date::after { content: " _"; }
.date, .summary { color: #2ac52a; }
.summary b { color: #aaffaa; }
.trace {
  background: #020a02;
  border: 2px solid #33ff33;
  border-radius: 0;
  box-shadow: inset 0 0 40px #003300;
}
.stop { border-bottom: 1px solid #0f3d0f; }

.status { border-radius: 0; font-family: 'Courier New', monospace; }
.status.reached { background: #0f3d0f; color: #33ff33; }
.status.approached { background: #3d3d0f; color: #ffff33; }
.status.missed { background: #3d0f0f; color: #ff5555; }
/* The glyph rides a touch high against the title — a 4px optical drop. */
.card-hex .glyph { transform: translateY(4px); }
.card-text { color: #33ff33; }
.photo-frame { border: 2px solid #33ff33; border-radius: 0; }
footer { color: #1e7a1e; }
footer::before { content: "*** "; }
footer::after { content: " ***"; }
`,
    icon: 'light',
    trace: { planStroke: '#1e7a1e', traceStroke: '#33ff33', originFill: '#33ff33', stopFill: '#aaffaa' },
    card: {
      bg: '#000000',
      fg: '#33ff33',
      accent: '#33ff33',
      font: "700 52px 'Courier New', ui-monospace, monospace",
    },
  },

  {
    id: 'chapters',
    name: 'Chapters',
    // Family A1: title screen, trace screen, then one full-viewport screen
    // per waypoint, then the footer. Mandatory snap, aspect-fitted photos,
    // a large faded chapter numeral via the .stop-num hook, tap-to-enlarge
    // photos via the .zoom-open/.zoom-shut hook, and the trace draws as
    // its screen lands. Requires the <header> hook; both emitters provide
    // it.
    css: `
:root {
  --bg: #1e231e; --surface: #1e1e1a; --fg: #eceae2; --fg-dim: #8f8c80;
  --accent: #d9a45b; --rule: rgba(236, 234, 226, 0.14);
  --body-font: system-ui, -apple-system, sans-serif;
  --heading-font: Georgia, 'Times New Roman', serif;
}

/* The body is the scroll port: height 100% + own scroll, so children sized
   in % fill one viewport each. In-app body maps to #detail-content, which
   is already the scroller — the same rules just work there. html overflow
   hidden makes body a real scroll container in the export: iOS Safari
   does not snap the document scroller. Dead selector in-app (html scopes
   to #detail-content html, which matches nothing). svh (small viewport)
   over % where supported: on iOS/Android, % heights resolve to the LARGE
   viewport, which is taller than the visible area under the browser bars —
   slides sized 100% overflow the screen, content rides low and footer
   links sink under the bottom bar, untappable. svh is the visible area. */
html { height: 100%; height: 100svh; overflow: hidden; }
body {
  margin: 0; padding: 0; max-width: none;
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: none;
  scroll-snap-type: y mandatory;
}

/* Every top-level block can snap; the real screens take the full port.
   No margins between snap areas — they are dead space the port can rest
   in (and have defeated mandatory snap in the field). Spacing lives in
   padding. Class selectors are needed: body > * loses to BASE margins. */
body > * { scroll-snap-align: start; }
body > header, body > .trace, body > .stop, body > .myvoice-tail, body > .creator, body > footer { margin: 0; }
/* The footer is a full slide, not a short trailing strip: a short last
   child has no stable snap point in WebKit (mandatory snap either hides
   it or bounces back before it can be tapped). Same full-port rule as
   the other blocks, content centred on its screen. */
header, .trace, .stop, .myvoice-tail, .creator, footer {
  min-height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding: 32px 24px;
}

/* Title slide: centred, quiet. */
header { align-items: center; text-align: center; }
header h1 { font-family: var(--heading-font); font-weight: 400; font-size: 2.2rem; }
header .summary { margin-bottom: 0; }

/* Trace slide: diagram centred on the field. */
.trace { align-items: center; background: none; padding-top: 0; padding-bottom: 0; }
.trace svg { max-height: 72vh; max-height: 72svh; }

/* A chapter. The stop column stays readable; the numeral looms behind. */
.stop { border-bottom: none; margin-bottom: 0; }
.stop-body { width: 100%; max-width: 620px; margin: 0 auto; }
.stop-num {
  display: block;
  font-family: var(--heading-font);
  font-size: 4.5rem; line-height: 1;
  color: rgba(217, 164, 91, 0.35);
  margin-bottom: 0.4rem;
}
.card-hex .hex-title { font-size: 1.5rem; font-weight: 400; }
.card-haiku { font-size: 1.05rem; }

/* Status labels read as small grey margin notes (same as Default). Colour
   re-asserted on the tinted compound selectors, which outrank .status. */
.status { font-weight: 400; font-size: 0.75rem; color: #777; }
.status.approached, .status.missed { color: #777; }

/* The frame hugs the photo: width = min(column, height cap × ar), and the
   emitted --ar sets the box's ratio, so portrait and landscape plates are
   exactly image-sized — no letterbox slack. */
.photo-frame {
  position: relative;
  aspect-ratio: var(--ar, 4 / 3);
  width: 100%;
  width: min(100%, calc(52svh * var(--ar, 1.3333)));
  margin: 16px auto 0;
  border-radius: 0;
  background: var(--surface);
  border: 1px solid var(--rule);
}
.photo-frame > * { display: block; width: 100%; height: 100%; object-fit: contain; }

/* Tap the photo to enlarge: the .zoom-open radio covers the frame; once
   checked, the leaf itself becomes the lightbox — fixed to the viewport
   (in-app: the detail frame's --dc-* rect), object-fit centred on a dim
   field — and .zoom-shut becomes the tap-to-close surface. Same-named
   radios, so only one photo can be enlarged at a time. Sibling selectors
   (:checked ~), not :has(): older Safari parses :has() but fails to
   re-render it when the :checked state flips — the tap would look dead. */
.photo-frame > label.zoom-face {
  display: block;
  position: absolute; top: 0; right: 0; bottom: 0; left: 0;
  cursor: zoom-in;
  z-index: 2;
}
.photo-frame > input.zoom-open:checked ~ label.zoom-face { display: none; }
.photo-frame > input.zoom-open:checked ~ :not(input):not(label) {
  position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 30;
  width: 100%; height: 100%; max-width: none; max-height: none;
  margin: 0;
  object-fit: contain;
  background: rgba(8, 9, 8, 0.94);
}
.photo-frame > input.zoom-open:checked ~ label.zoom-back {
  display: block;
  position: fixed; top: 0; right: 0; bottom: 0; left: 0;
  cursor: zoom-out;
  z-index: 40;
}

footer { padding: 40px 24px; align-items: center; text-align: center; }

/* Print must not inherit the scroll port: an overflowed body clips the
   export to a single page. Flatten to the plain sequential page and let
   the shared print reset do the rest. */
@media print {
  html, body { height: auto; }
  html { overflow: visible; }
  body { overflow: visible; scroll-snap-type: none; }
  header, .trace, .stop, .myvoice-tail, .creator { min-height: 0; display: block; padding: 0; }
  .stop-num { font-size: 1.4rem; }
  .photo-frame { height: auto; }
  .photo-frame > * { height: auto; }
}
`,
    icon: 'light',
    trace: { planStroke: '#4a463c', traceStroke: '#d9a45b', originFill: '#d9a45b', stopFill: '#eceae2' },
    card: { bg: '#1e231e', fg: '#eceae2', accent: '#d9a45b', font: "400 52px Georgia, 'Times New Roman', serif" },
  },

  {
    id: 'minimalist1',
    name: 'Minimalist 1',
    // A light, restrained skin: no borders, no shadows, no patterns. The
    // typography carries the whole design — serif headings for gravitas,
    // system sans for legible body text, generous line-height for reading.
    // A single soft terracotta accent threads through seed, stop numbers
    // and the trace. Separation is by whitespace alone, not decoration.
    css: `
body {
  background: #f7f8f9;
  color: #2c2c2c;
  font-family: -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
  line-height: 1.7;
}
h1, h2 {
  font-family: Georgia, 'Times New Roman', serif;
  color: #3a3a3a;
  font-weight: 400;
  letter-spacing: -0.01em;
}
h1 { font-size: 1.5rem; }
h2 { font-size: 1.2rem; }
.seed {
  font-family: ui-monospace, 'SF Mono', 'Courier New', monospace;
  color: #b56b50;
  letter-spacing: 0.05em;
}
.walk-voice {
  font-family: Georgia, 'Times New Roman', serif;
  font-style: italic;
  color: #7a7a7a;
}
.date {
  color: #7a7a7a;
  letter-spacing: 0.02em;
  margin-bottom: 20px;
}
.summary { color: #7a7a7a; }
.summary b { color: #2c2c2c; }
.trace {
  background: transparent;
  border: none;
  border-radius: 0;
  padding: 8px 16px 24px;
}
.stop {
  border: none;
  padding-bottom: 28px;
  margin-bottom: 28px;
  display: block;
}
.card-text { color: #2c2c2c; font-size: 1.1rem; line-height: 1.7; }
.card-hex .glyph { color: #3a3a3a; font-family: Georgia, serif; transform: translateY(4px); }
.card-hex .hex-title { font-family: Georgia, serif; font-weight: 700; color: #3a3a3a; }
.photo-frame { border: none; outline: none; box-shadow: none; border-radius: 8px; }
footer { color: #9a9a9a; font-size: 0.8rem; }
`,
    icon: 'dark',
    trace: { planStroke: '#c8c8c8', traceStroke: '#b56b50', originFill: '#b56b50', stopFill: '#2c2c2c' },
    card: {
      bg: '#f7f8f9',
      fg: '#2c2c2c',
      accent: '#b56b50',
      font: "400 52px Georgia, 'Times New Roman', serif",
    },
  },

  {
    id: 'slab',
    name: 'Slab',
    // Family: brutalist. Screen-high sticky slabs stack upward as you
    // scroll; hard rules, mono type, one fluorescent ink.
    css: `/* Slab (candidate). Brutalist: white, black and one signal orange, heavy
   grotesk and mono, every field labelled, every edge a hard rule. The
   movement is the point: each part of the walk is a screen-high slab
   that sticks when it reaches the top, and the next one slides up over
   it, so reading the walk is laying slabs one on another. Title slab,
   route slab, a slab per waypoint, then an end plate. Waypoint slabs
   alternate white and black. The photo takes whatever height the slab
   has left after the verse, letterboxed on a drafting hatch rather than
   cropped, and a waypoint with no photo shows the hatch as an empty,
   labelled field. The verse is set as a numbered listing. Tap a photo
   to see it large on black.
   Mechanics: header, .trace and .stop are position: sticky; top: 0 and
   exactly one scroll port high. The port is the viewport in the export
   and the detail frame in-app (the --dc-* insets), so a slab is always
   fully readable at the moment it sticks. A slab is a grid: the photo
   row is the only flexible track, so long verse squeezes the photo, not
   the text; a long My Voice block scrolls inside its own row. Sticky
   boxes are stacking contexts and later slabs paint over earlier ones,
   so the slab holding an open photo is lifted with a static-safe :has();
   tap state itself is driven by sibling selectors. Wide skins put the
   photo left and the text right on the same slab. Paper unpins
   everything into a plain sequence. */
:root {
  --bg: #ffffff; --surface: #ffffff; --fg: #000000; --fg-dim: #000000;
  --accent: #c43000; --rule: #000000;
  --badge-approached-fg: #000000; --badge-missed-fg: #000000;
  --body-font: 'Helvetica Neue', Helvetica, Arial, system-ui, sans-serif;
  --heading-font: 'Helvetica Neue', Helvetica, Arial, system-ui, sans-serif;
  --mono-font: ui-monospace, 'SF Mono', Menlo, Consolas, 'Courier New', monospace;
  --signal: #ff3b00;
  --slab-h: calc(100svh - var(--dc-top, 0px) - var(--dc-bottom, 0px));
  --hatch-ink: repeating-linear-gradient(-45deg, rgba(0, 0, 0, 0.34) 0 1px, transparent 1px 8px);
  --hatch-paper: repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.3) 0 1px, transparent 1px 8px);
}

body {
  max-width: none; padding: 0;
  container-type: inline-size;
  counter-reset: slab;
  background: #000; color: #000;
  line-height: 1.35;
}

/* Every slab: one port high, pinned at the top, hard top edge. */
header, .trace, .stop {
  position: -webkit-sticky; position: sticky; top: 0;
  height: 100vh; height: var(--slab-h);
  margin: 0;
  background: #fff; color: #000;
  border-top: 4px solid #000;
}

/* Small mono labels: the exposed structure. */
h1, .walk-voice::before, .date::before, .summary::before, header::after,
.trace::before, .trace::after, .status, .photo-frame::after, .stop::after,
.myvoice-tail::before, .creator::before, .creator-biohead,
.creator-links h2, footer {
  font-family: var(--mono-font); font-weight: 700;
  font-size: 0.7rem; letter-spacing: 0.06em; text-transform: uppercase;
}

/* Title slab: signal orange, the walk id as a wall of type, the facts as
   a ruled spec table at the foot. */
header {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) repeat(4, auto);
  padding: 12px 16px 16px;
  background: var(--signal);
  border-top: none;
}
h1 {
  display: flex; justify-content: space-between; align-items: center;
  margin: 0; padding-bottom: 10px;
  border-bottom: 3px solid #000;
}
h1::after { content: "walk record"; }
.app-icon { width: 26px; height: 26px; vertical-align: -8px; margin-right: 6px; }
.seed {
  align-self: end;
  margin: 0 0 14px -0.04em;
  font-family: var(--heading-font); color: #000;
  font-size: 4rem; font-size: clamp(3.4rem, 19cqi, 9.5rem);
  font-weight: 900; line-height: 0.84; letter-spacing: -0.055em;
  text-transform: uppercase;
  overflow-wrap: anywhere;
}
/* Label column by hanging indent, not grid: the summary's bold count
   and its text would become separate grid cells. */
.walk-voice, .date, .summary {
  margin: 0; padding: 7px 0 7px 7.5rem;
  border-top: 3px solid #000;
  font-size: 1rem; font-weight: 700; line-height: 1.25; color: #000; opacity: 1;
}
.walk-voice::before, .date::before, .summary::before {
  display: inline-block; width: 7.5rem; margin-left: -7.5rem;
}
.walk-voice::before { content: "voice"; }
.date::before { content: "date / dist"; }
.summary::before { content: "result"; }
.summary b { color: #000; }
header::after {
  content: "scroll \\2193  slabs stack";
  padding-top: 7px; border-top: 3px solid #000;
}

/* Route slab: graph ground, the trace as large as the slab allows. */
.trace {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr) auto;
  padding: 12px 16px 16px;
  border-radius: 0;
  text-align: left;
  background-color: #fff;
  background-image:
    linear-gradient(#e4e4e4 1px, transparent 1px),
    linear-gradient(90deg, #e4e4e4 1px, transparent 1px);
  background-size: 32px 32px;
}
.trace::before { content: "fig. 00 \\2014  route"; padding-bottom: 10px; border-bottom: 3px solid #000; }
.trace svg { display: block; width: 100%; height: 100%; min-height: 0; max-width: none; }
.trace::after { content: "- - - planned      \\2501\\2501  walked"; padding-top: 7px; border-top: 3px solid #000; }

/* Waypoint slab. Rows: numeral bar, photo (the only flexible track),
   title, verse, My Voice (may shrink and scroll). */
.stop {
  counter-increment: slab;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-rows: auto minmax(96px, 1fr) auto auto minmax(0, max-content);
  column-gap: 12px;
  padding: 8px 16px 16px;
}
.stop:nth-child(even) { background: #000; color: #fff; border-top-color: var(--signal); }
.stop-body { display: contents; }

.stop-num {
  display: block; grid-column: 1; grid-row: 1;
  margin: 0 0 10px -0.05em;
  font-family: var(--heading-font); font-weight: 900;
  font-size: 6rem; font-size: clamp(4.6rem, 27cqi, 9rem);
  line-height: 0.8; letter-spacing: -0.07em;
  color: var(--signal);
  font-variant-numeric: tabular-nums;
}
.stop-num::before { content: "0"; }

/* Status as a hard tag: solid when reached, dashed when close as I can
   get, struck through when not reached. */
.stop-meta { grid-column: 2; grid-row: 1; align-self: start; margin: 6px 0 0; max-width: 9.5em; text-align: right; }
.status {
  display: inline-block;
  padding: 5px 7px;
  border: 2px solid currentColor;
  font-style: normal; line-height: 1.2;
}
.status.reached { background: #000; color: #fff; border-color: #000; }
.status.approached { color: inherit; border-style: dashed; }
.status.missed { color: inherit; text-decoration: line-through; text-decoration-thickness: 2px; }
.stop:nth-child(even) .status.reached { background: #fff; color: #000; border-color: #fff; }

/* The photo field: fills its track, letterboxes on the hatch, hard rule. */
.photo-frame {
  grid-column: 1 / -1; grid-row: 2;
  position: relative;
  width: 100%; height: 100%; min-height: 0;
  margin: 0;
  border: 3px solid currentColor; border-radius: 0;
  background: var(--hatch-ink), #fff;
}
.stop:nth-child(even) .photo-frame { background: var(--hatch-paper), #000; }
.photo-frame > :not(input):not(label) { display: block; width: 100%; height: 100%; object-fit: contain; }
.photo-frame::after {
  content: "fig. " counter(slab, decimal-leading-zero) " [+]";
  position: absolute; left: 0; bottom: 0; z-index: 1;
  padding: 4px 7px;
  background: var(--signal); color: #000;
  pointer-events: none;
}
/* A waypoint without a photo: the same field, empty and labelled. It
   sits under the photo where there is one (the frame is opaque). */
.stop::after {
  content: "no image recorded";
  grid-column: 1 / -1; grid-row: 2;
  position: relative; z-index: -1;
  display: flex; align-items: center; justify-content: center;
  border: 3px solid currentColor;
  background: var(--hatch-ink), #fff;
}
.stop:nth-child(even)::after { background: var(--hatch-paper), #000; }

/* The verse: a heavy title, then the lines as a numbered listing. */
.card-hex {
  grid-column: 1 / -1; grid-row: 3;
  margin-top: 14px; gap: 10px; align-items: baseline;
}
.card-hex .glyph { font-size: 2.4rem; }
.card-hex .hex-title {
  font-family: var(--heading-font); font-weight: 900;
  font-size: 1.7rem; line-height: 0.95; letter-spacing: -0.03em;
  text-transform: uppercase;
}
.card-text {
  grid-column: 1 / -1; grid-row: 4;
  margin-top: 10px;
  font-family: var(--mono-font); font-size: 0.92rem; line-height: 1.45;
}
.card-haiku { counter-reset: line; }
.haiku-line { counter-increment: line; padding-left: 3ch; text-indent: -3ch; }
.haiku-line::before {
  content: counter(line);
  display: inline-block; width: 3ch; text-indent: 0;
  color: var(--accent); font-weight: 700;
}
.stop:nth-child(even) .haiku-line::before { color: var(--signal); }
.myvoice-text {
  grid-row: 5; min-height: 0; overflow-y: auto;
  margin-top: 10px; padding-left: 10px;
  border-left: 4px solid var(--signal);
  font-style: italic;
}

/* Tap the photo: it fills the screen on black. The standard hook pair,
   sibling selectors only (older Safari does not re-render :has() when
   :checked flips); the expanded leaf takes pointer events back from the
   app host so a close tap cannot fall through. */
.photo-frame > label.zoom-face {
  display: block;
  position: absolute; top: 0; right: 0; bottom: 0; left: 0;
  cursor: zoom-in;
  z-index: 2;
}
.photo-frame > input.zoom-open:checked ~ label.zoom-face { display: none; }
.photo-frame > input.zoom-open:checked ~ :not(input):not(label) {
  position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 30;
  /* Sized from the insets, not 100%: in-app the host pins the sides to
     the detail port (--dc-*), and a 100% box would overrun it onto the
     rail. In the export the vars are unset and this is the viewport. */
  width: calc(100% - var(--dc-left, 0px) - var(--dc-right, 0px));
  height: calc(100% - var(--dc-top, 0px) - var(--dc-bottom, 0px));
  max-width: none; max-height: none;
  margin: 0; padding: 48px 12px 16px;
  object-fit: contain;
  pointer-events: auto;
  background: #000;
}
.photo-frame > input.zoom-open:checked ~ label.zoom-back {
  display: block;
  position: fixed; top: 0; right: 0; bottom: 0; left: 0;
  cursor: zoom-out;
  z-index: 40;
}
.photo-frame > input.zoom-open:checked ~ label.zoom-back::after {
  content: "[ close ]";
  position: absolute; top: 12px; right: 12px;
  padding: 6px 9px;
  background: var(--signal); color: #000;
  font-family: var(--mono-font); font-weight: 700; font-size: 0.75rem; letter-spacing: 0.06em; text-transform: uppercase;
}
.photo-frame > input.zoom-open:focus-visible ~ label.zoom-face { outline: 4px solid var(--signal); outline-offset: -4px; }
/* Later slabs paint over earlier ones: lift the slab whose photo is open
   so a slab still sliding in cannot cover the lightbox. Static-safe
   where :has() does not re-render; the overlap only exists mid-scroll. */
.stop:has(input.zoom-open:checked) { z-index: 5; }

/* After the last slab: plain blocks that slide over it. */
.myvoice-tail {
  position: relative;
  margin: 0; padding: 12px 16px 22px;
  background: #fff; border-top: 4px solid #000;
  font-family: var(--mono-font);
}
.myvoice-tail::before { content: "appendix \\2014  my voice"; display: block; padding-bottom: 8px; margin-bottom: 12px; border-bottom: 3px solid #000; }
.myvoice-tail p { font-size: 0.95rem; }

/* The walker's slab: a black plate with the signal edge, pinned like
   every other slab — the extra screen the profile needs before the end
   plate. A long bio scrolls inside the slab rather than breaking the
   stack. */
.creator {
  position: -webkit-sticky; position: sticky; top: 0;
  height: var(--slab-h);
  margin: 0; padding: 12px 16px 16px;
  display: flex; flex-direction: column; gap: 10px;
  overflow-y: auto;
  background: #000; color: #fff;
  border-top: 4px solid var(--signal);
}
.creator::before {
  content: "about";
  padding-bottom: 10px; border-bottom: 3px solid var(--signal);
}
/* The label heads the About text only: a links-only profile shows
   "Elsewhere" alone, a supplied bio heading replaces the label, and an
   empty profile emits no .creator at all, so the slab never renders bare. */
.creator:not(:has(> .creator-bio))::before,
.creator:has(> .creator-biohead)::before { content: none; }
.creator-biohead, .creator-links h2 { color: inherit; }
.creator-bio { font-family: var(--mono-font); font-size: 0.95rem; }
.creator-links ul { gap: 8px 18px; }
.creator-links a { color: #fff; text-decoration-thickness: 2px; text-underline-offset: 3px; }
footer {
  position: relative;
  margin: 0; padding: 18px 16px 64px;
  background: #000; color: #fff;
  border-top: 4px solid var(--signal);
  text-align: left;
}
footer::before {
  content: "end.";
  display: block; margin: 0 0 14px -0.05em;
  font-family: var(--heading-font); font-weight: 900; text-transform: uppercase;
  font-size: 5rem; font-size: clamp(4.4rem, 30cqi, 12rem);
  line-height: 0.8; letter-spacing: -0.07em;
  color: var(--signal);
}
footer a {
  display: inline-block; padding: 12px 0;
  color: #fff; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px;
}
.ring { justify-content: flex-start; }

/* Wide: photo left, text right, same slab. body is the query container,
   so the slab's own grid can answer it. */
@container (min-width: 760px) {
  header { padding: 18px 28px 22px; }
  .walk-voice, .date, .summary { font-size: 1.15rem; }
  .trace { padding: 18px 28px 22px; }
  .stop {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    grid-template-rows: auto minmax(0, 1fr) auto auto minmax(0, max-content);
    column-gap: 28px;
    padding: 18px 28px 24px;
  }
  .photo-frame, .stop::after { grid-column: 1; grid-row: 1 / -1; }
  .stop-num { grid-column: 2; grid-row: 1; }
  .stop-meta { grid-column: 2; grid-row: 2; justify-self: start; text-align: left; max-width: none; }
  .card-hex, .card-text { grid-column: 2; }
  .card-hex .hex-title { font-size: 2.4rem; }
  .card-text { font-size: 1rem; }
}

/* Paper: unpin, natural heights, ink only. */
@media print {
  header, .trace, .stop, .stop:nth-child(even), .creator {
    position: static; height: auto;
    background: none; color: #000;
    border-top: 3px solid #000;
    break-inside: avoid;
  }
  header { grid-template-rows: none; }
  header .seed { color: #000; }
  .stop { grid-template-rows: none; }
  .stop::after, header::after { content: none; display: none; }
  .photo-frame { grid-row: auto; height: auto; aspect-ratio: auto; background: none; border-width: 2px; }
  .photo-frame > :not(input):not(label) { height: auto; }
  .photo-frame::after { content: none; }
  .stop-num, footer::before { font-size: 3rem; color: #000; }
  .status.reached, .stop:nth-child(even) .status.reached { background: none; color: #000; border-color: #000; }
  footer { background: none; color: #000; }
  footer a { color: #000; }
}
`,
    icon: 'dark',
    trace: { planStroke: '#000000', traceStroke: '#ff3b00', originFill: '#000000', stopFill: '#000000' },
    card: { bg: '#ff3b00', fg: '#000000', accent: '#ffffff', font: "900 52px 'Helvetica Neue', Helvetica, Arial, sans-serif" },
  },

  {
    id: 'carousel',
    name: 'Carousel',
    // Family B1: horizontal swipe — title slide, trace slide, one slide per
    // waypoint, then the footer. Mandatory x-snap with centred 92% slides
    // so neighbours peek as the affordance. Aspect-fitted photos, large
    // faded waypoint numeral via .stop-num, tap-to-enlarge via the
    // .zoom-open/.zoom-shut hook, trace draws as its slide lands.
    // Requires the <header> hook.
    // No dot-nav: anchor targets would need emitting per stop — deferred.
    css: `
:root {
  --bg: #e9e6df; --surface: #f4f1ea; --fg: #201d18; --fg-dim: #6f6a5f;
  --accent: #2f6a4f; --rule: rgba(32, 29, 24, 0.18);
  --body-font: system-ui, -apple-system, sans-serif;
  --heading-font: Georgia, 'Times New Roman', serif;
}

/* The body is the horizontal scroll port (in-app: #detail-content, already
   the scroller). Children are 92%-wide snap-centred slides. overflow-y must
   stay scrollable (auto), not hidden: iOS Safari ignores scroll-snap-type
   when the cross axis is hidden. html overflow hidden makes body a real
   scroll container in the export (iOS does not snap the document
   scroller); it scopes to a dead selector in-app. svh over % where
   supported: % heights resolve to the LARGE viewport on iOS/Android,
   taller than the visible area under the browser bars — footer links sink
   under the bottom bar, untappable; svh is the visible area. */
html { height: 100%; height: 100svh; overflow: hidden; }
body {
  margin: 0; padding: 0; max-width: none;
  height: 100%;
  display: flex;
  overflow-x: auto; overflow-y: auto;
  overscroll-behavior: none;
  scroll-snap-type: x mandatory;
}
body > * {
  flex: 0 0 92%;
  height: 100%;
  scroll-snap-align: center;
  display: flex; flex-direction: column;
  /* plain center overflows upward on tall slides — the top becomes
     unreachable; safe center degrades to start instead of clipping */
  justify-content: safe center;
  padding: 24px;
  overflow-y: auto;   /* a slide taller than the port scrolls inside itself */
}
/* Margins between snap areas are dead scrollable space (the BASE .trace
   margin produced a phantom vertical scroll). Class selectors — body > *
   loses to BASE's class rules. */
body > .trace, body > .stop, body > .myvoice-tail, body > .creator, body > footer, body > header { margin: 0; }

/* Title slide: centred, with the swipe hint as the affordance. */
header { align-items: center; text-align: center; }
header h1 { font-family: var(--heading-font); font-weight: 400; font-size: 2.2rem; }
header .summary { margin-bottom: 0; }
header::after {
  content: "swipe →";
  margin-top: 3rem;
  font-size: 0.75rem; letter-spacing: 0.3em; text-transform: uppercase;
  color: var(--fg-dim);
}

/* Trace slide. */
.trace { align-items: center; background: none; padding-top: 0; padding-bottom: 0; }
.trace svg { max-height: 70vh; max-height: 70svh; margin: 0 auto; }

/* The slide, not its internally scrolling SVG, enters horizontally. */
.trace { view-timeline: --carousel-entry inline; --trace-timeline: --carousel-entry; }

/* A slide per waypoint. The text column stays narrow; the numeral looms. */
.stop { border-bottom: none; margin-bottom: 0; }
.stop-body { width: 100%; max-width: 520px; margin: 0 auto; }
.stop-num {
  display: block;
  font-family: var(--heading-font);
  font-size: 4.5rem; line-height: 1;
  color: rgba(47, 106, 79, 0.28);
  margin-bottom: 0.4rem;
}
.card-hex .hex-title { font-size: 1.5rem; font-weight: 400; }
.card-haiku { font-size: 1.05rem; }

/* Status labels read as small grey margin notes (same as Default). */
.status { font-weight: 400; font-size: 0.75rem; color: #777; }
.status.approached, .status.missed { color: #777; }

/* The frame hugs the photo: emitted --ar sets the box ratio and the width
   caps at the viewport's height budget — portrait boxes narrow instead of
   letterboxing, landscape fills the column. */
.photo-frame {
  position: relative;
  aspect-ratio: var(--ar, 4 / 3);
  width: 100%;
  width: min(100%, calc(46svh * var(--ar, 1.3333)));
  margin: 16px auto 0;
  border-radius: 2px;
  background: var(--surface);
  border: 1px solid var(--rule);
}
.photo-frame > * { display: block; width: 100%; height: 100%; object-fit: contain; }

/* Tap the photo to enlarge: the .zoom-open radio covers the frame; once
   checked, the leaf itself becomes the lightbox — fixed to the viewport
   (in-app: the detail frame's --dc-* rect), object-fit centred on a dim
   field — and .zoom-shut becomes the tap-to-close surface. Same-named
   radios, so only one photo can be enlarged at a time. Sibling selectors
   (:checked ~), not :has(): older Safari parses :has() but fails to
   re-render it when the :checked state flips — the tap would look dead. */
.photo-frame > label.zoom-face {
  display: block;
  position: absolute; top: 0; right: 0; bottom: 0; left: 0;
  cursor: zoom-in;
  z-index: 2;
}
.photo-frame > input.zoom-open:checked ~ label.zoom-face { display: none; }
.photo-frame > input.zoom-open:checked ~ :not(input):not(label) {
  position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 30;
  width: 100%; height: 100%; max-width: none; max-height: none;
  margin: 0;
  object-fit: contain;
  background: rgba(24, 22, 18, 0.94);
}
.photo-frame > input.zoom-open:checked ~ label.zoom-back {
  display: block;
  position: fixed; top: 0; right: 0; bottom: 0; left: 0;
  cursor: zoom-out;
  z-index: 40;
}

footer { align-items: center; }

/* Flatten to a plain sequential page on paper: a horizontal scroll port
   would clip everything right of slide one otherwise. */
@media print {
  html, body { height: auto; }
  html { overflow: visible; }
  body { display: block; overflow: visible; scroll-snap-type: none; }
  body > * { flex: none; height: auto; padding: 0; overflow: visible; }
  header::after { content: none; }
  .stop-num { font-size: 1.4rem; }
  .photo-frame { height: auto; }
  .photo-frame > * { height: auto; }
}
`,
    icon: 'dark',
    trace: { planStroke: '#a8a094', traceStroke: '#2f6a4f', originFill: '#2f6a4f', stopFill: '#201d18' },
    card: { bg: '#e9e6df', fg: '#201d18', accent: '#2f6a4f', font: "400 52px Georgia, 'Times New Roman', serif" },
  },

  {
    id: 'contactsheet',
    name: 'Contact Sheet',
    // Family D1: a dark proof sheet — numbered frames in a grid, number +
    // image at its own aspect, or a text preview. Tap opens a viewport-filling
    // lightbox (photo large, caption alongside) via the .stop-open radio
    // hook; .stop-shut is the close surface, and the shared radio name
    // keeps it single-open. In-app the inputs stay display:none and JS
    // flips .checked on short tap, so the long-press photo-selection
    // gesture keeps working on grid and lightbox photos alike — and
    // #detail-content's insets pin the lightbox to the preview frame
    // instead of covering the whole screen.
    css: `
:root {
  --bg: #17140f; --surface: #231e16; --fg: #e8e2d4; --fg-dim: #8d8574;
  --accent: #d9b36a; --rule: rgba(232, 226, 212, 0.16);
  --body-font: system-ui, -apple-system, sans-serif;
  --heading-font: Georgia, 'Times New Roman', serif;
  --mono-font: ui-monospace, 'SF Mono', 'Courier New', monospace;
}

/* The page is the grid: header strip and trace take the full width,
   each waypoint is a cell, footer closes the sheet. */
body {
  container-type: inline-size;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  max-width: none;
  padding: 14px;
}
@media (min-width: 720px) {
  html body { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px; padding: 24px; }
}
header, .trace, .myvoice-tail, .creator, footer { grid-column: 1 / -1; }
header { padding-bottom: 10px; border-bottom: 1px solid var(--rule); }
header .summary { margin-bottom: 0; }
.trace { background: var(--surface); border: 1px solid var(--rule); }
.myvoice-tail { margin-top: 0; }

/* A proof frame: plate, frame number above the photo. Photos keep their
   own aspect — landscape and portrait both sit whole in the sheet. */
body { align-items: start; }
.stop {
  border: 1px solid var(--rule);
  background: var(--surface);
  padding: 10px;
  margin-bottom: 0;
}
.stop-num {
  display: block;
  font-family: var(--mono-font);
  font-size: 0.75rem;
  letter-spacing: 0.2em;
  color: var(--accent);
  margin-bottom: 8px;
}
.stop-body { display: flex; flex-direction: column; }
.photo-frame { order: -1; }

.photo-frame {
  margin: 0;
  border-radius: 0;
  border: 1px solid var(--rule);
  background: #0d0b08;
}
.photo-frame > * { display: block; width: 100%; height: auto; }

/* The caption under the frame. */
.stop-meta { margin-bottom: 6px; }
.status { font-weight: 400; font-size: 0.75rem; color: #777; }
.status.approached, .status.missed { color: #777; }
.card-hex { align-items: baseline; gap: 10px; }
.card-hex .glyph { font-size: 1.9rem; }
.card-hex .hex-title { font-size: 0.95rem; }
.card-text { font-size: 0.9rem; line-height: 1.5; color: var(--fg-dim); }
.card-haiku { margin-top: 4px; }

footer { margin-top: 8px; }

/* Tap-to-expand: a hidden radio pair per stop carries the open state;
   in the export (script-free) the label surfaces ARE the interaction —
   label->input activation works on Safari versions that ignore taps on
   styled inputs. In-app every hook stays display:none and JS flips
   .checked. .stop-open and .stop-shut share a name, so only one card can
   be open — checking either clears the rest. Unchecked frames show
   number + photo only; checked frames become a viewport lightbox. */
.stop { position: relative; }
.stop > label.stop-face {
  display: block;
  position: absolute; top: 0; right: 0; bottom: 0; left: 0;
  cursor: pointer;
  z-index: 5;
}
.stop > input.stop-open:focus-visible ~ label.stop-face {
  outline: 2px solid var(--accent);
}

@media screen {
  /* Collapsed frames show number + image only — hidden until the card's
     open radio is checked. Sibling selectors (:checked ~), not :has():
     older Safari parses :has() but fails to re-render it when :checked
     flips, so a :has-driven card would look dead on tap there. */
  .stop-body .stop-meta,
  .stop-body .card-hex,
  .stop-body .card-text {
    position: absolute;
    visibility: hidden;
  }

  /* Leave a readable preview instead of an empty numbered cell. */
  .stop-open:not(:checked) ~ .stop-body:not(:has(.photo-frame)) > .stop-meta,
  .stop-open:not(:checked) ~ .stop-body:not(:has(.photo-frame)) > .card-text {
    position: static; visibility: visible;
    overflow-wrap: anywhere;
  }
  .stop-open:not(:checked) ~ .stop-body:not(:has(.photo-frame)) > .card-text {
    max-height: 4.8em; overflow: hidden;
  }

  /* Keep the close target above the scrolling caption. A full-screen
     sibling label intercepts swipes meant for the card beneath it. */
  .stop > input.stop-open:checked ~ label.stop-face { display: none; }
  .stop > input.stop-open:checked ~ label.stop-back {
    display: block;
    position: fixed; top: 0; right: 0; width: 140px; height: 48px;
    cursor: pointer;
    z-index: 40;
  }
  .stop > input.stop-open:checked ~ .stop-num {
    position: fixed; top: 16px; left: 20px; z-index: 21;
    margin: 0;
  }
  .stop > input.stop-open:checked ~ .stop-body {
    position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 20;
    background: rgba(13, 11, 8, 0.97);
    overflow-y: auto;
    overscroll-behavior: contain;
    overflow-wrap: anywhere;
    display: grid;
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    grid-auto-rows: max-content;
    gap: 10px 20px;
    align-items: center;
    align-content: safe center;
    padding: 52px 20px 20px;
    padding-left: max(20px, calc((100vw - 1040px) / 2));
    padding-right: max(20px, calc((100vw - 1040px) / 2));
  }
  .stop > input.stop-open:checked ~ .stop-body::after {
    content: "tap to close";
    position: fixed; top: var(--dc-top, 0px); right: var(--dc-right, 0px);
    left: var(--dc-left, 0px); text-align: right;
    padding: 16px 20px; background: #0d0b08; z-index: 1;
    font-family: var(--mono-font); font-size: 0.7rem;
    letter-spacing: 0.15em; color: var(--fg-dim);
  }
  /* The open card's frame shrink-wraps the photo — max-height sets the
     height budget, max-width the column, and the image's own aspect does
     the rest. No --ar needed, so older walks without recorded ratios hug
     just as tightly. justify-self:end pins the frame against the caption
     column, so image-to-text gap is identical whatever the orientation. */
  .stop > input.stop-open:checked ~ .stop-body .photo-frame {
    grid-column: 1; grid-row: 1 / 6; margin: 0;
    justify-self: end;
    width: auto;
    max-width: 100%;
  }
  .stop > input.stop-open:checked ~ .stop-body .photo-frame > * {
    width: auto; height: auto;
    max-width: 100%; max-height: 76vh;
    object-fit: contain;
  }
  .stop > input.stop-open:checked ~ .stop-body .stop-meta,
  .stop > input.stop-open:checked ~ .stop-body .card-hex,
  .stop > input.stop-open:checked ~ .stop-body .card-text {
    position: static;
    visibility: visible;
    grid-column: 2;
  }

  /* Unattached text stays below the grid, never over the last caption. */
  .myvoice-tail { font-style: italic; font-size: 0.85rem; color: var(--fg-dim); }
  .stop > input.stop-open:checked ~ .stop-body:not(:has(.photo-frame)) > * {
    grid-column: 1 / -1;
  }

  /* A narrow detail frame can sit inside a wide browser. */
  @container (max-width: 640px) {
    .stop > input.stop-open:checked ~ .stop-body {
      grid-template-columns: minmax(0, 1fr);
      padding: 52px 20px 20px;
    }
    .stop > input.stop-open:checked ~ .stop-body .photo-frame { grid-column: 1; grid-row: auto; justify-self: center; }
    .stop > input.stop-open:checked ~ .stop-body .stop-meta,
    .stop > input.stop-open:checked ~ .stop-body .card-hex,
    .stop > input.stop-open:checked ~ .stop-body .card-text { grid-column: 1; }
  }
}

/* Print: flatten the grid into the plain sequential page — everything
   visible, no tap state. */
@media print {
  body { display: block; padding: 0; }
  header, .stop { border: none; padding: 0; }
  input.stop-open, input.stop-shut { display: none; }
  .photo-frame { aspect-ratio: auto; border: none; }
  .photo-frame > * { height: auto; }
}
`,
    icon: 'light',
    trace: { planStroke: '#4f4636', traceStroke: '#d9b36a', originFill: '#d9b36a', stopFill: '#e8e2d4' },
    card: { bg: '#17140f', fg: '#e8e2d4', accent: '#d9b36a', font: "400 52px ui-monospace, 'SF Mono', monospace" },
  },

  {
    id: 'aquarium',
    name: 'Aquarium',
    // Deep-water teal palette from the design guide (docs/ignore/aquarium.html),
    // with the warm safelight coral kept as the accent thread. The tank comes
    // from two fixed full-viewport pseudo-layers - body::before carries light
    // rays and the fish (layered backgrounds, one gentle drift), body::after
    // is a tiling bubble field that rises - so the residents stay in the
    // viewport while the walk result scrolls beneath them, in-app and in the
    // export alike. All motion is gated on prefers-reduced-motion, and the
    // layers hide in print (fixed elements repeat on every printed page).
    css: `
body {
  background-color: #0B2A38;
  background-image: linear-gradient(180deg, #0E3242 0%, #113E4E 55%, #0C2E3B 100%);
  background-attachment: fixed;
  color: #C9DEDA;
  font-family: system-ui, -apple-system, sans-serif;
}
h1, h2 {
  font-family: Georgia, 'Times New Roman', serif;
  color: #EEF6F2;
}
h1 { font-style: italic; text-shadow: 0 2px 24px rgba(130, 214, 195, 0.25); }
a { color: #F2946B; }
.seed {
  font-family: ui-monospace, 'SF Mono', 'Courier New', monospace;
  color: #F2946B;
  letter-spacing: 0.08em;
}
.walk-voice { font-family: Georgia, serif; font-style: italic; color: #7FA3A0; }
.date, .summary { color: #7FA3A0; }
.summary b { color: #EEF6F2; }
.trace {
  background: linear-gradient(180deg, rgba(23, 67, 84, 0.55), rgba(12, 46, 59, 0.85));
  border: 1px solid rgba(233, 244, 240, 0.28);
  border-radius: 2px;
  box-shadow: inset 0 0 48px rgba(130, 214, 195, 0.08);
}
.stop { border-bottom: 1px solid rgba(233, 244, 240, 0.14); }

.stop-meta { display: none; }
.card-text { color: #C9DEDA; }
.card-hex .glyph { color: #82D6C3; text-shadow: 0 0 14px rgba(130, 214, 195, 0.45); transform: translateY(4px); }
.card-hex .hex-title { font-family: Georgia, serif; color: #EEF6F2; }
.photo-frame { border: 1px solid rgba(233, 244, 240, 0.28); border-radius: 2px; box-shadow: 0 4px 24px rgba(0, 0, 0, 0.35); }
footer {
  font-family: ui-monospace, 'SF Mono', 'Courier New', monospace;
  color: #7FA3A0;
}

/* The tank. A skin cannot add the guide's fish-lane divs, so each resident
   is a fixed pseudo-element of the shared markup vocabulary instead:
   body::before carries the light rays, nine fish ride the pseudos of
   body/h1/.seed/.date/.summary, and bubble columns rise from
   .trace/footer/.walk-voice. Every lane below copies the guide's table
   exactly - top, left, duration, delay, bob, size, tint and direction -
   and the keyframes are the guide's verbatim, so the motion matches the
   guide fish for fish. All layers are click-through and fixed, so the
   residents stay in the viewport while the walk result scrolls. */

body::before {
  content: "";
  position: fixed;
  inset: -10% -10%;
  pointer-events: none;
  z-index: 60;
  background: repeating-linear-gradient(100deg, rgba(238, 246, 242, 0.05) 0px, rgba(238, 246, 242, 0.05) 30px, transparent 30px, transparent 130px);
  opacity: 0.6;
}

body::after, h1::before, h1::after, .seed::before, .seed::after, .date::before, .date::after, .summary::before, .summary::after {
  content: "";
  position: fixed;
  pointer-events: none;
  z-index: 60;
  background-repeat: no-repeat;
}
/* Heights carry 9px of slack under the fish for the bob. */
body::after { top: 6%; left: 12%; width: 52px; height: 40px; background-image: ${fishA(CORAL)}; background-size: 52px auto; }
h1::before { top: 16%; left: 70%; width: 40px; height: 33px; background-image: ${fishA(GOLD, true)}; background-size: 40px auto; }
h1::after { top: 28%; left: 35%; width: 64px; height: 60px; background-image: ${fishB(SEAFOAM)}; background-size: 64px auto; }
.seed::before { top: 40%; left: 18%; width: 46px; height: 37px; background-image: ${fishA(CORAL, true)}; background-size: 46px auto; }
.seed::after { top: 52%; left: 78%; width: 38px; height: 32px; background-image: ${fishA(GOLD)}; background-size: 38px auto; }
.date::before { top: 63%; left: 45%; width: 58px; height: 55px; background-image: ${fishB(SEAFOAM, true)}; background-size: 58px auto; }
.date::after { top: 74%; left: 24%; width: 48px; height: 38px; background-image: ${fishA(CORAL)}; background-size: 48px auto; }
.summary::before { top: 85%; left: 60%; width: 42px; height: 34px; background-image: ${fishA(GOLD, true)}; background-size: 42px auto; }
.summary::after { top: 93%; left: 10%; width: 36px; height: 31px; background-image: ${fishA(SEAFOAM)}; background-size: 36px auto; }

/* Bubble columns. Each pseudo carries one bubble; box-shadow companions
   ride along as vent-mates in neighbouring columns. footer and .walk-voice
   are not in every render of the result markup - the columns on .trace
   are always present, the rest are graceful enrichment. */
.trace::before, .trace::after, footer::before, footer::after, .walk-voice::before, .walk-voice::after {
  content: "";
  position: fixed;
  bottom: -24px;
  border-radius: 50%;
  background: rgba(238, 246, 242, 0.4);
  border: 1px solid rgba(238, 246, 242, 0.18);
  pointer-events: none;
  z-index: 60;
}
.trace::before { left: 6%; width: 5px; height: 5px; box-shadow: 13vw -38px 0 -1px rgba(238, 246, 242, 0.22), 24vw 12px 0 0.5px rgba(238, 246, 242, 0.28); }
.trace::after { left: 27%; width: 4px; height: 4px; box-shadow: 11vw -44px 0 1px rgba(238, 246, 242, 0.25), 21vw 8px 0 -1px rgba(238, 246, 242, 0.2); }
footer::before { left: 59%; width: 8px; height: 8px; box-shadow: 10vw -34px 0 -2px rgba(238, 246, 242, 0.25), 19vw 16px 0 -1px rgba(238, 246, 242, 0.2); }
footer::after { left: 88%; width: 5px; height: 5px; box-shadow: -7vw -40px 0 1px rgba(238, 246, 242, 0.22), -15vw 10px 0 -1px rgba(238, 246, 242, 0.25); }
.walk-voice::before { left: 38%; width: 6px; height: 6px; box-shadow: 12vw -30px 0 -1.5px rgba(238, 246, 242, 0.22), 23vw 18px 0 0.5px rgba(238, 246, 242, 0.28); }
.walk-voice::after { left: 79%; width: 6px; height: 6px; box-shadow: -8vw -46px 0 -1px rgba(238, 246, 242, 0.25), 14vw 6px 0 -2px rgba(238, 246, 242, 0.2); }

/* The guide's four keyframes, verbatim. */
@keyframes aqua-rays {
  from { background-position-x: 0; }
  to { background-position-x: 400px; }
}
@keyframes aqua-drift {
  0% { transform: translateX(-16vw); }
  50% { transform: translateX(16vw); }
  100% { transform: translateX(-16vw); }
}
@keyframes aqua-bob {
  0%, 100% { background-position-y: 0px; }
  50% { background-position-y: 9px; }
}
@keyframes aqua-rise {
  0% { transform: translateY(0) translateX(0); opacity: 0; }
  12% { opacity: 0.55; }
  88% { opacity: 0.3; }
  100% { transform: translateY(-120vh) translateX(14px); opacity: 0; }
}

/* Motion off by default, enabled only when the user allows it - as in
   the guide. Durations and delays are the guide's lane table. */
@media (prefers-reduced-motion: no-preference) {
  body::before { animation: aqua-rays 22s linear infinite; }
  body::after { animation: aqua-drift 24s ease-in-out -2s infinite, aqua-bob 3.8s ease-in-out -1s infinite; }
  h1::before { animation: aqua-drift 19s ease-in-out -9s infinite, aqua-bob 4.4s ease-in-out -2.6s infinite; }
  h1::after { animation: aqua-drift 27s ease-in-out -5s infinite, aqua-bob 3.2s ease-in-out -0.4s infinite; }
  .seed::before { animation: aqua-drift 21s ease-in-out -3s infinite, aqua-bob 4s ease-in-out -3.1s infinite; }
  .seed::after { animation: aqua-drift 23s ease-in-out -11s infinite, aqua-bob 3.6s ease-in-out -1.8s infinite; }
  .date::before { animation: aqua-drift 29s ease-in-out -6s infinite, aqua-bob 4.6s ease-in-out -2.2s infinite; }
  .date::after { animation: aqua-drift 25s ease-in-out -14s infinite, aqua-bob 3.4s ease-in-out -4s infinite; }
  .summary::before { animation: aqua-drift 20s ease-in-out -8s infinite, aqua-bob 4.2s ease-in-out -1.2s infinite; }
  .summary::after { animation: aqua-drift 22s ease-in-out -16s infinite, aqua-bob 3.9s ease-in-out -2.8s infinite; }
  .trace::before { animation: aqua-rise 9s linear -1s infinite; }
  .trace::after { animation: aqua-rise 8s linear -3.5s infinite; }
  footer::before { animation: aqua-rise 13s linear -5s infinite; }
  footer::after { animation: aqua-rise 9s linear -7s infinite; }
  .walk-voice::before { animation: aqua-rise 11s linear -8s infinite; }
  .walk-voice::after { animation: aqua-rise 10.5s linear -4s infinite; }
}

/* Fixed layers would repeat on every printed page. */
@media print {
  body::before, body::after, h1::before, h1::after, .seed::before, .seed::after, .date::before, .date::after, .summary::before, .summary::after, .trace::before, .trace::after, footer::before, footer::after, .walk-voice::before, .walk-voice::after { display: none; }
}
`,
    icon: 'light',
    trace: { planStroke: '#2F6B52', traceStroke: '#F2946B', originFill: '#E8C468', stopFill: '#EEF6F2' },
    card: {
      bg: '#0B2A38',
      fg: '#EEF6F2',
      accent: '#F2946B',
      font: "italic 600 52px Georgia, 'Times New Roman', serif",
    },
  },

  {
    id: 'broadside',
    name: 'Broadside',
    // Poster/black-and-white broadsheet: stark ink, boxed framing.
    css: `/* Broadside (candidate). The walk as a printed one-sheet: white stock,
   black ink, one signal red. The seed is set as the headline, the trace
   is a figure in the grid, and every waypoint is visible at once as a
   numbered plate with its verse: no tapping, no paging, nothing hidden,
   so a screenshot is the whole artifact and it prints as a poster.
   Wide skins compose a grid in which the trace always takes a cell:
   3 waypoints sit 2x2, 5 sit 3x2, 7 sit 4x2. Phones list the plates as
   rows, photo beside verse, under a full-width trace. Also the
   high-contrast skin the set lacks.
   Mechanics: the body is a fixed 12-column grid with no gap (a gap would
   eat a phone's width even when every child spans all 12); children's
   spans answer the container query and the stop count, read with static
   :has() (never used for tap state). Photos sit in square plates,
   letterboxed rather than cropped, so the grid aligns whatever the
   orientation; tap a plate to see it large. */
:root {
  --bg: #ffffff; --surface: #f0efeb; --fg: #111111; --fg-dim: #5a5a5a;
  --accent: #d7261e; --rule: #111111;
  --badge-approached-fg: #5a5a5a; --badge-missed-fg: #5a5a5a;
  --body-font: 'Helvetica Neue', Helvetica, Arial, system-ui, sans-serif;
  --heading-font: 'Helvetica Neue', Helvetica, Arial, system-ui, sans-serif;
  --mono-font: ui-monospace, 'SF Mono', Menlo, monospace;
}

body {
  max-width: 1320px; padding: 24px 6px 8px;
  container-type: inline-size;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  align-items: start;
}
body > * { grid-column: 1 / -1; }

/* Masthead: wordmark and details small, the seed huge. */
header {
  display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 18px; row-gap: 2px;
  padding: 0 14px 18px; margin-bottom: 0;
  border-bottom: 6px solid var(--fg);
}
h1 {
  flex-basis: 100%;
  font-size: 0.8rem; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase;
}
.app-icon { width: 26px; height: 26px; vertical-align: -8px; }
.seed {
  flex-basis: 100%;
  margin: 14px 0 12px;
  font-family: var(--heading-font); color: var(--fg);
  font-size: 3rem; font-size: clamp(2.6rem, 11cqi, 7.5rem);
  font-weight: 800; line-height: 0.92; letter-spacing: -0.045em;
  overflow-wrap: anywhere;
}
.walk-voice, .date, .summary {
  margin: 0; opacity: 1;
  font-family: var(--mono-font); font-size: 0.72rem; letter-spacing: 0.08em; text-transform: uppercase;
  color: var(--fg);
}
.summary b { color: var(--accent); }

/* Cells: the trace and each stop share one shape, a heavy top rule. */
.trace, .stop {
  margin: 0; padding: 12px 14px 28px;
  border-top: 2px solid var(--fg);
  border-bottom: none; border-radius: 0;
}
.trace { background: none; text-align: left; }
.trace::before, .stop-num {
  display: block;
  color: var(--accent);
}
.trace::before {
  content: "Route";
  margin-bottom: 12px;
  font-family: var(--mono-font); font-size: 0.72rem; font-weight: 700;
  letter-spacing: 0.12em; text-transform: uppercase;
}
.trace svg { display: block; width: 100%; max-width: 440px; height: auto; margin: 0 auto; }

/* A plate. Narrow default: one stacked column. .stop-body dissolves so
   its children order freely against the numeral. */
.stop { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; }
.stop-body { display: contents; }
.stop-num {
  order: 0;
  margin-bottom: 10px;
  font-size: 2.6rem; font-weight: 800; line-height: 0.85; letter-spacing: -0.04em;
  font-variant-numeric: tabular-nums;
}
.photo-frame { order: 1; }
.card-hex { order: 2; }
.card-text { order: 3; }
.myvoice-text { order: 4; }
.stop-meta { order: 5; margin: 10px 0 0; }

.card-hex { gap: 10px; align-items: baseline; }
.card-hex .glyph { font-size: 2rem; }
.card-hex .hex-title { font-size: 1.08rem; font-weight: 700; line-height: 1.2; letter-spacing: -0.01em; }
.card-text { font-size: 0.95rem; line-height: 1.45; }
.card-haiku { margin-top: 4px; }
.myvoice-text { margin-top: 10px; font-style: italic; }
.status {
  font-family: var(--mono-font); font-style: normal;
  font-size: 0.54rem; letter-spacing: 0.05em; text-transform: uppercase;
  color: var(--fg-dim); opacity: 0.55;
}
.status.approached, .status.missed { color: var(--fg-dim); }

/* Square plate, photo letterboxed inside it. The :not() pair lifts the
   leaf rule over the shared photo rule's height: auto, which would pin
   landscape photos to the top and crop portrait ones. */
.photo-frame {
  position: relative;
  aspect-ratio: 1;
  margin: 0 0 12px;
  border-radius: 0;
  background: var(--surface);
}
.photo-frame > :not(input):not(label) { display: block; width: 100%; height: 100%; object-fit: contain; }

/* Phone rows: plate left, numeral and verse right. Only where :has()
   exists; without it the plate simply stacks. */
.stop:has(.photo-frame) { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); column-gap: 14px; }
.stop:has(.photo-frame) .photo-frame { grid-column: 1; grid-row: 1 / span 6; margin: 0; }
.stop:has(.photo-frame) .stop-num,
.stop:has(.photo-frame) .stop-meta,
.stop:has(.photo-frame) .card-hex,
.stop:has(.photo-frame) .card-text { grid-column: 2; }

.myvoice-tail { margin: 0; padding: 14px 14px 20px; border-top: 2px solid var(--fg); font-style: italic; }
/* The creator block keeps the poster's gutter and its medium rule. */
.creator { margin: 0; padding: 14px 14px 20px; border-top: 2px solid var(--fg); }
footer {
  margin: 0; padding: 12px 14px 20px;
  border-top: 6px solid var(--fg);
  font-family: var(--mono-font); font-size: 0.7rem; letter-spacing: 0.08em; text-transform: uppercase;
  text-align: left; color: var(--fg);
}

/* Wide: the poster grid. The trace takes a cell like a plate. Columns by
   stop count: 2 for three or fewer, 4 for seven or more, 3 otherwise. */
@container (min-width: 640px) {
  .trace, .stop { grid-column: span 4; }
  body:not(:has(.stop ~ .stop ~ .stop ~ .stop)) .trace,
  body:not(:has(.stop ~ .stop ~ .stop ~ .stop)) .stop { grid-column: span 6; }
  body:has(.stop ~ .stop ~ .stop ~ .stop ~ .stop ~ .stop ~ .stop) .trace,
  body:has(.stop ~ .stop ~ .stop ~ .stop ~ .stop ~ .stop ~ .stop) .stop { grid-column: span 3; }

  .stop:has(.photo-frame) { grid-template-columns: minmax(0, 1fr); }
  .stop:has(.photo-frame) .photo-frame { grid-column: 1; grid-row: auto; margin: 0 0 12px; }
  .stop:has(.photo-frame) .stop-num,
  .stop:has(.photo-frame) .stop-meta,
  .stop:has(.photo-frame) .card-hex,
  .stop:has(.photo-frame) .card-text { grid-column: 1; }
  .stop-num { font-size: 3.4rem; }
  .trace svg { max-width: none; }
}

/* Tap a plate to see the photo large, on white. Sibling selectors, not
   :has(): older Safari does not re-render :has() on :checked changes. */
.photo-frame > label.zoom-face {
  display: block;
  position: absolute; top: 0; right: 0; bottom: 0; left: 0;
  cursor: zoom-in;
  z-index: 2;
}
.photo-frame > input.zoom-open:checked ~ label.zoom-face { display: none; }
.photo-frame > input.zoom-open:checked ~ :not(input):not(label) {
  position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 30;
  width: 100%; height: 100%; max-width: none; max-height: none;
  margin: 0; padding: 3vh 3vw;
  object-fit: contain;
  /* In-app the host gives every photo leaf pointer-events:none ("gestures
     belong to the frame"), so an expanded leaf lets close-taps fall
     through to the text beneath — where they toggle a dead .stop-open
     and the zoom looks stuck. Take the events back while expanded; this
     rule outranks the host's. In the export the zoom-back label already
     covers the field, so it changes nothing there. */
  pointer-events: auto;
  background: rgba(255, 255, 255, 0.97);
}
.photo-frame > input.zoom-open:checked ~ label.zoom-back {
  display: block;
  position: fixed; top: 0; right: 0; bottom: 0; left: 0;
  cursor: zoom-out;
  z-index: 40;
}

/* Print: keep the poster grid (the page is wide enough for the container
   query), keep cells whole, restore the heavy rules over the reset. */
@media print {
  body .trace { border: none; border-top: 2px solid #111; }
  body .stop { border-bottom: none; break-inside: avoid; }
  .photo-frame { background: none; }
}
`,
    icon: 'dark',
    trace: { planStroke: '#999999', traceStroke: '#b3221d', originFill: '#b3221d', stopFill: '#111111' },
    card: { bg: '#ffffff', fg: '#111111', accent: '#b3221d', font: "700 52px 'Helvetica Neue', Helvetica, Arial, sans-serif" },
  },

  {
    id: 'gazette',
    name: 'Gazette',
    // Broadsheet editorial: masthead rules, small-caps dateline,
    // newspaper measure.
    css: `/* Gazette — broadsheet. Newsprint ground, heavy masthead rules, justified
   editorial feel. System fonts only. */

:root {
  --bg: #f5f2ea;
  --surface: #ece7d8;
  --fg: #1a1a1a;
  --fg-dim: #6b675c;
  --accent: #1a3a6b;
  --rule: #1a1a1a;

  --badge-reached-bg: #1a1a1a;    --badge-reached-fg: #f5f2ea;
  --badge-approached-fg: var(--fg-dim);
  --badge-missed-fg: #8a2a1a;
  --body-font: Georgia, 'Times New Roman', serif;
  --mono-font: 'Courier New', ui-monospace, monospace;
  --heading-font: Georgia, 'Times New Roman', serif;
}

body { padding-top: 16px; }

h1 {
  font-size: 2.2rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  text-align: center;
  border-top: 4px double var(--rule);
  border-bottom: 4px double var(--rule);
  padding: 10px 0;
  margin-bottom: 10px;
}
h1 a { display: inline-flex; align-items: center; }

.seed {
  text-align: center;
  font-family: var(--mono-font);
  font-size: 0.8rem;
  letter-spacing: 0.1em;
}
.walk-voice, .date, .summary { text-align: center; font-style: italic; }
.summary { margin-bottom: 20px; border-bottom: 1px solid var(--rule); padding-bottom: 12px; }

.trace {
  border: 1px solid var(--rule);
  border-radius: 0;
  box-shadow: 4px 4px 0 var(--surface);
}

.stop { border-bottom: 1px solid var(--rule); }

.status { letter-spacing: 0.12em; }

/* The glyph rides a touch high against the title — a 4px optical drop. */
.card-hex .glyph { transform: translateY(4px); }
.card-hex .hex-title { text-transform: uppercase; letter-spacing: 0.04em; }
.card-haiku {
  margin-top: 6px;
  font-style: italic;
}
.card-haiku .haiku-line:first-line { font-style: normal; font-variant: small-caps; }

.photo-frame {
  border: 1px solid var(--rule);
  border-radius: 0;
  padding: 6px;
  background: white;
  box-shadow: 5px 5px 0 var(--surface);
}

footer {
  border-top: 4px double var(--rule);
  padding-top: 10px;
  text-transform: uppercase;
  letter-spacing: 0.12em;
}
`,
    icon: 'dark',
    trace: { planStroke: '#9a958a', traceStroke: '#1a3a6b', originFill: '#1a3a6b', stopFill: '#1a1a1a' },
    card: { bg: '#f5f2ea', fg: '#1a1a1a', accent: '#1a3a6b', font: "700 52px Georgia, 'Times New Roman', serif" },
  },

  {
    id: 'verso',
    name: 'Verso',
    // Family: clean modern. Each stop is a page that turns sideways
    // to reveal its verse on the back; natural scroll.
    css: `/* Verso (candidate). Clean modern, defined by one movement: every
   photographed waypoint is a print you turn over. Scroll down to travel
   the walk; swipe a print sideways to read its back, where the verse is
   written. Recto is the photo, verso the verse, the same size side by
   side, so the pairing is the whole layout. The back of the print peeks
   at the right edge with its label, which is the swipe affordance; the
   front then peeks from the left, so the way back is equally obvious.
   Waypoints without a photo have no back: their verse simply sits in the
   column.
   Mechanics: a photographed .stop-body becomes a two-column horizontal
   scroll-snap track (read with static :has(), never for tap state). Its
   ::before is the card stock behind the verse and ::after a full-height
   snap anchor for the front, so portrait and landscape prints both snap
   cleanly. Where scroll-driven animations exist, the hairline beside the
   waypoint number tracks which side is showing and the verse lines settle
   in as the print turns. Without them nothing is hidden: the lines are
   just there. Without :has() the stop stacks as a plain column.
   Wide skins lay front and back flat, side by side, no swipe. Tap the
   front to see the photo large on a white field. */
:root {
  --bg: #fafaf8; --surface: #efede7; --fg: #161616; --fg-dim: #6b6a64;
  --accent: #2742d8; --rule: #dedcd5;
  --badge-approached-fg: #2742d8; --badge-missed-fg: #6b6a64;
  --body-font: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'Segoe UI', system-ui, sans-serif;
  --heading-font: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'Segoe UI', system-ui, sans-serif;
  --mono-font: ui-monospace, 'SF Mono', Menlo, Consolas, monospace;
  --ink-soft: #3b3a36;
}

body {
  max-width: none; padding: 0;
  container-type: inline-size;
  line-height: 1.55;
  -webkit-font-smoothing: antialiased;
}

/* Title: the walk name large and light, everything else small. */
header { padding: 56px 20px 40px; }
/* The wordmark lifts to just under the port's top edge; the transform
   moves only the painted box, so the creator name stays where it was and
   the gap between them opens up. */
.wordmark { transform: translateY(-42px); }
h1 { font-size: 0.82rem; font-weight: 500; letter-spacing: 0.01em; margin: 0; }
.app-icon { width: 26px; height: 26px; vertical-align: -8px; margin-right: 4px; }
.seed {
  margin: 44px 0 14px;
  font-family: var(--heading-font); color: var(--fg);
  font-size: 2.4rem; font-size: clamp(2.2rem, 11cqi, 4.6rem);
  font-weight: 300; line-height: 1.02; letter-spacing: -0.035em;
  overflow-wrap: anywhere;
}
.walk-voice { font-size: 1rem; opacity: 1; margin: 0 0 18px; }
.date, .summary {
  margin: 0; font-size: 0.8rem; color: var(--fg-dim);
  font-variant-numeric: tabular-nums;
}
.summary b { color: var(--fg); font-weight: 500; }

/* The route, small and centred, a mono caption under it. */
.trace {
  margin: 0; padding: 4px 20px 56px;
  background: none; border-radius: 0;
}
.trace svg { width: 100%; max-width: 300px; }
.trace::after {
  content: "route, as walked";
  display: block; margin-top: 6px;
  font-family: var(--mono-font); font-size: 0.66rem; letter-spacing: 0.14em;
  text-transform: uppercase; color: var(--fg-dim);
}

/* A waypoint: a numbered hairline, then the print or the verse. */
.stop { margin: 0; padding: 0 0 56px; border-bottom: none; }
.stop-num {
  display: flex; align-items: center; gap: 14px;
  margin: 0 20px 14px;
  font-family: var(--mono-font); font-size: 0.72rem; letter-spacing: 0.12em;
  color: var(--accent); font-variant-numeric: tabular-nums;
}
.stop-num::before { content: "0"; margin-right: -14px; }
.stop-num::after {
  content: ""; flex: 1; height: 1px;
  background: var(--rule);
}
.stop-body { padding: 0 20px; }

/* Verse, wherever it sits. */
.stop-meta { margin: 0 0 10px; }
.status {
  font-style: normal; font-size: 0.66rem; letter-spacing: 0.14em;
  text-transform: uppercase; color: var(--fg-dim);
}
.status.approached { color: var(--accent); }
.status.missed { color: var(--fg-dim); }
.card-hex { align-items: baseline; gap: 12px; }
.card-hex .glyph { font-size: 2.2rem; color: var(--fg); }
.card-hex .hex-title {
  font-size: 1.3rem; font-weight: 500; line-height: 1.25; letter-spacing: -0.015em;
}
.card-text { font-size: 1rem; line-height: 1.6; color: var(--ink-soft); }
.card-haiku { margin-top: 10px; }
.myvoice-text { margin-top: 16px; font-style: italic; color: var(--fg-dim); }

/* The print: hugs the photo, capped by the viewport height so a portrait
   print still leaves room to see what comes next. */
.photo-frame {
  position: relative;
  aspect-ratio: var(--ar, 4 / 3);
  width: 100%;
  width: min(100%, calc(60svh * var(--ar, 1.3333)));
  margin: 16px 0 0;
  border-radius: 2px;
  background: var(--surface);
}
.photo-frame > :not(input):not(label) { display: block; width: 100%; height: 100%; object-fit: contain; }

/* The turn. Two equal columns, each the track width less 24px, so 32px
   of the back peeks; the 6px/10px block padding keeps the selection ring
   off the clip edge of the scroller. Rows centre the verse block against
   the print. */
.stop-body:has(> .photo-frame) {
  display: grid;
  grid-template-columns: repeat(2, calc(100% - 24px));
  grid-template-rows: 1fr repeat(4, auto) 1fr;
  column-gap: 12px;
  padding: 6px 20px 10px;
  overflow-x: auto; overflow-y: hidden;
  overscroll-behavior-x: contain;
  scroll-snap-type: x mandatory;
  scroll-padding: 0 20px;
  scrollbar-width: none;
  scroll-timeline: --verso x;
}
.stop-body:has(> .photo-frame)::-webkit-scrollbar { display: none; }
.stop-body:has(> .photo-frame) > .photo-frame {
  grid-column: 1; grid-row: 1 / -1;
  align-self: center; justify-self: center;
  margin: 0;
}
.stop-body:has(> .photo-frame) > :not(.photo-frame) {
  grid-column: 2;
  padding-left: 42px; padding-right: 18px;
}
.stop-body:has(> .photo-frame) > .stop-meta { grid-row: 2; padding-top: 22px; }
.stop-body:has(> .photo-frame) > .card-hex { grid-row: 3; }
.stop-body:has(> .photo-frame) > .card-text { grid-row: 4; }
.stop-body:has(> .photo-frame) > .myvoice-text { grid-row: 5; margin-top: 0; padding-top: 14px; padding-bottom: 22px; }
.stop-body:has(> .photo-frame) > .card-haiku:not(.myvoice-text) { padding-bottom: 22px; }
/* The back of the print: card stock, its label set up the left edge so
   it reads in the peek. */
.stop-body:has(> .photo-frame)::before {
  content: "verso";
  grid-column: 2; grid-row: 1 / -1;
  writing-mode: vertical-lr;
  padding: 18px 0 0 9px;
  font-family: var(--mono-font); font-size: 0.6rem; letter-spacing: 0.24em;
  text-transform: uppercase; color: var(--fg-dim);
  background: var(--surface);
  border-radius: 2px;
  scroll-snap-align: end;
}
/* The front's snap anchor: the whole column, whatever the print's shape. */
.stop-body:has(> .photo-frame)::after {
  content: "";
  grid-column: 1; grid-row: 1 / -1;
  scroll-snap-align: start;
  pointer-events: none;
}

/* Tap the print to see the photo large on a white field. The standard
   hook pair, driven by sibling selectors (older Safari does not
   re-render :has() when :checked flips). In-app the host sets the leaf to
   pointer-events none, so the expanded leaf takes events back, or a
   close tap would fall through to the page beneath. */
.photo-frame > label.zoom-face {
  display: block;
  position: absolute; top: 0; right: 0; bottom: 0; left: 0;
  cursor: zoom-in;
  z-index: 2;
}
.photo-frame > input.zoom-open:checked ~ label.zoom-face { display: none; }
.photo-frame > input.zoom-open:checked ~ :not(input):not(label) {
  position: fixed; top: 0; right: 0; bottom: 0; left: 0; z-index: 30;
  /* Sized from the insets, not 100%: in-app the host pins the sides to
     the detail port (--dc-*), and a 100% box would overrun it onto the
     rail. In the export the vars are unset and this is the viewport. */
  width: calc(100% - var(--dc-left, 0px) - var(--dc-right, 0px));
  height: calc(100% - var(--dc-top, 0px) - var(--dc-bottom, 0px));
  max-width: none; max-height: none;
  margin: 0; padding: 6vh 6vw;
  object-fit: contain;
  pointer-events: auto;
  background: #fafaf8;
}
.photo-frame > input.zoom-open:checked ~ label.zoom-back {
  display: block;
  position: fixed; top: 0; right: 0; bottom: 0; left: 0;
  cursor: zoom-out;
  z-index: 40;
}
.photo-frame > input.zoom-open:focus-visible ~ label.zoom-face { outline: 2px solid var(--accent); outline-offset: 3px; }

.myvoice-tail { margin: 0; padding: 0 20px 24px; max-width: 36em; }
.myvoice-tail p { font-style: italic; color: var(--ink-soft); font-size: 1rem; }
/* The creator block sits in the same column as the prints above it. */
.creator {
  margin: 0 20px 48px; padding-top: 20px;
  border-top: 1px solid var(--rule);
}
.creator-bio { color: var(--ink-soft); }
footer {
  margin: 0 20px; padding: 18px 0 56px;
  border-top: 1px solid var(--rule);
  font-size: 0.75rem; text-align: left; color: var(--fg-dim);
}
footer a { display: inline-block; padding: 12px 0; color: var(--fg); text-underline-offset: 3px; }

/* Where scroll-driven animations exist: the hairline carries a segment
   that slides from front to back with the turn, and the verse lines
   settle in as the back comes round. Phone-width tracks only; wide skins
   do not scroll. */
@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timeline: scroll()) and (timeline-scope: --a) {
    @container (max-width: 719px) {
      .stop:has(> .stop-body > .photo-frame) { timeline-scope: --verso; }
      .stop:has(> .stop-body > .photo-frame) .stop-num::after {
        background:
          linear-gradient(var(--accent), var(--accent)) no-repeat 0 0 / 34% 100%,
          var(--rule);
        animation: verso-side linear both;
        animation-timeline: --verso;
      }
      .stop-body:has(> .photo-frame) .card-hex,
      .stop-body:has(> .photo-frame) .stop-meta {
        animation: verso-in linear both;
        animation-timeline: --verso;
        animation-range: 20% 75%;
      }
      .stop-body:has(> .photo-frame) .haiku-line {
        animation: verso-line linear both;
        animation-timeline: --verso;
        animation-range: 35% 90%;
      }
      .stop-body:has(> .photo-frame) .haiku-line:nth-child(2) { animation-range: 45% 95%; }
      .stop-body:has(> .photo-frame) .haiku-line:nth-child(n+3) { animation-range: 55% 100%; }
    }
  }
}
@keyframes verso-side { from { background-position: 0 0; } to { background-position: 100% 0; } }
@keyframes verso-in { from { opacity: 0.25; } to { opacity: 1; } }
@keyframes verso-line { from { opacity: 0.2; transform: translateX(18px); } to { opacity: 1; transform: none; } }

/* Wide: front and back lie flat, side by side. html body is a dead
   selector in-app, so only the export gets the centred page. */
@media (min-width: 760px) {
  html body { max-width: 1120px; margin: 0 auto; padding: 0 32px; }
}
@container (min-width: 720px) {
  header { padding: 96px 24px 64px; }
  .trace { padding-bottom: 96px; }
  .trace svg { max-width: 360px; }
  .stop { padding-bottom: 104px; }
  .stop-body:has(> .photo-frame) {
    grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
    column-gap: 0;
    overflow: visible;
    scroll-snap-type: none;
  }
  .stop-body:has(> .photo-frame) > .photo-frame {
    justify-self: end;
    width: min(100%, calc(72svh * var(--ar, 1.3333)));
  }
  .stop-body:has(> .photo-frame) > :not(.photo-frame) { padding-left: 56px; padding-right: 40px; }
  .stop-body:not(:has(> .photo-frame)) { max-width: 40em; }
}

/* Paper: no track, front then back as plain flow. */
@media print {
  body .stop-body, body .stop-body:has(> .photo-frame) { display: block; overflow: visible; padding: 0; }
  .stop-body::before, .stop-body::after,
  .stop-body:has(> .photo-frame)::before, .stop-body:has(> .photo-frame)::after { content: none; display: none; }
  body .stop-body > *, body .stop-body:has(> .photo-frame) > :not(.photo-frame) { padding: 0; }
  body .stop-body:has(> .photo-frame) > .stop-meta { padding-top: 12px; }
  header .seed { color: #000; }
  .photo-frame { width: auto; max-width: 100%; aspect-ratio: auto; background: none; margin: 0 0 12px; }
  .photo-frame > :not(input):not(label) { height: auto; object-fit: contain; }
  body .stop { border-bottom: none; break-inside: avoid; }
  .stop-num::after { background: #ccc; }
}
`,
    icon: 'dark',
    trace: { planStroke: '#c9c7bf', traceStroke: '#2742d8', originFill: '#2742d8', stopFill: '#161616' },
    card: { bg: '#fafaf8', fg: '#161616', accent: '#2742d8', font: "300 52px -apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif" },
  },
];

/** Find a skin by id, falling back to the default. */
export function getSkin(id) {
  return SKINS.find((s) => s.id === id) ?? importedSkins.find((s) => s.id === id) ?? SKINS[0];
}

// Imported skins (.aimlessskin files) persist in the 'skins' store and ride
// the picker rail after the built-ins. This list hydrates at startup and
// after every import/delete.
// A formerly imported id can become built-in. Keep the stored record
// intact, but never put a second, unreachable copy on the rail.
let importedSkins = [];

export function setImportedSkins(list) {
  importedSkins = (list || []).filter(record => !SKINS.some(s => s.id === record.id));
  importedSkins.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0));
  return importedSkins;
}

/** Built-ins then imports, in rail order. */
export function allSkins() {
  return [...SKINS, ...importedSkins];
}

/**
 * Prefix every selector in a CSS fragment with a scope, so a skin written
 * for the standalone export can be injected into the app without leaking.
 * `body` and `:root` map onto the scope itself (the latter so custom
 * properties stay defined), as do body's pseudo-elements (`body::before`
 * scopes to `#scope::before`, which keeps viewport-fixed overlays working
 * in-app). @media/@supports/@container blocks keep their prelude and have their inner
 * rules scoped; other @-rules (e.g. @keyframes) pass through untouched.
 * The parser is a brace matcher - keep braces out of comments.
 */
export function scopeCSS(css, scope) {
  // Strip comments: they would otherwise ride along inside a selector
  // prelude and defeat the exact-match mapping for body/:root selectors.
  // (Strings containing comment delimiters are likewise unsupported.)
  return scopeBlock(css.replace(/\/\*[\s\S]*?\*\//g, ''), scope);
}

function scopeBlock(css, scope) {
  let out = '';
  let i = 0;
  while (i < css.length) {
    const open = css.indexOf('{', i);
    if (open === -1) return out + css.slice(i);
    const prelude = css.slice(i, open).trim();
    let depth = 1;
    let j = open + 1;
    while (j < css.length && depth > 0) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
      j++;
    }
    if (depth > 0 || !prelude) return out + css.slice(i);
    const inner = css.slice(open + 1, j - 1);
    if (/^@(media|supports|container)\b/.test(prelude)) {
      out += `${prelude} { ${scopeBlock(inner, scope)} }`;
    } else if (prelude.startsWith('@')) {
      out += `${prelude} { ${inner} }`;
    } else {
      out += `${scopeSelectors(prelude, scope)} { ${inner} }`;
    }
    i = j;
  }
  return out;
}

function scopeSelectors(selectors, scope) {
  return selectors.split(',').map((raw) => {
    const s = raw.trim();
    if (!s) return s;
    if (s === 'body' || s === ':root') return scope;
    if (s.startsWith('body ')) return `${scope} ${s.slice(5)}`;
    if (s.startsWith('body:')) return `${scope}${s.slice(4)}`;
    return `${scope} ${s}`;
  }).join(', ');
}
