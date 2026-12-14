/**
 * Creator profile dialog: display name, about line and up to ten
 * Elsewhere links, stored in prefs and baked into artifacts at build time.
 * Self-wiring like modals.js; owns the profile state. Opened from the
 * Archive toolbar, the export sheet and the publish sheet. Shared plumbing
 * arrives via initProfile({ savePrefs, showToast }); prefs round-trip via
 * loadProfilePrefs()/profilePrefValues().
 */

import { PROFILE_LIMITS, normalizeLinkUrl, cleanProfile } from '../profile.js';

let deps = { savePrefs: () => {}, showToast: () => {} };
let profile = cleanProfile(null);
const listeners = [];

export function initProfile(d) { deps = { ...deps, ...d }; }
export function getProfile() { return profile; }
export function onProfileSaved(cb) { listeners.push(cb); }
export function loadProfilePrefs(prefs) { profile = cleanProfile(prefs?.profile); }
export function profilePrefValues() { return { profile }; }

const overlay = document.getElementById('profile-overlay');
const box = document.getElementById('profile-box');
const nameInput = document.getElementById('profile-name');
const bioHeadInput = document.getElementById('profile-bio-heading');
const bioInput = document.getElementById('profile-bio');
const bioCount = document.getElementById('profile-bio-count');
const linksEl = document.getElementById('profile-links');
const addBtn = document.getElementById('profile-add-link');
const errorEl = document.getElementById('profile-error');

function updateBioCount() {
  bioCount.textContent = `${bioInput.value.length}/${PROFILE_LIMITS.bio}`;
}

// Arrow states and the Add button follow the row count after every change.
function syncLinkTools() {
  const rows = [...linksEl.children];
  rows.forEach((row, i) => {
    row.querySelector('[data-act="up"]').disabled = i === 0;
    row.querySelector('[data-act="down"]').disabled = i === rows.length - 1;
  });
  addBtn.hidden = rows.length >= PROFILE_LIMITS.links;
}

function toolButton(act, text, label) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.act = act;
  b.textContent = text;
  b.setAttribute('aria-label', label);
  return b;
}

function linkRow({ label = '', url = '' } = {}) {
  const row = document.createElement('div');
  row.className = 'profile-link';
  const fields = document.createElement('div');
  fields.className = 'profile-link-fields';
  const labelInput = document.createElement('input');
  labelInput.className = 'profile-link-label';
  labelInput.type = 'text';
  labelInput.maxLength = PROFILE_LIMITS.label;
  labelInput.placeholder = 'Label, e.g. Instagram';
  labelInput.autocomplete = 'off';
  labelInput.value = label;
  const urlInput = document.createElement('input');
  urlInput.className = 'profile-link-url';
  urlInput.type = 'text';
  urlInput.inputMode = 'url';
  urlInput.autocapitalize = 'none';
  urlInput.spellcheck = false;
  urlInput.autocomplete = 'off';
  urlInput.placeholder = 'Web address';
  urlInput.value = url.replace(/^https:\/\//, '').replace(/\/$/, '');
  fields.append(labelInput, urlInput);
  const tools = document.createElement('div');
  tools.className = 'profile-link-tools';
  tools.append(toolButton('up', '↑', 'Move link up'), toolButton('down', '↓', 'Move link down'), toolButton('remove', '×', 'Remove link'));
  row.append(fields, tools);
  return row;
}

linksEl.addEventListener('click', (e) => {
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const row = btn.closest('.profile-link');
  if (btn.dataset.act === 'up' && row.previousElementSibling) row.previousElementSibling.before(row);
  if (btn.dataset.act === 'down' && row.nextElementSibling) row.nextElementSibling.after(row);
  if (btn.dataset.act === 'remove') row.remove();
  syncLinkTools();
});
linksEl.addEventListener('input', (e) => e.target.classList.remove('invalid'));
addBtn.addEventListener('click', () => {
  const row = linkRow();
  linksEl.append(row);
  syncLinkTools();
  row.querySelector('input').focus();
});
bioInput.addEventListener('input', updateBioCount);

export function openProfile() {
  nameInput.value = profile.name;
  bioHeadInput.value = profile.bioHeading;
  bioInput.value = profile.bio;
  updateBioCount();
  linksEl.replaceChildren(...profile.links.map(linkRow));
  syncLinkTools();
  errorEl.hidden = true;
  overlay.hidden = false;
  box.scrollTop = 0;
  nameInput.focus();
}

function closeProfile() { overlay.hidden = true; }

// Both fields are required per link: a fully blank row is dropped, a half
// filled or invalid one blocks the save with the faulty field marked, so
// nothing the walker typed disappears silently.
function saveProfile() {
  const links = [];
  let bad = false;
  for (const row of linksEl.children) {
    const labelInput = row.querySelector('.profile-link-label');
    const urlInput = row.querySelector('.profile-link-url');
    const label = labelInput.value.trim();
    const raw = urlInput.value.trim();
    if (!label && !raw) continue;
    const url = normalizeLinkUrl(raw);
    labelInput.classList.toggle('invalid', !label);
    urlInput.classList.toggle('invalid', !url);
    bad ||= !label || !url;
    links.push({ label, url });
  }
  errorEl.hidden = !bad;
  if (bad) return;
  profile = cleanProfile({ name: nameInput.value, bio: bioInput.value, bioHeading: bioHeadInput.value, links });
  deps.savePrefs();
  closeProfile();
  deps.showToast('Profile saved');
  for (const cb of listeners) cb(profile);
}

document.getElementById('btn-profile-save').addEventListener('click', saveProfile);
document.getElementById('btn-profile-cancel').addEventListener('click', closeProfile);
overlay.addEventListener('click', (e) => {
  if (e.target === overlay) closeProfile();   // backdrop cancels
});
// Registered before detail.js's publish-dialog listener (this module loads
// first), so an Escape over the stacked dialogs closes only this one.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !overlay.hidden) {
    e.stopImmediatePropagation();
    closeProfile();
  }
});
