import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PROFILE_LIMITS, normalizeLinkUrl, cleanProfile } from '../public/lib/profile.js';

test('normalizeLinkUrl prepends https:// and keeps http(s) as typed', () => {
  assert.equal(normalizeLinkUrl('example.com/me'), 'https://example.com/me');
  assert.equal(normalizeLinkUrl('  https://www.instagram.com/rob  '), 'https://www.instagram.com/rob');
  assert.equal(normalizeLinkUrl('http://old.example.org'), 'http://old.example.org/');
});

test('normalizeLinkUrl rejects unsafe protocols, credentials and junk', () => {
  for (const bad of [
    '', '   ', null, undefined,
    'javascript:alert(1)', 'JavaScript://x.com/%0Aalert(1)', 'data:text/html,hi', 'mailto:a@b.com',
    'ftp://example.com', 'https://user:pass@example.com', 'https://user@example.com',
    'localhost', 'https://nodot', 'https://.example.com', 'https://x.c', 'not a url',
  ]) {
    assert.equal(normalizeLinkUrl(bad), null, String(bad));
  }
});

test('cleanProfile trims fields to their limits and collapses whitespace', () => {
  const p = cleanProfile({ name: `  Rob\n  ${'x'.repeat(60)}`, bio: 'a  b\nc', links: [] });
  assert.equal(p.name.length, PROFILE_LIMITS.name);
  assert.ok(p.name.startsWith('Rob x'));
  assert.equal(p.bio, 'a b c');
  assert.equal(cleanProfile({ bio: 'y'.repeat(200) }).bio.length, PROFILE_LIMITS.bio);
  assert.equal(cleanProfile({ bioHeading: 'h'.repeat(60) }).bioHeading.length, PROFILE_LIMITS.bioHeading);
});

test('cleanProfile keeps only links with a label and a valid URL, capped at ten', () => {
  const links = [
    { label: 'Site', url: 'rob.neocities.org' },
    { label: '', url: 'https://x.com' },
    { label: 'Bad', url: 'javascript:alert(1)' },
    { label: 'Empty', url: '' },
    ...Array.from({ length: 12 }, (_, i) => ({ label: `L${i}`, url: `https://e${i}.com` })),
  ];
  const p = cleanProfile({ links });
  assert.equal(p.links.length, PROFILE_LIMITS.links);
  assert.deepEqual(p.links[0], { label: 'Site', url: 'https://rob.neocities.org/' });
  assert.ok(p.links.every((l) => l.label && l.url.startsWith('https://')));
});

test('cleanProfile accepts absent or malformed input', () => {
  for (const raw of [undefined, null, {}, { links: 'nope' }, { links: [null, 3] }]) {
    assert.deepEqual(cleanProfile(raw), { name: '', bio: '', bioHeading: '', links: [] });
  }
});
