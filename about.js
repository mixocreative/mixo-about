// <mixo-about>: the Mixo Creative About dialog every Mixo app shows, loaded live from this repository so one edit
// here (content.json, or this file) reaches every app without touching them. See README.md for how an app uses it.
//
//   <mixo-about app="mixoteratw" open-on-launch></mixo-about>
//   <script type="module" src="https://mixocreative.github.io/mixo-about/about.js"></script>
//   … any button: document.querySelector('mixo-about').open()
//
// Traps:
// - It draws in a shadow root on purpose: the host app's CSS must not restyle it, and its CSS must not leak out.
// - The language follows <html lang> (watched), so the host's own language switch is all it needs.
// - Content text is never parsed as HTML: only <b>…</b> is turned into bold, everything else stays text, and
//   GitHub descriptions are plain text (they are other people's input for forks and new repositories).
import { arsenal, contentLang } from './arsenal.js';

const BASE = new URL('.', import.meta.url);
const REPOS = (user) => `https://api.github.com/users/${user}/repos?per_page=100&sort=pushed`;

// Layout from the Stitch design "Mixo About" (stitch.google.com/projects/18073740981031401882), in the Mixo app palette:
// paper, ink, hairlines, 2 px corners, one red (the Start a project button and the "This tool" label).
const STYLE = `
:host { all: initial; }
dialog { box-sizing: border-box; width: min(600px, calc(100vw - 24px)); max-height: calc(100vh - 32px); padding: 0; overflow: auto;
  border: 1px solid #c4bdb0; border-radius: 2px; background: #fbfaf7; color: #3b3631; font: 400 12px/1.6 var(--mixo-about-font, system-ui, sans-serif); }
dialog::backdrop { background: rgb(59 54 49 / .5); }
section { padding: 14px 20px; border-bottom: 1px solid #dcd7cd; }
.head { display: flex; align-items: center; gap: 12px; padding: 12px 20px; }
.head img { width: 36px; height: 36px; }
.head h2 { margin: 0; font-size: 15px; font-weight: 700; line-height: 1.3; }
.tag { margin: 0; color: #8a847a; font-size: 11px; }
.close { margin-left: auto; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 2px; background: transparent; color: #3b3631; cursor: pointer; font: 14px/1 system-ui, sans-serif; }
.close:hover { background: #ebe8e1; }
.hero .line { margin: 0; font-size: 21px; font-weight: 500; line-height: 1.4; letter-spacing: -.005em; }
.hero p:not(.line) { margin: 6px 0 0; color: #8a847a; }
.founder { background: #f7efeb; }
.founder p { margin: 0 0 8px; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { display: inline-flex; align-items: center; gap: 5px; height: 22px; padding: 0 8px 0 4px; border: 1px solid #e0cc9f; border-radius: 2px; background: #fbf3df; color: #6e5520; font-size: 11px; }
.chip img { height: 16px; width: auto; }
.tool { display: flex; gap: 10px; align-items: baseline; }
.tool > span:first-child { flex: none; color: #7f0019; font-size: 11px; font-weight: 700; }
.story { margin: 6px 0 0; color: #8a847a; font-size: 11px; }
h3 { margin: 0 0 8px; font-size: 11px; font-weight: 700; color: #8a847a; letter-spacing: .06em; }
.cards { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; }
.card { padding: 10px 12px; border: 1px solid #dcd7cd; border-radius: 2px; background: #f4f2ed; }
.card b { display: block; margin-bottom: 4px; }
.card span { color: #8a847a; }
.links { display: flex; flex-wrap: wrap; gap: 6px; }
.links a { display: inline-flex; align-items: center; height: 26px; padding: 0 10px; border: 1px solid #c4bdb0; border-radius: 2px; color: #3b3631; text-decoration: none; }
.links a:hover { background: #ebe8e1; }
.links a.primary { background: #7f0019; border-color: #7f0019; color: #f4f2ed; font-weight: 700; }
.links a.primary:hover { background: #96102b; }
.tools-head { display: flex; justify-content: space-between; align-items: baseline; }
.tools-head a { color: #3b3631; font-size: 11px; text-decoration: none; } .tools-head a:hover { text-decoration: underline; }
ul { display: grid; grid-template-columns: 1fr 1fr; column-gap: 20px; margin: 0; padding: 0; list-style: none; }
li { padding: 5px 0; border-bottom: 1px solid #ebe8e1; }
li a { display: block; color: #3b3631; font-weight: 700; text-decoration: none; } li a:hover { color: #7f0019; }
li span { color: #8a847a; font-size: 11px; }
.foot { margin: 0; padding: 8px 20px; background: #f7efeb; color: #8a847a; font-size: 10.5px; }
@media (max-width: 520px) { .cards, ul { grid-template-columns: 1fr; } .hero .line { font-size: 18px; } }
`;

const el = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
/** Text with <b>…</b> made bold; nothing else is markup. */
const rich = (text = '') => text.split(/<b>(.*?)<\/b>/).map((part, i) => (i % 2 ? el('b', { textContent: part }) : part));
const link = (href, ...children) => el('a', { href, target: '_blank', rel: 'noopener' }, ...children);

class MixoAbout extends HTMLElement {
  #content; #repos; #dialog;

  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: 'open' });
    root.append(el('style', { textContent: STYLE }));
    this.#dialog = root.appendChild(el('dialog', { part: 'dialog' }));
    // Backdrop click closes; the dialog's own padding is the dialog element too, so test against its box.
    this.#dialog.addEventListener('click', (event) => {
      const box = this.#dialog.getBoundingClientRect();
      if (event.target === this.#dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) this.close();
    });
    new MutationObserver(() => this.#render()).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    fetch(new URL('content.json', BASE)).then((r) => r.json()).then((content) => {
      this.#content = content;
      this.#render();
      if (this.hasAttribute('open-on-launch')) this.open();
      // 60 unauthenticated calls an hour per address: a refused or failed call keeps the curated list.
      return fetch(REPOS(content.github.user)).then((r) => (r.ok ? r.json() : undefined)).then((repos) => {
        if (Array.isArray(repos)) { this.#repos = repos; this.#render(); }
      });
    }).catch((error) => console.warn('mixo-about: content not loaded', error));
  }

  /** Opens the dialog; does nothing until the content has loaded. */
  open() { if (this.#content && !this.#dialog.open) this.#dialog.showModal(); }
  close() { this.#dialog?.close(); }
  get isOpen() { return !!this.#dialog?.open; }

  #render() {
    const c = this.#content; if (!c) return;
    const lang = contentLang(document.documentElement.lang);
    const t = (field) => field?.[lang] ?? field?.en ?? '';
    const app = c.apps?.[this.getAttribute('app') ?? ''];
    const close = el('button', { className: 'close', type: 'button', textContent: '✕', title: 'Close' });
    close.setAttribute('aria-label', 'Close');
    close.addEventListener('click', () => this.close());
    this.#dialog.setAttribute('aria-labelledby', 'title');
    const github = `https://github.com/${c.github.user}`;
    this.#dialog.replaceChildren(
      el('section', { className: 'head' }, el('img', { src: new URL(c.logo, BASE).href, alt: '' }),
        el('div', {}, el('h2', { id: 'title', textContent: t(c.name) }), el('p', { className: 'tag', textContent: t(c.tagline) })), close),
      el('section', { className: 'hero' }, el('p', { className: 'line', textContent: t(c.hero) }), el('p', { textContent: t(c.intro) })),
      el('section', { className: 'founder' }, el('p', { textContent: t(c.founder) }),
        el('div', { className: 'chips' }, ...c.badges.map((b) => el('span', { className: 'chip' }, el('img', { src: new URL(b.src, BASE).href, alt: '' }), t(b.label))))),
      ...(app ? [el('section', {}, el('div', { className: 'tool' }, el('span', { textContent: t(c.thisTool) }), el('span', {}, ...rich(t(app.line)))),
        ...(app.story ? [el('p', { className: 'story' }, ...rich(t(app.story)))] : []))] : []),
      el('section', {}, el('h3', { textContent: t(c.work.title) }),
        el('div', { className: 'cards' }, ...c.work.cards.map((card) => el('div', { className: 'card' }, el('b', { textContent: t(card.title) }), el('span', { textContent: t(card.body) })))),
        el('div', { className: 'links' }, ...[...c.links, ...(app?.links ?? [])].map((l) => Object.assign(link(l.href, t(l.label)), { className: l.primary ? 'primary' : '' })))),
      el('section', {}, el('div', { className: 'tools-head' }, el('h3', { textContent: t(c.github.title) }), link(github, t(c.github.all))),
        el('ul', {}, ...arsenal(c.github, lang, this.#repos).map((r) => el('li', {}, link(r.url, r.title), el('span', { textContent: r.blurb }))))),
      el('p', { className: 'foot', textContent: c.foot })
    );
  }
}

if (!customElements.get('mixo-about')) customElements.define('mixo-about', MixoAbout);
