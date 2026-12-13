// The Projects list: the same projects, order, words and pictures as the mixocreative.com About page (owner
// 2026-12-13), read from content.json `projects`. Pure (no DOM), so `node --test` covers it. A project links only
// where it has a public address (its open repository, or its app); private work is named, never linked to its code.

/** Turns a page language ("zh-TW", "ja-JP", "en") into one of the three the content is written in. */
export function contentLang(lang = '') {
  const l = lang.toLowerCase();
  return l.startsWith('zh') ? 'zh-Hant' : l.startsWith('ja') ? 'ja' : 'en';
}

/**
 * @param {{ projects: Array<{ key: string, title: Record<string, string>, subtitle?: Record<string, string>,
 *   blurb: Record<string, string>, image: string, url?: string }> }} content content.json
 * @param {string} lang one of en, zh-Hant, ja; a missing translation falls back to English, a missing subtitle to none
 * @returns {{ key: string, title: string, subtitle: string, blurb: string, image: string, url?: string }[]}
 */
export function projects(content, lang) {
  return (content.projects ?? []).map((p) => ({
    key: p.key, url: p.url, image: p.image,
    title: p.title[lang] ?? p.title.en, subtitle: p.subtitle?.[lang] ?? '', blurb: p.blurb[lang] ?? p.blurb.en,
  }));
}
