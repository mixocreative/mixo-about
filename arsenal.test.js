// node --test: the Projects list and that content.json carries every field the dialog reads, in all three languages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { contentLang, projects } from './arsenal.js';

const content = JSON.parse(readFileSync(new URL('content.json', import.meta.url), 'utf8'));

// Owner 2026-12-13: "Projects" lists what mixocreative.com/about shows, in its order. If the About page changes,
// regenerate content.json from it and update this list in the same commit.
test('the projects are the About page cards, in its order', () => {
  assert.deepEqual(projects(content, 'en').map((p) => p.key), ['website', 'mixodental', 'mixoterra', '3dgen', 'tile', 'mixomesh',
    'mixospatial', 'mixoswatch', 'senmori-leads', 'mixo-sns', 'ecommerce-cia', 'cia', 'human-code', 'twsy']);
});

test('in-house tools never show (owner 2026-12-13: "not for other ppl to use")', () => {
  const keys = projects(content, 'en').map((p) => p.key);
  for (const hidden of ['mixo-about', 'mixo-app-style']) assert.ok(!keys.includes(hidden), hidden);
});

test('private work is named, never linked to its code; links go only to open repositories or the app itself', () => {
  const urls = Object.fromEntries(projects(content, 'en').map((p) => [p.key, p.url]));
  for (const key of ['mixodental', '3dgen', 'mixospatial', 'senmori-leads', 'mixo-sns']) assert.equal(urls[key], undefined, key);
  assert.equal(urls.mixoterra, 'https://terra.mixocreative.com/');
  assert.equal(urls.website, 'https://mixocreative.com/');
  for (const [key, url] of Object.entries(urls)) assert.ok(!url || url.startsWith('https://'), key);
});

test('every project has a title and one-liner in every language, and a picture that exists', () => {
  for (const lang of ['en', 'zh-Hant', 'ja'])
    for (const p of projects(content, lang)) assert.ok(p.title && p.blurb && p.image, `${p.key} ${lang}`);
  // A picture path that 404s is a silent blank square.
  for (const p of content.projects) readFileSync(new URL(p.image, import.meta.url));
});

test('a missing translation falls back to English; a missing subtitle to none', () => {
  const one = { projects: [{ key: 'x', title: { en: 'Tool' }, subtitle: { 'zh-Hant': '工具' }, blurb: { en: 'b' }, image: 'i' }] };
  assert.deepEqual(projects(one, 'ja')[0], { key: 'x', url: undefined, image: 'i', title: 'Tool', subtitle: '', blurb: 'b' });
  assert.equal(projects(one, 'zh-Hant')[0].subtitle, '工具');
});
test('page languages map to the three written ones', () => {
  assert.deepEqual(['zh-TW', 'zh-Hant', 'ja-JP', 'en', '', 'fr'].map(contentLang), ['zh-Hant', 'zh-Hant', 'ja', 'en', 'en', 'en']);
});

test('content.json has every text in en, zh-Hant and ja, and the files it points to exist', () => {
  const texts = [content.name, content.tagline, content.hero, content.profile.heading, content.profile.role, ...content.profile.points,
    content.strengths.title, ...content.strengths.items.flatMap((item) => [item.title, item.body]), content.work.title,
    ...content.work.cards.flatMap((card) => [card.title, card.body]), ...content.badges.map((b) => b.label), content.github.title, content.github.all,
    ...content.links.map((l) => l.label),
    content.github.title]; // project texts: the test above
  for (const text of texts) for (const lang of ['en', 'zh-Hant', 'ja']) assert.ok(text[lang], `missing ${lang}: ${JSON.stringify(text).slice(0, 60)}`);
  assert.equal(content.links.find((link) => link.primary).href, 'https://mixocreative.com/');
  assert.equal(content.profile.signature, 'assets/signature.svg');
  readFileSync(new URL('assets/signature.png', import.meta.url));
  assert.ok(content.strengths.items.some((item) => item.title.en === 'Art Director' && item.images.includes('assets/credential-tencent.svg')));
  for (const src of [content.logo, ...Object.values(content.wordmarks), content.profile.photo, content.profile.signature,
    ...content.strengths.items.flatMap((item) => item.images), ...content.work.cards.map((card) => card.icon),
    ...content.badges.map((b) => b.src),
    ...content.links.flatMap((l) => l.icon ? [l.icon] : [])])
    readFileSync(new URL(src, import.meta.url));
});
