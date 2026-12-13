// The open-work list: which GitHub repositories the About dialog shows, in which order, with which one-liner. Pure
// (no DOM), so `node --test` covers it. Rules: public, not archived, not excluded; forks only when curated (a port
// the owner maintains); newest activity first. With no answer from GitHub the curated list stands in, in its order.

/** Turns a page language ("zh-TW", "ja-JP", "en") into one of the three the content is written in. */
export function contentLang(lang = '') {
  const l = lang.toLowerCase();
  return l.startsWith('zh') ? 'zh-Hant' : l.startsWith('ja') ? 'ja' : 'en';
}

// New repositories get a readable title until a display name is set in content.json.
function displayName(name) {
  return name.replace(/[-_.]+/g, ' ').replace(/(^|\s)\p{L}/gu, (letter) => letter.toUpperCase());
}

// A title is one string for every language, or { en, zh-Hant?, ja? } when the owner names a tool differently in one.
function localTitle(title, lang) {
  return typeof title === 'object' && title !== null ? title[lang] ?? title.en : title;
}

/**
 * Private work: named and described, never linked to its code (the repositories are private). Only an item with
 * its own public app address (`site`) links, and it links there.
 * @returns {{ title: string, url?: string, blurb: string, image?: string }[]}
 */
export function privateWork(github, lang) {
  return (github.private?.items ?? []).map((i) => ({ title: localTitle(i.title, lang), url: i.site, blurb: i.blurb[lang] ?? i.blurb.en, image: i.image }));
}

/**
 * @param {{ user: string, exclude: string[], curated: Record<string, {title?: string} & Record<string, string>> }} github content.json's github block
 * @param {string} lang one of en, zh-Hant, ja
 * @param {Array<{name: string, html_url: string, description: string | null, fork: boolean, archived: boolean, private?: boolean, pushed_at: string}>} [repos] GitHub's listing
 * @returns {{ name: string, title: string, url: string, blurb: string, image?: string }[]} image: the same picture as the
 *   tool's mixocreative.com About card, relative to this repository
 */
export function arsenal(github, lang, repos) {
  const curated = github.curated ?? {};
  const exclude = new Set(github.exclude ?? []);
  const item = (name, url, description) => ({ name, url, title: localTitle(curated[name]?.title, lang) ?? displayName(name), blurb: curated[name]?.[lang] ?? description ?? '', image: curated[name]?.image });
  if (!repos?.length) {
    return Object.keys(curated)
      .filter((name) => !exclude.has(name))
      .map((name) => item(name, `https://github.com/${github.user}/${name}`));
  }
  return repos
    .filter((r) => !r.private && !r.archived && !exclude.has(r.name) && (!r.fork || r.name in curated))
    .sort((a, b) => b.pushed_at.localeCompare(a.pushed_at))
    .map((r) => item(r.name, r.html_url, r.description));
}
