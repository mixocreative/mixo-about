// node --test: the list rules and that content.json carries every field the dialog reads, in all three languages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arsenal, contentLang } from './arsenal.js';

const content = JSON.parse(readFileSync(new URL('content.json', import.meta.url), 'utf8'));
const repo = (name, pushed, extra = {}) => ({ name, html_url: `https://github.com/mixocreative/${name}`, description: `${name} from GitHub`, fork: false, archived: false, pushed_at: pushed, ...extra });

test('live repositories newest first, our translation over GitHub description', () => {
  const list = arsenal(content.github, 'zh-Hant', [repo('mixomesh', '2026-01-01'), repo('brand-new-tool', '2026-12-01')]);
  assert.deepEqual(list.map((i) => i.name), ['brand-new-tool', 'mixomesh']);
  assert.equal(list[0].blurb, 'brand-new-tool from GitHub');
  assert.equal(list[1].blurb, content.github.curated.mixomesh['zh-Hant']);
});

test('excluded, archived, private and uncurated forks are left out; a curated fork stays', () => {
  const list = arsenal(content.github, 'en', [repo('pussnpooch', '2026-01-01'), repo('old', '2026-01-01', { archived: true }),
    repo('secret', '2026-01-01', { private: true }), repo('someone-elses', '2026-01-01', { fork: true }), repo('claude-pstack-setup', '2026-01-01', { fork: true })]);
  assert.deepEqual(list.map((i) => i.name), ['claude-pstack-setup']);
});

test('offline: the curated list, translated', () => {
  const list = arsenal(content.github, 'ja');
  assert.equal(list.length, Object.keys(content.github.curated).length);
  assert.ok(list.every((i) => i.blurb));
});

test('page languages map to the three written ones', () => {
  assert.deepEqual(['zh-TW', 'zh-Hant', 'ja-JP', 'en', '', 'fr'].map(contentLang), ['zh-Hant', 'zh-Hant', 'ja', 'en', 'en', 'en']);
});

test('content.json has every text in en, zh-Hant and ja, and the files it points to exist', () => {
  const texts = [content.name, content.tagline, content.hero, content.intro, content.founder, content.thisTool, content.work.title,
    ...content.work.cards.flatMap((card) => [card.title, card.body]), ...content.badges.map((b) => b.label), content.github.title, content.github.all,
    ...Object.values(content.apps).flatMap((a) => [a.line, ...(a.story ? [a.story] : []), ...a.links.map((l) => l.label)]), ...content.links.map((l) => l.label),
    ...Object.values(content.github.curated)];
  for (const text of texts) for (const lang of ['en', 'zh-Hant', 'ja']) assert.ok(text[lang], `missing ${lang}: ${JSON.stringify(text).slice(0, 60)}`);
  for (const src of [content.logo, ...content.badges.map((b) => b.src)]) readFileSync(new URL(src, import.meta.url));
});
