// node --test: the list rules and that content.json carries every field the dialog reads, in all three languages.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { arsenal, contentLang, privateWork } from './arsenal.js';

const content = JSON.parse(readFileSync(new URL('content.json', import.meta.url), 'utf8'));
const repo = (name, pushed, extra = {}) => ({ name, html_url: `https://github.com/mixocreative/${name}`, description: `${name} from GitHub`, fork: false, archived: false, pushed_at: pushed, ...extra });

test('live repositories newest first, our translation over GitHub description', () => {
  const list = arsenal(content.github, 'zh-Hant', [repo('mixomesh', '2026-01-01'), repo('brand-new-tool', '2026-12-01')]);
  assert.deepEqual(list.map((i) => i.name), ['brand-new-tool', 'mixomesh']);
  assert.deepEqual(list.map((i) => i.title), ['Brand New Tool', content.github.curated.mixomesh.title['zh-Hant']]);
  assert.equal(list[0].blurb, 'brand-new-tool from GitHub');
  assert.equal(list[1].blurb, content.github.curated.mixomesh['zh-Hant']);
});

test('excluded, archived, private and uncurated forks are left out; a curated fork stays', () => {
  const github = { ...content.github, curated: { ...content.github.curated, 'maintained-fork': { en: 'Maintained fork' } } };
  const list = arsenal(github, 'en', [repo('pussnpooch', '2026-01-01'), repo('old', '2026-01-01', { archived: true }),
    repo('secret', '2026-01-01', { private: true }), repo('someone-elses', '2026-01-01', { fork: true }), repo('maintained-fork', '2026-01-01', { fork: true })]);
  assert.deepEqual(list.map((i) => i.name), ['maintained-fork']);
});

test('offline: the curated list, translated', () => {
  const list = arsenal(content.github, 'ja');
  assert.equal(list.length, Object.keys(content.github.curated).filter((name) => !content.github.exclude.includes(name)).length);
  assert.ok(list.every((i) => i.blurb));
});

test('hidden projects stay out of both live and offline lists', () => {
  // mixo-about and mixo-app-style are in-house (owner 2026-12-13: "not for other ppl to use").
  const hidden = ['senmori', 'claude-pstack-setup', 'mixo-ar', 'comfyui-mixo3dtools', 'mixodental', 'mixo-about', 'mixo-app-style'];
  const live = hidden.map((name) => repo(name, '2026-12-01'));
  for (const repos of [live, undefined]) {
    const names = arsenal(content.github, 'en', repos).map((item) => item.name);
    for (const name of hidden) assert.ok(!names.includes(name), name);
  }
});

test('a curated title may differ per language (the owner names tools in Chinese differently)', () => {
  const github = { ...content.github, curated: { tool: { title: { en: 'Tool', 'zh-Hant': '工具名稱' }, en: 'x', 'zh-Hant': 'y', ja: 'z' } } };
  const [zh] = arsenal(github, 'zh-Hant', [repo('tool', '2026-12-01')]);
  const [ja] = arsenal(github, 'ja', [repo('tool', '2026-12-01')]);
  assert.equal(zh.title, '工具名稱');
  assert.equal(ja.title, 'Tool', 'a language without its own title falls back to English');
});

test('private work is named, never linked to its code; only an item with its own app address links', () => {
  const items = privateWork(content.github, 'zh-Hant');
  assert.ok(items.length >= 5);
  assert.ok(items.every((i) => i.title && i.blurb));
  for (const i of items) assert.ok(!i.url || !i.url.includes('github.com'), `${i.title} links to its private repository`);
  assert.deepEqual(items.filter((i) => i.url).map((i) => i.url), ['https://terra.mixocreative.com/']);
});

test('every public tool the owner lists has a one-liner in every language (GitHub may have none)', () => {
  for (const name of ['human-code', 'mixo-app-style', 'cia', 'ecommerce-cia'])
    for (const lang of ['en', 'zh-Hant', 'ja']) assert.ok(content.github.curated[name]?.[lang], `${name} ${lang}`);
});

// Owner 2026-12-13: the dialog shows the same pictures as the mixocreative.com About cards. A row without one
// looks unfinished, and a picture path that 404s is a silent blank square.
test('every shown tool and every private project has a picture that exists', () => {
  const shown = [...arsenal(content.github, 'en'), ...privateWork(content.github, 'en')]
    .filter((i) => i.name !== 'token-economy-delegation'); // a process skill with no About card, so no picture
  assert.ok(shown.length >= 12);
  for (const i of shown) {
    assert.ok(i.image, `${i.title} has no picture`);
    readFileSync(new URL(i.image, import.meta.url));
  }
});

test('page languages map to the three written ones', () => {
  assert.deepEqual(['zh-TW', 'zh-Hant', 'ja-JP', 'en', '', 'fr'].map(contentLang), ['zh-Hant', 'zh-Hant', 'ja', 'en', 'en', 'en']);
});

test('content.json has every text in en, zh-Hant and ja, and the files it points to exist', () => {
  const texts = [content.name, content.tagline, content.hero, content.profile.heading, content.profile.role, ...content.profile.points,
    content.strengths.title, ...content.strengths.items.flatMap((item) => [item.title, item.body]), content.work.title,
    ...content.work.cards.flatMap((card) => [card.title, card.body]), ...content.badges.map((b) => b.label), content.github.title, content.github.all,
    ...content.links.map((l) => l.label),
    ...Object.values(content.github.curated), content.github.private.title,
    ...content.github.private.items.map((item) => item.blurb)]; // titles may be one name for all languages (mixoTerra)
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
