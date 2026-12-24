// Garvit Badjatya portfolio. Plain JavaScript, no build step.
// Each page is a real HTML file. A click in the header fetches the next page and animates to it.
const CURVE = 'cubic-bezier(0.65, 0, 0.35, 1)';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;
const pg = document.querySelector('.pg');
const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...(el.matches && el.matches(q) ? [el] : []), ...el.querySelectorAll(q)];

/* ---------- Email, city, links and portrait from details.js ---------- */
function fillDetails(el) {
  const d = window.DETAILS || {};
  for (const a of $$('[data-mail]', el)) {
    a.hidden = !d.email;
    if (d.email) { a.textContent = d.email; a.href = 'mailto:' + d.email; }
  }
  for (const dd of $$('[data-detail]', el)) {
    const v = d[dd.dataset.detail];
    dd.hidden = dd.previousElementSibling.hidden = !v;
    if (!v) continue;
    if (/^https?:/.test(v)) {
      const a = document.createElement('a');
      a.href = v; a.target = '_blank'; a.rel = 'noopener'; a.className = 'lk';
      a.textContent = v.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
      dd.replaceChildren(a);
    } else dd.textContent = v;
  }
  const ab = $('.ab', el);
  if (ab && d.portrait) {
    const img = new Image();
    img.src = '/' + d.portrait.replace(/^\//, ''); img.alt = 'Garvit Badjatya'; img.className = 'face';
    ab.prepend(img); ab.classList.remove('noface');
  }
}

/* ---------- Carousels: drift left and loop, wait while someone points at, touches or tabs into them ---------- */
function carousel(el) {
  if (calm()) return;
  let held = false, pos = 0, last = 0, wait;
  const hold = () => { clearTimeout(wait); held = true; };
  const free = () => { clearTimeout(wait); wait = setTimeout(() => { held = false; pos = el.scrollLeft; }, 900); };
  for (const e of ['pointerenter', 'pointerdown', 'touchstart', 'focusin']) el.addEventListener(e, hold, { passive: true });
  for (const e of ['pointerleave', 'touchend', 'touchcancel', 'focusout']) el.addEventListener(e, free, { passive: true });
  const tick = (t) => {
    if (last && !el.isConnected) return;
    const dt = Math.min(50, t - (last || t)), dup = $('.dup', el);
    last = t;
    const span = dup.offsetLeft - el.children[0].offsetLeft;
    if (span > 0 && el.scrollWidth > el.clientWidth + 2) {
      if (held) { if (el.scrollLeft >= span) el.scrollLeft -= span; }
      else { pos = (pos + dt * 0.04) % span; el.scrollLeft = pos; }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

/* ---------- Pitch decks: arrows, slide count and thumbnails ---------- */
function deck(sec) {
  const strip = $('.strip', sec), slides = strip.children, n = slides.length;
  const now = $('.now', sec), th = $('.th', sec), [prev, next] = $$('.ar', sec);
  let cur = 1;
  const go = (i) => strip.scrollTo({
    left: slides[Math.max(0, Math.min(n - 1, i))].offsetLeft - slides[0].offsetLeft,
    behavior: calm() ? 'auto' : 'smooth'
  });
  const step = () => slides[1].offsetLeft - slides[0].offsetLeft;
  const thumbs = Array.from({ length: n }, (_, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', 'Go to slide ' + (i + 1));
    b.innerHTML = `<img src="${th.dataset.strip}" alt="" loading="lazy" style="width:${n * 100}%;left:${-i * 100}%">`;
    b.onclick = () => go(i);
    return b;
  });
  th.replaceChildren(...thumbs);
  const mark = () => {
    now.textContent = `${cur} of ${n}`;
    thumbs.forEach((b, i) => b.classList.toggle('on', i === cur - 1));
  };
  strip.addEventListener('scroll', () => {
    if (!strip.clientWidth) return;
    const end = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
    const c = end ? n : Math.min(n, Math.round(strip.scrollLeft / step()) + 1);
    if (c !== cur) { cur = c; mark(); }
  }, { passive: true });
  prev.onclick = () => go(cur === n ? Math.ceil(strip.scrollLeft / step()) - 1 : cur - 2);
  next.onclick = () => go(cur);
  mark();
}

/* ---------- Video wall: any number of 16:9 and 9:16 videos, in order, never cropped ---------- */
// In a row every video gets width in proportion to its shape, so heights match and both edges stay flush.
function breakRows(r, ideal) {
  const n = r.length, cost = [0], from = [0];
  for (let end = 1; end <= n; end++) {
    cost[end] = Infinity;
    for (let start = end - 1, sum = 0; start >= 0; start--) {
      sum += r[start];
      const c = cost[start] + Math.log(sum / ideal) ** 2 + (sum < 1 ? 5 : 0);
      if (c < cost[end]) { cost[end] = c; from[end] = start; }
    }
  }
  const rows = [];
  for (let end = n; end > 0; end = from[end]) rows.unshift([from[end], end]);
  return rows;
}
function films(box) {
  let phone;
  const lay = () => {
    const vids = $$('.vid', box), r = vids.map((v) => (v.classList.contains('tall') ? 9 / 16 : 16 / 9));
    vids.forEach((v, i) => { v.style.flexGrow = r[i]; });
    box.replaceChildren(...breakRows(r, phone ? 1.5 : 2.9).map(([a, b]) => {
      const row = document.createElement('div');
      row.className = 'row';
      row.style.maxWidth = Math.round(r.slice(a, b).reduce((s, x) => s + x, 0) * 820) + 'px';
      row.append(...vids.slice(a, b));
      return row;
    }));
  };
  phone = box.clientWidth < 760;
  lay();
  new ResizeObserver(() => { const p = box.clientWidth < 760; if (p !== phone) { phone = p; lay(); } }).observe(box);
  box.addEventListener('gone', lay);
}
// A video whose file is not in assets/videos yet is left out instead of showing a dead player.
function checkFile(v) {
  fetch(v.getAttribute('src'), { method: 'HEAD' }).then((r) => {
    if (r.ok) return;
    const box = v.closest('.films'), tile = v.closest('.vid, figure');
    tile.remove();
    if (box) box.dispatchEvent(new Event('gone'));
  }).catch(() => {});
}
// Wistia and Gumlet videos play in place. With a modifier key the link opens as usual.
function playHere(a) {
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    $$('video').forEach((v) => v.pause());
    const f = document.createElement('iframe'), u = new URL(a.href);
    u.searchParams.set(u.host.includes('wistia') ? 'autoPlay' : 'autoplay', 'true');
    f.src = u; f.title = a.getAttribute('aria-label').replace(/^Play /, '');
    f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true;
    f.className = 'player'; f.style.aspectRatio = $('img', a).style.aspectRatio;
    a.replaceWith(f);
    f.focus();
  });
}

function start(el) {
  fillDetails(el);
  $$('.auto', el).forEach(carousel);
  $$('.deck', el).forEach(deck);
  $$('.films', el).forEach(films);
  $$('.pl', el).forEach(playHere);
  $$('video', el).forEach((v) => {
    checkFile(v);
    v.addEventListener('play', () => $$('video').forEach((o) => { if (o !== v) o.pause(); }));
  });
}

/* ---------- Moving between pages ---------- */
const cache = new Map();
const load = (path) => {
  if (!cache.has(path)) {
    cache.set(path, fetch(path).then((r) => { if (!r.ok) throw Error(r.status); return r.text(); }));
    cache.get(path).catch(() => cache.delete(path));
  }
  return cache.get(path).then((t) => new DOMParser().parseFromString(t, 'text/html'));
};
// Where a title's text starts: left edge and the baseline of its first line
const textBox = (a) => {
  const dot = document.createElement('span');
  dot.style.cssText = 'display:inline-block;width:0;height:0';
  a.prepend(dot);
  const { left, bottom } = dot.getBoundingClientRect();
  dot.remove();
  return { left, top: bottom };
};
const titles = () => $$('.nav a').map((a) => ({ a, big: !!a.closest('h1'), box: textBox(a), size: parseFloat(getComputedStyle(a).fontSize) }));

let run = 0, moving = [], shown = location.pathname;
const settle = () => { moving.forEach((f) => f()); moving = []; };
const anim = (el, frames, opts) => {
  const a = el.animate(frames, { fill: 'both', ...opts });
  moving.push(() => a.cancel());
  return a;
};

async function go(path, { push = true, y = 0, keys = false } = {}) {
  const mine = ++run;
  let doc;
  try { doc = await load(path); } catch { location.href = path; return; }
  if (mine !== run) return;
  settle();
  if (push) {
    history.replaceState({ y: scrollY }, '');
    history.pushState({ y: 0 }, '', path);
  }
  shown = path;
  document.title = doc.title;
  const samePage = doc.documentElement.dataset.page === root.dataset.page;
  const main = $('main'), foot = $('footer'), next = $('main', doc), nextFoot = $('footer', doc);

  if (samePage) { // Another Copywriting category: only the work changes
    const old = $('.idx');
    const now = $('.idx', doc);
    if (old && now) {
      now.replaceWith(old);
      $$('a', old).forEach((a) => (a.getAttribute('href') === path ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    }
    main.replaceWith(next); foot.replaceWith(nextFoot);
    start(pg);
    scrollTo(0, push ? Math.min(scrollY, 0) : y);
    for (const el of [...next.children].filter((c) => c !== old).concat(nextFoot)) anim(el, { opacity: [0, 1] }, { duration: calm() ? 150 : 250 });
    if (keys) $('.idx a[aria-current]')?.focus({ preventScroll: true });
    return;
  }

  const from = titles(), was = scrollY;
  const header = $('header'), nextHeader = $('header', doc);
  // Hold the old content where it is on screen while it fades out
  const ghost = document.createElement('div');
  ghost.className = 'ghost'; ghost.inert = true; ghost.setAttribute('aria-hidden', 'true');
  const top = main.getBoundingClientRect().top;
  const inner = document.createElement('div');
  inner.style.cssText = `position:absolute;left:0;right:0;top:${top}px`;
  const strips = $$('.strip, .auto, .wall, .ugc', main).map((s) => [s, s.scrollLeft]);
  main.after(next); foot.after(nextFoot);
  inner.append(main, foot); ghost.append(inner);
  header.replaceWith(nextHeader);
  pg.append(ghost);
  strips.forEach(([s, x]) => { s.scrollLeft = x; });
  $$('video, iframe', ghost).forEach((v) => (v.pause ? v.pause() : v.remove()));
  root.dataset.page = doc.documentElement.dataset.page; // the background and text colour fade in CSS
  start(nextHeader); start(next); start(nextFoot);
  scrollTo(0, y);

  const end = () => ghost.remove();
  moving.push(end);
  if (calm()) {
    end();
    anim(pg, { opacity: [0, 1] }, { duration: 150 });
  } else {
    anim(ghost, { opacity: [1, 0] }, { duration: 150 }).finished.then(end, () => {});
    for (const el of [next, nextFoot]) anim(el, { opacity: [0, 1] }, { duration: 300, delay: 300 });
    titles().forEach((to, i) => {
      const f = from[i], o = { duration: 600, easing: CURVE };
      if (!f) return;
      const dx = f.box.left - to.box.left, dy = f.box.top - to.box.top;
      if (f.big === to.big) {
        anim(to.a, { transform: [`translate(${dx}px,${dy}px)`, 'none'] }, o);
        return;
      }
      // Small and big titles use different fonts, so both versions travel together and crossfade
      const put = (el, box, other, s, list) => {
        const own = el.getBoundingClientRect();
        el.style.transformOrigin = `${box.left - own.left}px ${box.top - own.top}px`;
        const t = `translate(${other.left - box.left}px,${other.top - box.top}px) scale(${s})`;
        anim(el, { transform: list(t) }, o);
      };
      const copy = f.a.cloneNode(true);
      copy.removeAttribute('href');
      copy.className = 'copy ' + (f.big ? 'big' : 'small');
      copy.style.cssText = `left:${f.box.left}px;top:${f.box.top}px;font-size:${f.size}px`;
      pg.append(copy);
      moving.push(() => copy.remove());
      const c = textBox(copy);
      copy.style.left = f.box.left * 2 - c.left + 'px'; copy.style.top = f.box.top * 2 - c.top + 'px';
      put(to.a, to.box, f.box, f.size / to.size, (t) => [t, 'none']);
      put(copy, textBox(copy), to.box, to.size / f.size, (t) => ['none', t]);
      anim(to.a, { opacity: [0, 1] }, { duration: 240, delay: 80, easing: 'linear' });
      anim(copy, { opacity: [1, 0] }, { duration: 240, delay: 80, easing: 'linear' }).finished.then(() => copy.remove(), () => {});
    });
  }
  if (keys) $('.nav [aria-current]').focus({ preventScroll: true });
}

const inside = (a) => a && a.origin === location.origin && !a.target && !a.hasAttribute('download') && !/\.\w+$/.test(a.pathname);
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !inside(a)) return;
  e.preventDefault();
  if (a.pathname === shown) { scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' }); return; }
  go(a.pathname, { keys: e.detail === 0 });
});
document.addEventListener('pointerover', (e) => { const a = e.target.closest('a[href]'); if (inside(a)) load(a.pathname).catch(() => {}); });
history.scrollRestoration = 'manual';
let save;
addEventListener('scroll', () => { clearTimeout(save); save = setTimeout(() => history.replaceState({ y: scrollY }, ''), 120); }, { passive: true });
addEventListener('popstate', (e) => { if (location.pathname !== shown) { clearTimeout(save); go(location.pathname, { push: false, y: e.state?.y || 0 }); } });

/* ---------- Loading screen: once per visit ---------- */
async function loading() {
  const done = () => { root.classList.remove('loading'); };
  if (!root.classList.contains('loading')) return;
  const cover = document.createElement('div');
  cover.className = 'load'; cover.setAttribute('aria-hidden', 'true');
  cover.innerHTML = '<span>Garvit Badjatya</span><i></i>';
  const [name, line] = cover.children;
  const slow = (ms) => new Promise((r) => setTimeout(r, ms));
  const fonts = Promise.all(['600 17px "Hanken Grotesk"', '800 100px Anybody'].map((f) => document.fonts.load(f))).catch(() => {});
  await Promise.race([fonts, slow(1500)]);
  const w = innerWidth;
  const seen = $$('main img').filter((i) => { const r = i.getBoundingClientRect(); return r.top < innerHeight && r.left < w && r.width; });
  let ready = false;
  Promise.race([Promise.all([fonts, ...seen.map((i) => i.decode().catch(() => {}))]), slow(5000)]).then(() => { ready = true; });
  let n, rule, idx;
  const measure = () => {
    n = $('.top a').getBoundingClientRect(); idx = $('.idx');
    const l = (idx || $('.nav')).getBoundingClientRect(), pad = n.left;
    rule = idx ? l.bottom - 3 : l.bottom;
    Object.assign(name.style, { left: pad + 'px', height: n.height + 'px', transform: `translateY(${low()}px)` });
    Object.assign(line.style, { left: pad + 'px', width: root.clientWidth - pad * 2 + 'px', top: rule + 'px' });
  };
  const low = () => rule - 12 - 26 - (n.height - 26) / 2;
  document.body.append(cover);
  measure();
  addEventListener('resize', measure);
  // The line draws to 90%, then finishes as soon as the first images are in. It never runs backwards.
  const draw = line.animate({ transform: ['scaleX(0)', 'scaleX(1)'] }, { duration: 850, easing: CURVE, fill: 'both' });
  await slow(600);
  if (!ready) { draw.pause(); while (!ready) await slow(40); draw.play(); }
  await draw.finished;
  await slow(60);
  await name.animate({ transform: [`translateY(${low()}px)`, `translateY(${n.top}px)`] }, { duration: 420, easing: CURVE, fill: 'both' }).finished;
  removeEventListener('resize', measure);
  root.classList.add('reveal');
  done();
  if (idx) cover.remove();
  else { name.remove(); line.animate({ opacity: [1, 0] }, { duration: 300, fill: 'both' }).finished.then(() => cover.remove()); }
  setTimeout(() => root.classList.remove('reveal'), 400);
}

start(pg);
loading();
