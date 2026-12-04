# Mixo About

The Mixo Creative About dialog that every Mixo app shows: the studio, the founder, a call for projects and roles,
and the open tools on GitHub. Apps load it live from GitHub Pages, so **an edit here reaches every app without
touching them** (Pages caches for about 10 minutes).

Preview: <https://mixocreative.github.io/mixo-about/?app=mixoteratw&lang=zh-Hant> (`app` and `lang` optional).

## Use it in an app

```html
<mixo-about app="mixoteratw" open-on-launch></mixo-about>
<script type="module" src="https://mixocreative.github.io/mixo-about/about.js"></script>
```

- `app`: picks the app's own "This tool" line, optional story and extra buttons from `content.json` → `apps`. Add an
  entry there for a new app.
- `open-on-launch`: opens once the content has loaded. Without it, open it yourself:
  `document.querySelector('mixo-about').open()` (also `close()`, `isOpen`).
- Language follows `<html lang>` (`en`, `zh-*`, `ja-*`), and changes with it.
- Font: set `--mixo-about-font` on the element (e.g. `mixo-about { --mixo-about-font: var(--font-sans); }`). Nothing
  else from the app reaches it: it draws in a shadow root.
- If it cannot load (offline, blocked), the app is unaffected; there is just no dialog.

Used by: mixoTeraTW (`mixocreative/mixoTeraTW`), Mixo Swatch (`mixocreative/mixoswatch`).

## Change it

- **Text, links, badges**: `content.json`. Every text is `{ "en", "zh-Hant", "ja" }`. Only `<b>…</b>` is markup;
  anything else shows as typed.
- **Open tools list**: read live from GitHub (public, not archived, newest activity first). A new public repository
  appears on its own. `github.curated` gives known ones a title and translated one-liner, and is the list shown when
  GitHub cannot be reached; `github.exclude` hides one. Forks only show when curated. Rules: `arsenal.js`.
- **Look**: `about.js` (`STYLE`). Layout from the Stitch design "Mixo About"
  (stitch.google.com/projects/18073740981031401882), in the Mixo app palette.

## Check

```sh
node --test          # list rules, and every text present in all three languages
python -m http.server 8799   # then open http://localhost:8799/?app=mixoswatch&lang=ja
```

Apps can test against a local checkout before publishing by routing
`https://mixocreative.github.io/mixo-about/**` to these files (mixoTeraTW's `tests/browser_smoke.py` does).

## Trust

Every app that loads this runs `about.js` from here: only the owner should be able to push to this repository.
