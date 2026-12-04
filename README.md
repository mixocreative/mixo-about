# Mixo About

The Mixo Creative About dialog that every Mixo app shows: the studio, the founder, a call for projects and roles,
and the open tools on GitHub. Apps load it live from GitHub Pages, so **an edit here reaches every app without
touching them** (Pages caches for about 10 minutes).

Preview: <https://mixocreative.github.io/mixo-about/?app=mixoteratw&lang=zh-Hant> (`app` and `lang` optional).

Used by: mixoTeraTW (`mixocreative/mixoTeraTW`), Mixo Swatch (`mixocreative/mixoswatch`).

## Add it to a project (5 minutes)

1. **Give the app its entry** in this repo's `content.json` → `apps`. Skip this and the dialog still works, just
   without a "This tool" line. The key is the `app` attribute you will use; every text in all three languages:

   ```json
   "apps": {
     "myapp": {
       "line":  { "en": "<b>My App</b> — what it does in one line.", "zh-Hant": "<b>My App</b>——…", "ja": "<b>My App</b>——…" },
       "story": { "en": "Optional second line.", "zh-Hant": "…", "ja": "…" },
       "links": [{ "href": "https://…/help", "label": { "en": "How to use ↗", "zh-Hant": "使用說明 ↗", "ja": "使い方 ↗" } }]
     }
   }
   ```

   `story` is optional, `links` may be `[]`. Run `node --test` (it fails on a missing language), commit, push.
   Pages publishes in about a minute.

2. **Put two lines in the app's page**, anywhere in `<body>`:

   ```html
   <mixo-about app="myapp" open-on-launch></mixo-about>
   <script type="module" src="https://mixocreative.github.io/mixo-about/about.js"></script>
   ```

   Drop `open-on-launch` if it should only open on demand.

3. **Open it from the app's logo or an About button:**

   ```js
   document.querySelector('#logo').addEventListener('click', () => document.querySelector('mixo-about')?.open?.());
   ```

   The `?.` keeps the button harmless if the dialog could not load (offline, blocked).

4. **Match the app's font** (optional; nothing else of the app's CSS reaches it):

   ```css
   mixo-about { --mixo-about-font: var(--font-sans); }
   ```

5. **Add the project to "Used by"** above.

No package, no build step, no copy of the files. Later edits to text, links, badges or layout happen here and reach
the app by themselves.

## API

| | |
|---|---|
| `app="key"` | Picks the app's "This tool" line, optional story and extra buttons from `content.json` → `apps`. |
| `open-on-launch` | Opens once the content has loaded. |
| `el.open()` / `el.close()` | Open or close it. `open()` does nothing until the content has loaded. |
| `el.isOpen` | `true` while it is open. |
| Language | Follows `<html lang>` (`en`, `zh-*`, `ja-*`; anything else shows English) and switches live when the app changes it. |
| `--mixo-about-font` | CSS custom property on the element: the font family. Default `system-ui, sans-serif`. |
| Closing | ✕ button, Esc, or a click on the backdrop. It is a native modal `<dialog>`: focus stays inside while open. |

## Bridging from a framework or a desktop app

It is a standard custom element, so any framework renders it as a plain tag. Load `about.js` once (in
`index.html`, or with a dynamic `import()`), then:

- **React**: `<mixo-about app="myapp" open-on-launch />`, opened through a ref: `ref.current?.open?.()`. In
  TypeScript, declare the tag once:
  ```ts
  declare global { namespace JSX { interface IntrinsicElements { 'mixo-about': { app?: string; 'open-on-launch'?: boolean; ref?: unknown } } } }
  ```
- **Vue**: mark it as a custom element (`compilerOptions.isCustomElement: (tag) => tag === 'mixo-about'`), then
  `<mixo-about app="myapp" open-on-launch ref="about" />` and `this.$refs.about.open()`.
- **Svelte / plain HTML**: use the tag as is.
- **Electron / Tauri / any webview**: the same two lines work if the window may load
  `https://mixocreative.github.io` and `https://api.github.com`. An app that must run fully offline can vendor a copy
  of `about.js`, `arsenal.js`, `content.json` and `assets/` and point the `<script>` at it; that copy no longer
  updates by itself, so say so in the app's README.
- **Content-Security-Policy**: allow `https://mixocreative.github.io` in `script-src`, `connect-src` and `img-src`,
  and `https://api.github.com` in `connect-src` (the live repo list). Without the GitHub one the dialog still works
  and shows the curated list.

## Change it

- **Text, links, badges**: `content.json`. Every text is `{ "en", "zh-Hant", "ja" }`. Only `<b>…</b>` is markup;
  anything else shows as typed.
- **Open tools list**: read live from GitHub (public, not archived, newest activity first). A new public repository
  appears on its own. `github.curated` gives known ones a title and translated one-liner, and is the list shown when
  GitHub cannot be reached; `github.exclude` hides one. Forks only show when curated. Rules: `arsenal.js`.
- **Look**: `about.js` (`STYLE`). Layout from the Stitch design "Mixo About"
  (stitch.google.com/projects/18073740981031401882), in the Mixo app palette.
- **Renaming an app**: rename its key under `apps` and its `app="…"` attribute together; until both are live the
  app shows no "This tool" line, nothing worse.

## Check

```sh
node --test          # list rules, and every text present in all three languages
python -m http.server 8799   # then open http://localhost:8799/?app=mixoswatch&lang=ja
```

Apps can test against a local checkout before publishing by routing
`https://mixocreative.github.io/mixo-about/**` to these files. Playwright (mixoTeraTW's `tests/browser_smoke.py`
does this):

```python
page.route("https://mixocreative.github.io/mixo-about/**",
           lambda route: route.fulfill(path=str(about_dir / route.request.url.split("/mixo-about/", 1)[1].split("?")[0])))
```

Blocking the route instead (`route.abort()`) proves the app still runs without the dialog.

## Trust

Every app that loads this runs `about.js` from here: only the owner should be able to push to this repository.
