// ---------- Selected projects: the shelf ----------
// First click takes a book out, second click opens its page. Arrow keys browse the shelf.
// Without JavaScript the spines are plain links and every note is visible.
document.documentElement.classList.add('js');
const links = [...document.querySelectorAll('.vol a')];
const still = matchMedia('(prefers-reduced-motion:reduce)');

// Each book is drawn flat, in parallel projection: spine, cover and head are three parallelograms.
// The resting states live in the stylesheet. Here we work out the frames in between once, at the click,
// and hand them to the browser: they then play on the graphics card, even if the page is busy.
const TURN = 68 * Math.PI / 180, RISE = .06, TIME = 650, FRAMES = 30;
const tilt = v => `skewY(${Math.atan(v * RISE)}rad)`;
const ease = k => 1 - (1 - k) ** 3;
const books = links.map(link => {
  const vol = link.parentElement, $ = s => vol.querySelector(s);
  return { vol, box: $('.box'), spine: $('.spine'), head: $('.head'), front: $('.front'), shade: $('.shade'), from: 0, to: 0 };
});
let playing = [];

// Width of every book and position of its left edge, for a given opening (0 to 1) of each
function arrange(openings, size) {
  const w = openings.map((o, i) => size[i].th * Math.cos(TURN * o) + size[i].bw * Math.sin(TURN * o));
  const m = openings.map(o => o * size.margin);
  let x = -(w.reduce((a, v) => a + v) + 2 * m.reduce((a, v) => a + v)) / 2;
  const left = w.map((v, i) => { const l = x + m[i]; x = l + v + m[i]; return l; });
  return { w, left };
}

function open(link, animate = true) {
  const k = playing.length ? ease(Math.min((playing[0].currentTime ?? 0) / TIME, 1)) : 1;
  books.forEach((b, i) => {
    const on = links[i] === link;
    b.from += (b.to - b.from) * k;   // a book caught half way starts again from where it is
    b.to = +on;
    b.vol.classList.toggle('on', on);
    document.getElementById('note-' + links[i].dataset.id).classList.toggle('on', on);
  });
  for (const a of playing) a.cancel();
  playing = [];
  if (!animate || still.matches) return;

  const px = (el, p) => parseFloat(getComputedStyle(el)[p]);
  const size = books.map(b => ({ th: px(b.spine, 'width'), bw: px(b.front, 'width') }));
  size.margin = px(link.parentElement, 'marginLeft');
  const end = arrange(books.map(b => b.to), size);
  const film = books.map(() => ({ vol: [], shade: [], box: [], spine: [], head: [], front: [] }));
  for (let f = 0; f <= FRAMES; f++) {
    const now = books.map(b => b.from + (b.to - b.from) * ease(f / FRAMES)), { w, left } = arrange(now, size);
    now.forEach((o, i) => {
      const c = Math.cos(TURN * o), s = Math.sin(TURN * o), r = film[i];
      r.vol.push(`translateX(${left[i] - end.left[i]}px)`);
      r.shade.push(`scaleX(${w[i] / end.w[i]})`);
      r.box.push(`translateX(${size[i].th * (c - 1)}px)`);
      // Written as scale + skew or rotate, never as matrix(): browsers blend these one by one, whereas
      // blending the matrix of a folded cover goes wrong and draws a stray line across the shelf in Firefox.
      r.spine.push(`scaleX(${c}) ${tilt(s)}`);
      r.head.push(`scaleY(${RISE}) rotate(${TURN * o}rad)`);
      r.front.push(`scaleX(${Math.max(s, .001)}) ${tilt(-c)}`);
    });
  }
  // a book that stays shut only slides
  books.forEach((b, i) => {
    for (const part of b.from === b.to ? ['vol'] : Object.keys(film[i]))
      playing.push(b[part].animate({ transform: film[i][part] }, TIME));
  });
  const mine = playing;
  mine[0].onfinish = () => { if (playing === mine) { playing = []; for (const b of books) b.from = b.to; } };
}

links.forEach((link, i) => {
  link.addEventListener('click', e => {
    if (link.parentElement.classList.contains('on') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    open(link);
  });
  link.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = links[(i + step + links.length) % links.length];
    next.focus();
    open(next);
  });
});
addEventListener('resize', () => { for (const a of playing) a.finish(); });

open(links[1], false);

// Pictures on the covers are decoded ahead of time, not at the moment a book opens
for (const img of document.querySelectorAll('.cover img')) img.decode().catch(() => {});

// ---------- All projects: two loose leaves in every book ----------
// They are painted only while their book is in use: "live" goes on before it opens, off once it is shut.
for (const book of document.querySelectorAll('.books a')) {
  for (const n of [1, 2]) {
    const leaf = document.createElement('span');
    leaf.className = 'leaf leaf' + n;
    book.querySelector('.book').append(leaf);
  }
  let timer;
  const wake = () => { clearTimeout(timer); book.classList.add('live'); };
  const sleep = () => { clearTimeout(timer); timer = setTimeout(() => book.matches(':hover,:focus-visible') || book.classList.remove('live'), 1000); };
  for (const e of ['pointerenter', 'focus']) book.addEventListener(e, wake);
  for (const e of ['pointerleave', 'blur']) book.addEventListener(e, sleep);
}
