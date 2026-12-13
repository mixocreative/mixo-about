# Mixo About

The Mixo Creative About dialog that every Mixo app shows: the studio, Adrian's profile and experience, a contact link,
and the open tools on GitHub. Apps load it live from GitHub Pages, so **an edit here reaches every app without
touching them** (Pages caches for about 10 minutes).

Preview: <https://mixocreative.github.io/mixo-about/?lang=zh-Hant> (`lang` optional).

Used by: mixoTerra (`mixocreative/mixoTerra`), Mixo Swatch (`mixocreative/mixoswatch`).

## Add it to a project (5 minutes)

1. **Put two lines in the app's page**, anywhere in `<body>`:

   ```html
   <mixo-about open-on-launch></mixo-about>
   <script type="module" src="https://mixocreative.github.io/mixo-about/about.js"></script>
   ```

   Drop `open-on-launch` if it should only open on demand.

2. **Open it from the app's logo or an About button:**

   ```js
   document.querySelector('#logo').addEventListener('click', () => document.querySelector('mixo-about')?.open?.());
   ```

   The `?.` keeps the button harmless if the dialog could not load (offline, blocked).

3. **Match the app's font** (optional; nothing else of the app's CSS reaches it):

   ```css
   mixo-about { --mixo-about-font: var(--font-sans); }
   ```

4. **Add the project to "Used by"** above.

No package, no build step, no copy of the files. Later edits to text, links, badges or layout happen here and reach
the app by themselves.

## API

| | |
|---|---|
| `open-on-launch` | Opens once the content has loaded. |
| `el.open()` / `el.close()` | Open or close it. `open()` does nothing until the content has loaded. |
| `el.isOpen` | `true` while it is open. |
| Language | Follows `<html lang>` (`en`, `zh-*`, `ja-*`; anything else shows English) and switches live when the app changes it. |
| `--mixo-about-font` | CSS custom property on the element: the font family. Default `system-ui, sans-serif`. |
| Closing | ✕ button, Esc, or a click on the backdrop. It is a native modal `<dialog>`: focus stays inside while open. |

## Bridging from a framework or a desktop app

It is a standard custom element, so any framework renders it as a plain tag. Load `about.js` once (in
`index.html`, or with a dynamic `import()`), then:

- **React**: `<mixo-about open-on-launch />`, opened through a ref: `ref.current?.open?.()`. In
  TypeScript, declare the tag once:
  ```ts
  declare global { namespace JSX { interface IntrinsicElements { 'mixo-about': { 'open-on-launch'?: boolean; ref?: unknown } } } }
  ```
- **Vue**: mark it as a custom element (`compilerOptions.isCustomElement: (tag) => tag === 'mixo-about'`), then
  `<mixo-about open-on-launch ref="about" />` and `this.$refs.about.open()`.
- **Svelte / plain HTML**: use the tag as is.
- **Electron / Tauri / any webview**: the same two lines work if the window may load
  `https://mixocreative.github.io` and `https://api.github.com`. An app that must run fully offline can vendor a copy
  of `about.js`, `arsenal.js`, `content.json` and `assets/` and point the `<script>` at it; that copy no longer
  updates by itself, so say so in the app's README.
- **Content-Security-Policy**: allow `https://mixocreative.github.io` in `script-src`, `connect-src` and `img-src`,
  and `https://api.github.com` in `connect-src` (the live repo list). Without the GitHub one the dialog still works
  and shows the curated list.

## Change it

- **Text, links, badges**: `content.json`. Every translated text is `{ "en", "zh-Hant", "ja" }` and is shown as plain text.
- **Profile and experience**: `profile` and `strengths` in `content.json` use the portrait, a tightly cropped signature SVG, and six gold credential images from the Mixoweb About page (`S:\ai\mixoweb\assets\img`). The signature also has a transparent PNG in `assets/`. Additional experience uses gold SVG icons. The Jewellery Institute, WSET, and Hong Kong Academy for Performing Arts marks are traced from Adrian's supplied logos; the Tencent mark is traced from [Tencent's media library](https://www.tencent.com/newsroom/media-resources/logos/). All assets live in `assets/` so the dialog and offline preview remain self-contained.
- **Profile logos**: The Cults mark and wordmark are vector-traced from page 1 of [Cults' own presentation](https://files.cults3d.com/files/press/Cults-Presentation.pdf); Behance uses the [Simple Icons Behance mark](https://github.com/simple-icons/simple-icons/blob/develop/icons/behance.svg). Both SVG files are bundled in `assets/` and embedded in the offline preview.
- **Open tools list**: read live from GitHub (public, not archived, newest activity first). A new public repository
  appears on its own. `github.curated` gives known ones a title and translated one-liner, and is the list shown when
  GitHub cannot be reached; `github.exclude` hides one. Forks only show when curated. Rules: `arsenal.js`.
  A curated `title` is one string, or `{ "en": ..., "zh-Hant": ... }` when a tool has its own Chinese name (the
  owner's names, 2026-12-13, same as mixocreative.com/zh/about).
- **Private tools**: `github.private` lists work whose code is private (mixoDental, mixoTerra, mixoSpatial, Senmori
  Lead Engine, MIXO Social Automator), worded as on the website's About page. Each is named and described, never
  linked to its repository; only an item with its own public app address (`site`, today only mixoTerra) links, and
  `arsenal.test.js` fails if any item points at github.com.
- **Tool pictures**: a curated or private item's `image` (`assets/tools/*.webp`) is the same picture as its card on
  mixocreative.com/about, cropped 3:2 to 240x160 (a few KB each) and shown as a thumbnail beside the name. When the
  site's picture changes, copy it again. `arsenal.test.js` fails if a shown tool has no picture or the file is missing
  (AI Task Delegation is the one exception: it has no About card).
- **Look**: `about.js` (`STYLE`). The dialog uses a shadow root so host app styles do not affect it.

## Check

```sh
node --test          # list rules, and every text present in all three languages
python -m http.server 8799   # then open http://localhost:8799/?lang=ja
```

Apps can test against a local checkout before publishing by routing
`https://mixocreative.github.io/mixo-about/**` to these files. Playwright (mixoTerra's `tests/browser_smoke.py`
does this):

```python
page.route("https://mixocreative.github.io/mixo-about/**",
           lambda route: route.fulfill(path=str(about_dir / route.request.url.split("/mixo-about/", 1)[1].split("?")[0])))
```

Blocking the route instead (`route.abort()`) proves the app still runs without the dialog.

## Trust

Every app that loads this runs `about.js` from here: only the owner should be able to push to this repository.

## Standalone local preview

Run `python build-preview.py` from the repository and open the generated
HTML file whose path it prints. Each build gets a fresh timestamped URL as well as a content hash,
so an in-app browser won't reuse a cached preview. It opens the studio introduction in Traditional
Chinese by default. Close the dialog to change the language, or use
`?lang=ja` for the Japanese preview. The file runs offline
with the curated repository list and embedded artwork.

Edit `about.js` for the modal layout and CSS, `content.json` for copy and links,
and `index.html` for the preview page. Run the builder again after editing.
