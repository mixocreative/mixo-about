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
import { arsenal, contentLang } from './arsenal.js';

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
.close { border-color: transparent; }
.icon { width: 19px; height: 19px; }
.hero, .badges, .profile, .strengths, .work, .tools { padding: 20px 28px; border-bottom: 1px solid var(--line); }
.hero { background: var(--panel); padding-block: 26px; }
.hero-title { display: grid; grid-template-columns: 52px minmax(0, 1fr) 44px; align-items: center; gap: 12px; }
.hero-title > img { display: block; width: 52px; height: 52px; object-fit: contain; }
.hero-brand { display: flex; align-items: center; min-width: 0; }
.hero-wordmarks { display: flex; align-items: center; flex-wrap: nowrap; gap: 8px 12px; min-width: 0; }
.hero-wordmarks img { display: block; flex: none; width: auto; object-fit: contain; }
.hero-wordmarks img:first-child { height: 40px; }
.hero-wordmarks img:last-child { height: 30px; }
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
.strengths .strength-grid { margin-top: 12px; }
.strength-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.strength-card { display: grid; grid-template-columns: 56px minmax(0, 1fr); gap: 10px; align-items: center; padding: 10px; border: 1px solid var(--line); border-radius: 10px; background: var(--surface); }
.strength-card .marks { display: flex; align-items: center; gap: 2px; }
.strength-card .marks img { width: 56px; max-height: 56px; object-fit: contain; }
.strength-card .marks.paired { flex-direction: column; }
.strength-card .marks.paired img { width: 34px; max-height: 28px; }
.strength-card h4 { margin: 0; font-size: 13px; }
.strength-card p { margin-top: 3px; color: var(--muted); font-size: 12px; }
.work-head, .tools, .foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.work-head { flex-wrap: wrap; }
.primary {
  display: inline-flex; align-items: center; min-height: 42px; padding: 0 14px; border-radius: 9px;
  background: var(--accent); color: white; text-decoration: none; font-weight: 650;
}
.primary:hover { background: var(--accent-hover); }
.cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 22px; margin-top: 12px; }
.card-head { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
.card-icon { display: block; width: 28px; height: 28px; flex: none; }
.card h4 { margin: 0; font-size: 14px; }
.tools { align-items: flex-start; padding-block: 10px; }
.tools details { flex: 1; min-width: 0; }
.tools summary { display: flex; gap: 8px; align-items: center; min-height: 44px; font-weight: 700; cursor: pointer; }
.tools summary::-webkit-details-marker { display: none; }
.tools details[open] summary .icon { transform: rotate(90deg); }
.tools ul { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px 20px; margin: 6px 0; padding: 0; list-style: none; }
.tools li { overflow-wrap: anywhere; }
.tools li a { display: block; font-weight: 650; }
.foot { flex-wrap: wrap; padding: 12px 24px; }
.foot p { font-size: 12px; }
.socials {
  display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); width: 100%; gap: 0;
  padding: 0; border-bottom: 1px solid var(--line); background: var(--social-panel);
}
.socials a {
  display: flex; align-items: center; justify-content: center; gap: 7px; min-width: 0; min-height: 48px;
  padding: 4px 8px; border: 0; border-inline-end: 1px solid rgb(255 255 255 / .22); border-radius: 0; background: #171614;
  color: #fff; text-decoration: none; font-size: 13px; font-weight: 650;
}
.socials a:first-child { border-start-start-radius: 0; border-end-start-radius: 0; }
.socials a:last-child { border-inline-end: 0; border-start-end-radius: 0; border-end-end-radius: 0; }
.socials a:hover { filter: brightness(.9); color: #fff; }
.socials .social-cults3d:hover { background: #822ef5; }
.socials .social-instagram:hover { background: linear-gradient(45deg, #833ab4, #c13584, #e1306c); }
.socials .social-facebook:hover { background: #1877f2; }
.socials .social-behance:hover { background: #1769ff; }
.socials .icon { flex: none; width: 22px; height: 22px; color: #fff; }
.socials .social-facebook .icon { fill: currentColor; stroke: none; }
.socials .brand-logo { flex: none; width: 22px; height: 22px; object-fit: contain; }
.socials .cults-logo { width: 80px; height: 26px; }
@media (max-width: 540px) {
  .socials { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .socials a { min-height: 46px; }
  .hero, .badges, .profile, .strengths, .work, .tools, .foot { padding-inline: 16px; }
  .hero-title { grid-template-columns: 42px minmax(0, 1fr) 44px; gap: 8px; }
  .hero-title > img { width: 42px; height: 42px; }
  .hero-wordmarks { gap: 5px 8px; }
  .hero-wordmarks img:first-child { height: 32px; }
  .hero-wordmarks img:last-child { height: 24px; }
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
    const details = el('details', {}, el('summary', {}, icon('chevron'), t(c.github.title)), el('ul', { className: 'repo-list' }));
    details.open = this.#dialog.querySelector('details')?.open ?? false;
    const primary = c.links.find((l) => l.primary);
    const socials = c.links.filter((l) => !l.primary && l.href !== github).map((l) => {
      const label = t(l.label);
      const name = label.toLowerCase();
      let anchor;
      if (l.icon) {
        const logo = el('img', { className: `brand-logo${name === 'cults3d' ? ' cults-logo' : ''}`, src: new URL(l.icon, BASE).href, alt: '' });
        anchor = name === 'cults3d' ? link(l.href, logo) : link(l.href, logo, label);
      } else {
        anchor = Object.hasOwn(ICONS, name) ? link(l.href, icon(name), label) : link(l.href, label);
      }
      anchor.className = `social-${name}`;
      anchor.setAttribute('aria-label', label);
      return anchor;
    });

    const socialNav = el('nav', { className: 'socials' }, ...socials);
    socialNav.setAttribute('aria-label', { en: 'Mixo Creative profiles', 'zh-Hant': '明上堂平台連結', ja: 'Mixo Creative のプロフィール' }[lang]);

    this.#dialog.setAttribute('aria-labelledby', 'title');
    this.#dialog.replaceChildren(
      el('header', { className: 'hero' },
        el('div', { className: 'hero-title' }, el('img', { src: new URL(c.logo, BASE).href, alt: '' }),
          el('h2', { className: 'hero-brand', id: 'title', ariaLabel: t(c.name) },
            el('span', { className: 'hero-wordmarks', 'aria-hidden': 'true' },
              el('img', { src: new URL(c.wordmarks.zh, BASE).href, alt: '' }),
              el('img', { src: new URL(c.wordmarks.en, BASE).href, alt: '' }))), close),
        el('p', { textContent: t(c.hero) })),
      ...(socials.length ? [socialNav] : []),
      el('section', { className: 'badges' },
        el('div', { className: 'badge-list' }, ...c.badges.map((b) => el('img', {
          src: new URL(b.src, BASE).href, alt: t(b.label), title: t(b.label)
        })))),
      el('section', { className: 'strengths' },
        el('details', {},
          el('summary', {}, icon('chevron'), el('h3', { textContent: t(c.strengths.title) })),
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
        el('div', { className: 'work-head' }, el('h3', { textContent: t(c.work.title) }),
          ...(primary ? [Object.assign(link(primary.href, t(primary.label)), { className: 'primary' })] : [])),
        el('div', { className: 'cards' }, ...c.work.cards.map((card) => el('div', { className: 'card' },
          el('div', { className: 'card-head' },
            el('img', { className: 'card-icon', src: new URL(card.icon, BASE).href, alt: '' }),
            el('h4', { textContent: t(card.title) })),
          el('p', { textContent: t(card.body) }))))),
      el('section', { className: 'tools' }, details, iconLink(github, t(c.github.all), 'github')),
      el('footer', { className: 'foot' }, el('p', { textContent: c.foot }))
    );
    this.#renderRepos();
  }

  #renderRepos() {
    const lang = contentLang(document.documentElement.lang);
    this.#dialog.querySelector('.repo-list').replaceChildren(...arsenal(this.#content.github, lang, this.#repos)
      .map((r) => el('li', {}, link(r.url, r.title), el('span', { textContent: r.blurb }))));
  }
}

if (!customElements.get('mixo-about')) customElements.define('mixo-about', MixoAbout);
