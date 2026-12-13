// <mixo-about>: the Mixo Creative About dialog every Mixo app shows, loaded live from this repository so one edit
// here (content.json, or this file) reaches every app without touching them. See README.md for how an app uses it.
//
//   <mixo-about open-on-launch></mixo-about>
//   <script type="module" src="https://mixocreative.github.io/mixo-about/about.js"></script>
//   … any button: document.querySelector('mixo-about').open()
//
// Traps:
// - It draws in a shadow root on purpose: the host app's CSS must not restyle it, and its CSS must not leak out.
// - The language follows <html lang> (watched), so the host's own language switch is all it needs.
// - Content text is never parsed as HTML: only <b>…</b> is turned into bold, everything else stays text, and
//   GitHub descriptions are plain text (they are other people's input for forks and new repositories).
import { arsenal, contentLang, privateWork } from './arsenal.js';

const BASE = new URL('.', import.meta.url);
const REPOS = (user) => `https://api.github.com/users/${user}/repos?per_page=100&sort=pushed`;

const STYLE = `
:host { all: initial; }
dialog {
  --ink: #252321; --muted: #625d56; --line: #e3ded7; --surface: #fff;
  --panel: #f5f2ee; --social-panel: #eeebe6;
  --accent: #2c2926; --accent-hover: #171614;
  box-sizing: border-box; width: min(660px, calc(100vw - 24px)); max-height: calc(100vh - 32px);
  max-height: calc(100dvh - 32px); padding: 0; overflow: auto; overscroll-behavior: contain;
  border: 1px solid var(--line); border-radius: 20px; background: var(--surface); color: var(--ink);
  box-shadow: 0 24px 80px rgb(35 30 25 / .24);
  font: 400 14px/1.55 var(--mixo-about-font, system-ui, sans-serif);
}
dialog::backdrop { background: rgb(38 34 30 / .52); }
p, h2, h3, figure { margin: 0; }
h3 { font-size: 15px; font-weight: 700; }
a { color: var(--accent); text-underline-offset: 3px; }
:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
.icon-control {
  box-sizing: border-box; display: inline-grid; place-items: center; width: 44px; height: 44px;
  flex: 0 0 44px; border: 1px solid var(--line); border-radius: 10px; padding: 0;
  background: var(--surface); color: var(--ink); cursor: pointer;
}
.icon-control:hover { background: var(--panel); color: var(--accent); }
.close { border-color: transparent; border-radius: 50%; }
.icon { width: 19px; height: 19px; }
.hero, .badges, .profile, .strengths, .work, .tools { padding: 20px 28px; border-bottom: 1px solid var(--line); }
.hero { background: var(--panel); padding-top: 26px; padding-bottom: 0; border-bottom: 0; }
.hero-title { position: relative; display: flex; justify-content: center; align-items: center; min-height: 64px; }
.hero-lockup { display: flex; align-items: center; justify-content: center; gap: 12px; max-width: 100%; }
.hero-mark { display: block; flex: none; width: 64px; height: 64px; object-fit: contain; }
.hero-brand { display: block; flex: none; min-width: 0; height: auto; margin: 0; padding: 0; line-height: 0; }
.hero-wordmarks { display: flex; align-items: center; justify-content: flex-start; flex-wrap: nowrap; gap: 8px 12px; min-width: 0; }
.hero-wordmarks img { display: block; flex: none; width: auto; object-fit: contain; }
.hero-wordmarks img:first-child { height: 40px; }
.hero-wordmarks img:last-child { height: 30px; }
.hero-title > .close { position: absolute; top: 50%; right: 0; transform: translateY(-50%); }
.hero p { margin-top: 10px; font-size: 15px; max-width: 62ch; }
.hero .story, .card p, li span, .foot p { color: var(--muted); }
.badges {
  display: flex; justify-content: center; align-items: center; padding-bottom: 0; border-bottom: 0;
  background: var(--panel); color: var(--ink);
}
.badge-list { display: flex; flex-wrap: wrap; justify-content: center; gap: 4px 16px; width: 100%; }
.badge-list img { display: block; height: 90px; width: auto; max-width: 100%; object-fit: contain; }
.profile { display: grid; grid-template-columns: 96px minmax(0, 1fr); align-items: start; gap: 12px 16px; }
.profile-visual { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; }
.profile .portrait { width: 96px; height: 96px; border-radius: 50%; object-fit: cover; }
.profile .eyebrow { color: var(--muted); font-size: 11px; font-weight: 700; letter-spacing: .06em; }
.profile h3 { font-size: 16px; }
.profile .role { margin-top: 2px; color: var(--muted); font-size: 12px; }
.profile .points { margin: 8px 0 0; padding-left: 17px; color: var(--muted); font-size: 12px; line-height: 1.4; }
.profile .points li { overflow-wrap: anywhere; }
.profile .points li + li { margin-top: 3px; }
.profile .signature { display: block; width: 96px; height: auto; }
.strengths { background: var(--panel); }
.strengths summary { display: flex; align-items: center; gap: 8px; min-height: 32px; cursor: pointer; list-style: none; }
.strengths summary::-webkit-details-marker { display: none; }
.strengths summary .icon { transition: transform .15s ease; }
.strengths details[open] summary .icon { transform: rotate(90deg); }
.strengths summary h3 { display: flex; align-items: center; flex: 1; gap: 12px; margin: 0; }
.strengths summary h3::after { content: ''; flex: 1; border-top: 1px solid var(--line); }
.career-pill { display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px; border: 1px solid transparent; border-radius: 999px; color: var(--ink); white-space: nowrap; transition: background-color .18s ease, color .18s ease, border-color .18s ease, transform .18s ease; }
.strengths summary:hover .career-pill, .strengths summary:focus-visible .career-pill { transform: translateY(-1px); border-color: #171614; background: #171614; color: #fff; }
.strengths .strength-grid { margin-top: 12px; }
.strength-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.strength-card { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 10px; align-items: center; padding: 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); }
.strength-card .marks { display: flex; align-items: center; gap: 2px; }
.strength-card .marks img { width: 56px; max-height: 56px; object-fit: contain; }
.strength-card .marks.paired { flex-direction: column; }
.strength-card .marks.paired img { width: 34px; max-height: 28px; }
.strength-card h4 { margin: 0; font-size: 13px; }
.strength-card p { margin-top: 3px; color: var(--muted); font-size: 12px; }
.tools, .foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.work details { flex: 1; min-width: 0; }
.work summary { display: flex; align-items: center; min-height: 32px; cursor: pointer; list-style: none; }
.work summary::-webkit-details-marker { display: none; }
.work summary .icon { transition: transform .15s ease; }
.work details[open] summary .icon { transform: rotate(90deg); }
.work summary h3 { display: flex; align-items: center; flex: 1; gap: 12px; margin: 0; }
.work summary h3::after { content: ''; flex: 1; border-top: 1px solid var(--line); }
.work-pill { display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px; border: 1px solid transparent; border-radius: 999px; color: var(--ink); white-space: nowrap; transition: background-color .18s ease, color .18s ease, border-color .18s ease, transform .18s ease; }
.work summary:hover .work-pill, .work summary:focus-visible .work-pill { transform: translateY(-1px); border-color: #171614; background: #171614; color: #fff; }
.work .work-content { padding-top: 8px; }
.cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 22px; margin-top: 12px; }
.card-head { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.card-icon { display: block; width: 28px; height: 28px; flex: none; }
.card h4 { margin: 0; font-size: 14px; }
.tools { align-items: flex-start; padding-block: 10px; }
.tools details { flex: 1; min-width: 0; }
.tools summary { display: flex; align-items: center; min-height: 32px; cursor: pointer; list-style: none; }
.tools summary::-webkit-details-marker { display: none; }
.tools details[open] summary .icon { transform: rotate(90deg); }
.tools summary h3 { display: flex; align-items: center; flex: 1; gap: 12px; margin: 0; }
.tools summary h3::after { content: ''; flex: 1; border-top: 1px solid var(--line); }
.tools-pill { display: inline-flex; align-items: center; gap: 8px; padding: 5px 12px; border: 1px solid transparent; border-radius: 999px; color: var(--ink); white-space: nowrap; transition: background-color .18s ease, color .18s ease, border-color .18s ease, transform .18s ease; }
.tools summary:hover .tools-pill, .tools summary:focus-visible .tools-pill { transform: translateY(-1px); border-color: #171614; background: #171614; color: #fff; }
.tools ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 20px; margin: 6px 0; padding: 0; list-style: none; }
.tools li { overflow-wrap: anywhere; }
.tools li:has(.tool-thumb) { display: grid; grid-template-columns: 88px minmax(0, 1fr); gap: 2px 12px; align-content: start; }
.tools li:has(.tool-thumb) > :not(.tool-thumb) { grid-column: 2; }
.tool-thumb { grid-row: 1 / span 2; width: 88px; height: auto; aspect-ratio: 3 / 2; object-fit: cover; border-radius: 6px; background: var(--line); }
.tools li a, .tools li strong { display: block; font-weight: 650; }
.tools .private-title { margin: 14px 0 0; color: var(--muted); font-size: 12px; font-weight: 650; }
.foot { flex-wrap: wrap; padding: 12px 24px; }
.foot p { font-size: 12px; }
.socials {
  display: flex; flex-wrap: wrap; justify-content: center; align-items: center; width: 100%; gap: 10px;
  padding: 2px 0; border: 0; background: var(--panel);
}
.socials a {
  box-sizing: border-box; display: inline-flex; flex: 0 0 40px; align-items: center; justify-content: flex-start;
  gap: 8px; width: 40px; height: 40px; overflow: hidden; padding: 0 9px; border: 0; border-radius: 20px;
  background: var(--panel); color: var(--ink); text-decoration: none; font-size: 13px; font-weight: 650;
  transition: width .22s ease, flex-basis .22s ease, background-color .18s ease, color .18s ease;
}
.socials a:hover { color: #fff; }
.socials a:hover, .socials a:focus-visible { flex-basis: var(--expanded-width, 132px); width: var(--expanded-width, 132px); }
.social-label { flex: none; max-width: 0; overflow: hidden; opacity: 0; white-space: nowrap; transition: max-width .22s ease, opacity .16s ease; }
.socials a:hover .social-label, .socials a:focus-visible .social-label { max-width: 150px; opacity: 1; }
.socials .social-cults3d:hover { background: #822ef5; }
.socials .social-instagram:hover { background: linear-gradient(45deg, #833ab4, #c13584, #e1306c); }
.socials .social-facebook:hover { background: #1877f2; }
.socials .social-behance:hover { background: #1769ff; }
.socials .icon { display: block; flex: 0 0 22px; width: 22px; height: 22px; color: currentColor; }
.socials .social-facebook .icon { fill: currentColor; stroke: none; }
.socials .brand-logo { display: block; flex: 0 0 22px; width: 22px; height: 22px; object-fit: contain; filter: brightness(0); }
.socials a:hover .brand-logo { filter: brightness(0) invert(1); }
.socials .cults-logo { object-fit: cover; object-position: left center; }
@media (max-width: 540px) {
  .socials { gap: 8px; }
  .socials a { flex-basis: 38px; width: 38px; height: 38px; padding-inline: 8px; }
  .socials a:hover, .socials a:focus-visible { flex-basis: var(--expanded-width, 132px); width: var(--expanded-width, 132px); }
  .hero, .badges, .profile, .strengths, .work, .tools, .foot { padding-inline: 16px; }
  .hero-title { min-height: 50px; padding-right: 52px; }
  .hero-lockup { gap: 8px; }
  .hero-mark { width: 50px; height: 50px; }
  .hero-wordmarks { gap: 5px 8px; }
  .hero-wordmarks img:first-child { height: 30px; }
  .hero-wordmarks img:last-child { height: 22px; }
  .cards, .strength-grid, .tools ul { grid-template-columns: 1fr; }
  .profile { grid-template-columns: 76px minmax(0, 1fr); }
  .profile .portrait { width: 76px; height: 76px; }
  .profile .signature { width: 76px; }
  .badge-list img { height: 82px; }
}
`;

const ICONS = {
  close: 'M6 6l12 12M18 6 6 18',
  chevron: 'm9 6 6 6-6 6',
  instagram: 'M8 3h8a5 5 0 0 1 5 5v8a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5V8a5 5 0 0 1 5-5Zm8 9a4 4 0 1 1-8 0 4 4 0 0 1 8 0Zm2-5h.01',
  facebook: 'M13.5 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H7.3v3h2.8v8h3.4z',
  github: 'M9 19c-4 1-4-2-6-2m15 4v-3.5a3 3 0 0 0-.8-2.3c2.7-.3 5.5-1.3 5.5-6A4.7 4.7 0 0 0 21.4 6a4.4 4.4 0 0 0-.1-3.3S20.2 2.4 18 4a14 14 0 0 0-7 0C8.8 2.4 7.7 2.7 7.7 2.7a4.4 4.4 0 0 0-.1 3.3A4.7 4.7 0 0 0 6.3 9.2c0 4.7 2.8 5.7 5.5 6A3 3 0 0 0 11 17.5V21'
};

function icon(name) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  const solidFacebook = name === 'facebook';
  for (const [key, value] of Object.entries({
    class: 'icon', viewBox: '0 0 24 24', fill: solidFacebook ? 'currentColor' : 'none', stroke: solidFacebook ? 'none' : 'currentColor',
    'stroke-width': '1.7', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true'
  })) svg.setAttribute(key, value);
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

const el = (tag, props = {}, ...children) => { const node = Object.assign(document.createElement(tag), props); node.append(...children); return node; };
const link = (href, ...children) => el('a', { href, target: '_blank', rel: 'noopener' }, ...children);
// The tool's About-card picture beside its name; decorative (the name says what it is), so alt is empty.
const thumb = (item) => (item.image ? [el('img', { className: 'tool-thumb', src: new URL(item.image, BASE).href, alt: '', loading: 'lazy', width: 88, height: 59 })] : []);

function iconLink(href, label, name) {
  const anchor = link(href, icon(name));
  anchor.className = 'icon-control';
  anchor.title = label;
  anchor.setAttribute('aria-label', label);
  return anchor;
}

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
        if (Array.isArray(repos)) { this.#repos = repos; this.#renderRepos(); }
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
    const closeLabel = { en: 'Close', 'zh-Hant': '關閉', ja: '閉じる' }[lang];
    const close = el('button', { className: 'close icon-control', type: 'button', title: closeLabel }, icon('close'));
    close.setAttribute('aria-label', closeLabel);
    close.addEventListener('click', () => this.close());
    const github = `https://github.com/${c.github.user}`;
    // Private work is listed under the open repositories: named, never linked to its (private) code.
    const privateList = privateWork(c.github, lang).map((p) => el('li', {}, ...thumb(p), p.url ? link(p.url, `${p.title} ↗`) : el('strong', { textContent: p.title }), el('span', { textContent: p.blurb })));
    const details = el('details', {}, el('summary', {}, el('h3', {}, el('span', { className: 'tools-pill' }, icon('chevron'), t(c.github.title)))), el('ul', { className: 'repo-list' }),
      ...(privateList.length ? [el('h4', { className: 'private-title', textContent: t(c.github.private.title) }), el('ul', { className: 'private-list' }, ...privateList)] : []));
    details.open = this.#dialog.querySelector('details')?.open ?? false;
    const socials = c.links.filter((l) => !l.primary && l.href !== github).map((l) => {
      const label = t(l.label);
      const name = label.toLowerCase();
      let mark;
      if (l.icon) {
        mark = el('img', { className: `brand-logo${name === 'cults3d' ? ' cults-logo' : ''}`, src: new URL(l.icon, BASE).href, alt: '' });
      } else {
        mark = Object.hasOwn(ICONS, name) ? icon(name) : el('span');
      }
      const anchor = link(l.href, mark, el('span', { className: 'social-label', textContent: label }));
      anchor.className = `social-${name}`;
      anchor.setAttribute('aria-label', label);
      anchor.title = label;
      anchor.style.setProperty('--expanded-width', `${Math.min(200, Math.max(94, 64 + label.length * 7))}px`);
      return anchor;
    });

    const socialNav = el('nav', { className: 'socials' }, ...socials);
    socialNav.setAttribute('aria-label', { en: 'Mixo Creative profiles', 'zh-Hant': '明上堂平台連結', ja: 'Mixo Creative のプロフィール' }[lang]);

    this.#dialog.setAttribute('aria-labelledby', 'title');
    this.#dialog.replaceChildren(
      el('header', { className: 'hero' },
        el('div', { className: 'hero-title' },
          el('div', { className: 'hero-lockup' },
            el('img', { className: 'hero-mark', src: new URL(c.logo, BASE).href, alt: '' }),
            el('h2', { className: 'hero-brand', id: 'title', ariaLabel: t(c.name) },
              el('span', { className: 'hero-wordmarks', 'aria-hidden': 'true' },
                el('img', { src: new URL(c.wordmarks.zh, BASE).href, alt: '' }),
                el('img', { src: new URL(c.wordmarks.en, BASE).href, alt: '' })))),
          close),
      ),
      ...(socials.length ? [socialNav] : []),
      el('section', { className: 'badges' },
        el('div', { className: 'badge-list' }, ...c.badges.map((b) => el('img', {
          src: new URL(b.src, BASE).href, alt: t(b.label), title: t(b.label)
        })))),
      el('section', { className: 'strengths' },
        el('details', {},
          el('summary', {}, el('h3', {}, el('span', { className: 'career-pill' }, icon('chevron'), t(c.strengths.title)))),
          el('section', { className: 'profile' },
            el('div', { className: 'profile-visual' },
              el('img', { className: 'portrait', src: new URL(c.profile.photo, BASE).href, alt: c.profile.name }),
              el('img', { className: 'signature', src: new URL(c.profile.signature, BASE).href, alt: '' })),
            el('div', {}, el('p', { className: 'eyebrow', textContent: t(c.profile.heading) }), el('h3', { textContent: c.profile.name }),
              el('p', { className: 'role', textContent: t(c.profile.role) }),
              el('ul', { className: 'points' }, ...c.profile.points.map((point) => el('li', { textContent: t(point) }))))),
          el('div', { className: 'strength-grid' }, ...c.strengths.items.map((item) =>
            el('div', { className: 'strength-card' },
              el('div', { className: `marks${item.images.length > 1 ? ' paired' : ''}` }, ...item.images.map((src) => el('img', { src: new URL(src, BASE).href, alt: '' }))),
              el('div', {}, el('h4', { textContent: t(item.title) }), el('p', { textContent: t(item.body) }))))))),
      el('section', { className: 'work' },
        el('details', {},
          el('summary', {}, el('h3', {}, el('span', { className: 'work-pill' }, icon('chevron'), t(c.work.title)))),
          el('div', { className: 'work-content' },
              el('div', { className: 'cards' }, ...c.work.cards.map((card) => el('div', { className: 'card' },
                el('div', { className: 'card-head' },
                  el('img', { className: 'card-icon', src: new URL(card.icon, BASE).href, alt: '' }),
                  el('h4', { textContent: t(card.title) })),
                el('p', { textContent: t(card.body) }))))))),
      el('section', { className: 'tools' }, details, iconLink(github, t(c.github.all), 'github')),
      el('footer', { className: 'foot' }, el('p', { textContent: c.foot }))
    );
    this.#renderRepos();
  }

  #renderRepos() {
    const lang = contentLang(document.documentElement.lang);
    this.#dialog.querySelector('.repo-list').replaceChildren(...arsenal(this.#content.github, lang, this.#repos)
      .map((r) => el('li', {}, ...thumb(r), link(r.url, r.title), el('span', { textContent: r.blurb }))));
  }
}

if (!customElements.get('mixo-about')) customElements.define('mixo-about', MixoAbout);
