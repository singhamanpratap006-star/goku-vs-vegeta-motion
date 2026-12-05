/* SAIYAN LEGENDS — GSAP animation, canvas fx, three-page navigation. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const energy = { level: 0 };           // lightning strength 0..1 (GSAP can tween any plain object)
let cur = 0, busy = true, fin = false;

/* ---------- artwork: show real image if present, else a labelled placeholder ---------- */
function setArt(el, src, fb) {
  el.classList.remove('has-img');
  let img = el.querySelector('img');
  if (!img) { el.insertAdjacentHTML('beforeend', `<div class="ph">${el.dataset.name}<small></small></div><img alt="${el.dataset.name}">`); img = el.querySelector('img'); }
  el.querySelector('small').textContent = src; img.dataset.t = '';
  img.onload = () => el.classList.add('has-img');
  img.onerror = () => { if (fb && !img.dataset.t) { img.dataset.t = 1; img.src = fb; } };
  img.src = src;
}
$$('.art[data-src]').forEach(a => setArt(a, a.dataset.src));

/* ---------- title split into letters ---------- */
const h1 = $('h1'); h1.setAttribute('aria-label', h1.dataset.text);
h1.innerHTML = [...h1.dataset.text].map(c => `<span class="ch" aria-hidden="true">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
const reveal = (el, text) => {            // animated text: one span per word, staggered
  el.innerHTML = text.split(' ').map(w => `<span style="display:inline-block">${w}&nbsp;</span>`).join('');
  gsap.from(el.children, { opacity: 0, y: 10, filter: 'blur(6px)', duration: .5, stagger: .035, ease: 'power2.out' });
};
const base = () => cur === 0 && !fin ? .4 : 0;
const burst = (peak = 1) => gsap.timeline().to(energy, { level: peak, duration: .15 }).to(energy, { level: base(), duration: 1.2 });
const flash = (d = .9) => gsap.timeline().fromTo('.flash', { opacity: 0 }, { opacity: 1, duration: .08 }).to('.flash', { opacity: 0, duration: d, ease: 'power2.out' });

/* ---------- PAGE 1 intro (restartable) ---------- */
const intro = gsap.timeline({ paused: true, defaults: { ease: 'power3.out' } });
intro
  .fromTo('#cam', { scale: 1.3 }, { scale: 1, duration: 7, ease: 'power2.out' }, 0)
  .fromTo('.char.goku, .char.vegeta', { opacity: 0, filter: 'brightness(0)' }, { opacity: 1, filter: 'brightness(1)', duration: 2.8, stagger: .35, ease: 'power2.inOut' }, .3)
  .fromTo('.auras', { opacity: 0 }, { opacity: 1, duration: 2.5 }, 1)
  .fromTo('.core', { scale: 0 }, { scale: 1, duration: 1.6, ease: 'back.out(2)' }, 1.6)
  .fromTo(energy, { level: 0 }, { level: .4, duration: 2 }, 1.6)
  .fromTo('.ch', { opacity: 0, y: 40, scale: 1.6, filter: 'blur(14px)' }, { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 1, stagger: .06, ease: 'expo.out' }, 2.2)
  .fromTo('.sub', { opacity: 0, letterSpacing: '1.2em' }, { opacity: 1, letterSpacing: '.5em', duration: 1.8 }, 3.2)
  .fromTo('#enter', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1 }, 4);

/* ---------- loader ---------- */
const pl = { v: 0 };
gsap.to(pl, { v: 9001, duration: reduce ? .3 : 2.4, ease: 'power2.inOut', onUpdate: () => $('#pl').textContent = Math.round(pl.v),
  onComplete: () => {
    gsap.to('#loader', { opacity: 0, duration: .8, onComplete: () => $('#loader').remove() });
    gsap.to('.dots, #snd', { opacity: 1, duration: 1, delay: 1 });
    reduce && intro.timeScale(6); intro.play(); busy = false;
  } });

/* ---------- parallax + cursor + card tilt ---------- */
const layers = $$('.layer').map(el => ({ d: +el.dataset.depth, x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3.out' }), y: gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3.out' }) }));
const cu = $('#cur'); gsap.set(cu, { xPercent: -50, yPercent: -50 });
const cx = gsap.quickTo(cu, 'x', { duration: .25 }), cy = gsap.quickTo(cu, 'y', { duration: .25 });
addEventListener('pointermove', e => {
  if (reduce) return;
  const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
  layers.forEach(l => { l.x(-nx * l.d); l.y(-ny * l.d * .6); }); cx(e.clientX); cy(e.clientY);
});
$$('.card').forEach(c => {
  c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); gsap.to(c, { rotationY: ((e.clientX - r.left) / r.width - .5) * 14, rotationX: -((e.clientY - r.top) / r.height - .5) * 14, transformPerspective: 700, duration: .4 }); });
  c.addEventListener('pointerleave', () => gsap.to(c, { rotationX: 0, rotationY: 0, duration: .6 }));
});

/* ---------- canvas fx: fire embers + particles + lightning ---------- */
const cv = $('#fx'), ctx = cv.getContext('2d'); let W, H, t = 0, bolts = [];
const dpr = Math.min(devicePixelRatio || 1, 2);
const resize = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
resize(); addEventListener('resize', resize);
const COLS = ['#38bdf8', '#8b5cf6', '#fbbf24'], FIRE = ['#ff5a00', '#ff9d2e', '#fbbf24'];
const mk = (fire, init) => ({ fire, x: Math.random() * W, y: init ? Math.random() * H : H + 10, r: fire ? Math.random() * 2.6 + .8 : Math.random() * 2 + .5,
  v: fire ? Math.random() * 1.3 + .5 : Math.random() * .4 + .1, c: (fire ? FIRE : COLS)[(Math.random() * 3) | 0], a: Math.random() });
const N = innerWidth < 700 ? 30 : 60;
const parts = Array.from({ length: N }, (_, i) => mk(i % 5 < 3, true));   // 60% fire embers
function makeBolt(x1, y1, x2, y2) {       // midpoint displacement
  const p = [[x1, y1], [x2, y2]];
  for (let d = 90; d > 3; d /= 2) for (let i = p.length - 1; i > 0; i--) {
    const [ax, ay] = p[i - 1], [bx, by] = p[i]; p.splice(i, 0, [(ax + bx) / 2 + (Math.random() - .5) * d * .4, (ay + by) / 2 + (Math.random() - .5) * d]);
  } return p;
}
const stroke = (p, w, c) => { ctx.beginPath(); p.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); };
(function frame() {
  ctx.clearRect(0, 0, W, H); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i]; p.y -= p.v; p.x += Math.sin((p.y + p.a * 100) / (p.fire ? 35 : 60)) * (p.fire ? .5 : .2);
    if (p.y < -10) parts[i] = mk(p.fire, false);
    const life = p.fire ? Math.max(0, p.y / H) : 1;                // fire embers fade as they rise
    ctx.globalAlpha = (.25 + .6 * Math.abs(Math.sin(t / (p.fire ? 12 : 50) + p.a * 6))) * (p.fire ? life + .15 : 1);
    ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
  }
  if (energy.level > .02) {
    if (t % 4 === 0) { bolts = []; const n = 1 + Math.round(energy.level * 3);
      for (let i = 0; i < n; i++) if (Math.random() < .35 + energy.level * .6)
        bolts.push(makeBolt(W * .27, H * (.56 + (Math.random() - .5) * .14), W * .73, H * (.56 + (Math.random() - .5) * .14))); }
    ctx.globalAlpha = Math.min(1, .45 + energy.level * .55);
    bolts.forEach(b => { stroke(b, 7 + energy.level * 6, 'rgba(120,170,255,.22)'); stroke(b, 3, 'rgba(190,140,255,.55)'); stroke(b, 1.2, '#fff'); });
  }
  t++; requestAnimationFrame(frame);
})();

/* ---------- PAGE 2: stats + power scanner (fictional fan ratings) ---------- */
const STATS = [['Strength', 92, 90], ['Speed', 94, 90], ['Battle Intelligence', 88, 92], ['Ki Control', 90, 91], ['Transformation', 95, 88], ['Combat Experience', 93, 91]];
$('#stats').insertAdjacentHTML('beforeend', STATS.map(s => `<div class="row"><b>0</b><div class="bar l"><u></u></div><span>${s[0]}</span><div class="bar r"><u></u></div><b>0</b></div>`).join(''));
const avg = i => Math.round(STATS.reduce((a, s) => a + s[i], 0) / STATS.length);
$$('.card').forEach(c => c.insertAdjacentHTML('beforeend', '<div class="ringn">0</div>'));
let scanTl;
function runScan() {
  scanTl && scanTl.kill(); SFX.play('zap');
  const rows = $$('.row'), sl = $('.scanline'), w = $('#stats').clientWidth;
  gsap.set('.bar u', { scaleX: 0 }); rows.forEach(r => r.querySelectorAll('b').forEach(b => b.textContent = 0));
  gsap.set('.ring .val', { strokeDashoffset: 289 }); $$('.ringn').forEach(n => n.textContent = 0);
  scanTl = gsap.timeline();
  scanTl.fromTo(sl, { x: 0, opacity: 1 }, { x: w, duration: 1.6, ease: 'power1.inOut' }).to(sl, { opacity: 0, duration: .3 });
  rows.forEach((r, i) => {
    const [, g, v] = STATS[i], at = .3 + i * .22, us = r.querySelectorAll('u'), bs = r.querySelectorAll('b');
    scanTl.to(us[0], { scaleX: g / 100, duration: 1, ease: 'power3.out' }, at).to(us[1], { scaleX: v / 100, duration: 1, ease: 'power3.out' }, at);
    [[bs[0], g], [bs[1], v]].forEach(([el, val]) => { const o = { n: 0 }; scanTl.to(o, { n: val, duration: 1, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.n) }, at); });
  });
  $$('.card').forEach((c, i) => { const val = avg(i + 1), n = c.querySelector('.ringn'), o = { n: 0 };
    scanTl.to(c.querySelector('.val'), { strokeDashoffset: 289 * (1 - val / 100), duration: 1.6, ease: 'power3.out' }, .4)
          .to(o, { n: val, duration: 1.6, ease: 'power3.out', onUpdate: () => n.textContent = Math.round(o.n) }, .4); });
}
$('#scan').onclick = runScan;

/* ---------- PAGE 3: transformation selector ---------- */
const FORMS = {
  goku: { name: 'GOKU', quote: 'Every battle is another chance to become stronger.', list: [
    ['Super Saiyan', 'ssj', '#fbbf24', 'A golden surge of power born from rage and resolve. Raw strength and speed leap upward in an instant.'],
    ['Super Saiyan Blue', 'blue', '#38bdf8', 'Divine ki joined with Saiyan might. Sharper control, a calmer mind, and power that never wastes a movement.'],
    ['Ultra Instinct', 'ui', '#e2e8f0', 'The body moves before thought. Silver light, near-effortless dodging, and a stillness that unsettles every opponent.']] },
  vegeta: { name: 'VEGETA', quote: "I don't fight to follow his path. I fight to surpass my own limits.", list: [
    ['Super Saiyan', 'ssj', '#fbbf24', 'Royal pride made visible. A precise, relentless fighter who turns every setback into fuel.'],
    ['Super Saiyan Blue', 'blue', '#38bdf8', 'Divine power earned through stubborn training, not borrowed from anyone. Cold, focused and fierce.'],
    ['Ultra Ego', 'ego', '#c026d3', 'Power that grows as the fight turns violent. Each hit taken feeds the hunger to strike back harder.']] }
};
Object.entries(FORMS).forEach(([k, f]) => {
  const col = document.createElement('article'); col.className = 'fcol ' + k;
  col.innerHTML = `<div class="art" data-name="${f.name}"></div><div class="tabs">${f.list.map((x, i) => `<button data-i="${i}">${x[0]}</button>`).join('')}</div><h3></h3><p class="fdesc"></p><blockquote>“${f.quote}”</blockquote>`;
  $('#forms').append(col);
  col.pick = (i, quiet) => {
    const [n, id, c, d] = f.list[i];
    col.style.setProperty('--a', c); col.querySelector('h3').textContent = n.toUpperCase();
    col.querySelectorAll('.tabs button').forEach((b, j) => b.classList.toggle('on', i === j));
    setArt(col.querySelector('.art'), `images/characters/${k}-${id}.png`, `images/characters/${k}.png`);
    reveal(col.querySelector('.fdesc'), d);
    gsap.fromTo(col.querySelector('.art'), { filter: 'brightness(3) blur(6px)', scale: .96 }, { filter: 'brightness(1) blur(0px)', scale: 1, duration: .9, ease: 'power3.out' });
    if (!quiet) { SFX.play('transform'); burst(); }
  };
  col.querySelectorAll('.tabs button').forEach(b => b.onclick = () => col.pick(+b.dataset.i));
});
const openFinale = () => {
  fin = true; SFX.play('clash'); burst(); flash(1.2);
  gsap.set('#finale', { display: 'block' }); gsap.to('#finale', { opacity: 1, duration: 1 });
  gsap.fromTo('#finale .char', { opacity: 0, y: 60 }, { opacity: 1, y: 0, duration: 1.8, stagger: .25, ease: 'power3.out' });
  gsap.fromTo('#finale h2', { opacity: 0, letterSpacing: '.5em' }, { opacity: 1, letterSpacing: '.08em', duration: 2, ease: 'expo.out' });
  gsap.fromTo('#finale .q, #replay', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1, stagger: .4, delay: 1.2 });
};
$('#finBtn').onclick = openFinale;
$('#replay').onclick = () => { fin = false; gsap.set('#finale', { display: 'none', opacity: 0 }); go(0, true); };

/* ---------- navigation with cinematic transition ---------- */
const enter = [
  () => { intro.restart(); },
  () => { gsap.to(energy, { level: 0, duration: .5 }); runScan(); gsap.from('.card, .stats', { opacity: 0, y: 40, stagger: .15, duration: .9, ease: 'power3.out' }); },
  () => { gsap.to(energy, { level: 0, duration: .5 }); Object.values($$('.fcol')).forEach(c => c.pick(0, true));
          gsap.from('.fcol', { opacity: 0, y: 50, stagger: .2, duration: .9, ease: 'power3.out' }); }
];
function go(n, force) {
  if ((busy && !force) || n === cur || n < 0 || n > 2 || fin) return;
  busy = true; SFX.play('whoosh');
  gsap.timeline({ onComplete: () => busy = false })
    .to('.tr i', { scaleY: 1, transformOrigin: 'top', duration: .45, stagger: .06, ease: 'power3.in' })
    .add(() => { $$('.page').forEach((p, i) => p.classList.toggle('on', i === n)); cur = n;
      $$('.dots button').forEach((d, i) => d.classList.toggle('on', i === n)); enter[n](); flash(.6); })
    .to('.tr i', { scaleY: 0, transformOrigin: 'bottom', duration: .5, stagger: .06, ease: 'power3.out' });
}
$$('[data-go]').forEach(b => b.onclick = () => go(+b.dataset.go));
addEventListener('wheel', e => { if (Math.abs(e.deltaY) > 30) go(cur + (e.deltaY > 0 ? 1 : -1)); }, { passive: true });
addEventListener('keydown', e => { if (['ArrowDown', 'ArrowRight', 'PageDown'].includes(e.key)) go(cur + 1); if (['ArrowUp', 'ArrowLeft', 'PageUp'].includes(e.key)) go(cur - 1); });
let ty; addEventListener('touchstart', e => ty = e.touches[0].clientY, { passive: true });
addEventListener('touchend', e => { const d = ty - e.changedTouches[0].clientY; if (Math.abs(d) > 70) go(cur + (d > 0 ? 1 : -1)); });

/* ---------- POWER CLASH (button on page 1) then go to page 2 ---------- */
let clashing = false;
$('#enter').onclick = () => {
  if (clashing || busy) return; clashing = true; SFX.play('charge');
  gsap.timeline({ onComplete: () => clashing = false })
    .to(energy, { level: 1, duration: .6, ease: 'power2.in' })
    .to('.char.goku', { x: 40, duration: .6, ease: 'power4.in' }, 0).to('.char.vegeta', { x: -40, duration: .6, ease: 'power4.in' }, 0)
    .add(() => { SFX.play('clash'); SFX.play('zap'); }, .6)
    .fromTo('.flash', { opacity: 0 }, { opacity: 1, duration: .08 }, .6).to('.flash', { opacity: 0, duration: .9, ease: 'power2.out' }, .68)
    .fromTo('.shock', { scale: 0, opacity: 1 }, { scale: 9, opacity: 0, duration: 1.2, ease: 'expo.out' }, .6)
    .to('#cam', { keyframes: [{ x: -16 }, { x: 14 }, { x: -9 }, { x: 6 }, { x: 0 }], duration: .5 }, .6)
    .to('.char.goku, .char.vegeta', { x: 0, duration: 1, ease: 'elastic.out(1,.5)' }, .8)
    .add(() => go(1), 1.3);
};

/* ---------- sound toggle (muted by default) ---------- */
$('#snd').onclick = e => { const on = SFX.toggle(); e.currentTarget.textContent = 'SOUND: ' + (on ? 'ON' : 'OFF'); e.currentTarget.setAttribute('aria-pressed', on); };
