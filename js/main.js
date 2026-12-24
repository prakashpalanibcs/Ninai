// Connects scrolling to the three 3D scenes and to the captions.
import { createCallouts } from './callouts.js';
import * as THREE from 'three';
import { BAND, clamp, smooth, mix, makeFinish } from './kit.js';

const { gsap, ScrollTrigger } = window; gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- navigation ----------
const nav = $('#nav'), burger = $('#burger');
burger.addEventListener('click', () => burger.setAttribute('aria-expanded', nav.classList.toggle('open')));
$('#menu').addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', false); });
ScrollTrigger.create({ trigger: '#problem', start: 'top 70%', end: 'max', toggleClass: { targets: nav, className: 'solid' } });
if (!calm) { const wide = matchMedia('(min-width:901px)').matches; gsap.fromTo('#dateCord', { clipPath: wide ? 'inset(-20px 100% -20px 0)' : 'inset(0 -20px 100% -20px)' }, { clipPath: wide ? 'inset(-20px 0% -20px 0)' : 'inset(0 -20px 0% -20px)', ease: 'none', scrollTrigger: { trigger: '#dates .line', start: 'top 85%', end: 'top 35%', scrub: .5 } }); }

// ---------- 3D ----------
let renderer = null; if (!calm) try { renderer = new THREE.WebGLRenderer({ canvas: $('#world'), antialias: false, powerPreference: 'high-performance' }); } catch { /* still version below */ }
if (renderer) start(); else root.classList.add('still');

async function start() {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor('#07060c');
  await Promise.all([document.fonts.load('700 40px "Noto Sans Tamil"', 'நினை'), document.fonts.load('600 40px Montserrat')]).catch(() => {});
  const finish = makeFinish(renderer);
  // handover from Retire to Four layers: the stretch of scroll where both are pinned (--hand in site.css)
  const how = $('#how'), layers = $('#layers'), hand = () => how.offsetTop + how.offsetHeight - layers.offsetTop - layers.querySelector('.pin').offsetHeight, swap = { h: 0 };
  gsap.to(swap, { h: 1, ease: 'none', scrollTrigger: { trigger: layers, start: 'top top', end: () => '+=' + hand(), scrub: .7 } });
  // scroll progress per stage, eased slightly so wheel steps feel like camera moves
  const stages = Object.fromEntries($$('.stage').map(sec => { const s = { sec, p: 0, near: false, caps: [...sec.querySelectorAll('.cap[data-in]')].map(e => ({ e, a: +e.dataset.in, b: +e.dataset.out, on: false })) };
    gsap.to(s, { p: 1, ease: 'none', scrollTrigger: { trigger: sec, start: () => sec === layers ? `top+=${hand()} top` : 'top top', end: () => sec === how ? `bottom-=${hand()} bottom` : 'bottom bottom', scrub: .7 } }); ScrollTrigger.create({ trigger: sec, start: 'top bottom', end: 'bottom top', onToggle: t => { s.near = t.isActive; } }); return [sec.dataset.scene, s]; }));
  // Shaders, then textures, then a few poses drawn off screen, one small step per frame. Without this the first look at a scene freezes the scroll.
  const breathe = () => new Promise(r => requestAnimationFrame(r));
  async function warm(sc, poses = []) {
    renderer.setRenderTarget(finish.target); const job = renderer.compileAsync(sc.scene, sc.cam); renderer.setRenderTarget(null); await job;
    const maps = new Set(); sc.scene.traverse(o => { for (const m of [o.material].flat()) if (m) for (const v of [...Object.values(m), ...Object.values(m.uniforms ?? {}).map(u => u?.value), ...Object.values(o.userData?.u ?? {}).map(u => u?.value)]) if (v?.isTexture && v.image && !v.isRenderTargetTexture) maps.add(v); });
    for (const m of maps) { renderer.initTexture(m); await breathe(); }
    for (const p of poses) { sc.update(p, 0, W / H, pointer, H * PR); renderer.setRenderTarget(finish.target); renderer.render(sc.scene, sc.cam); renderer.setRenderTarget(null); await breathe(); }
    return sc;
  }
  const scenes = {}, make = { guardian: () => import('./scene-guardian.js').then(m => m.createGuardian(renderer)), workflow: () => import('./scene-workflow.js').then(m => m.createWorkflow(renderer)), temple: () => import('./scene-temple.js').then(m => m.createTemple(renderer)) };
  try { const g = await make.guardian(); await warm(g); scenes.guardian = g; } catch (err) { console.error(err); root.classList.add('still'); ScrollTrigger.refresh(); return; }

  const pointer = new THREE.Vector2(-.6, .2); addEventListener('pointermove', e => { if (e.pointerType === 'mouse') pointer.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2); }, { passive: true });
  let W = 0, H = 0, PR = 1, slow = 0, last = 0;
  const size = force => { const w = innerWidth, h = innerHeight; if (!force && w === W && Math.abs(h - H) < 120 && w < 900) return; W = w; H = h; if (!force) PR = Math.min(devicePixelRatio, w < 900 ? 1.6 : 1.75); renderer.setPixelRatio(PR); renderer.setSize(w, h, false); finish.size(w, h, PR); };
  size(); addEventListener('resize', () => size());
  const callouts = createCallouts($('.tiers'), i => { const r = stages.temple.sec; scrollTo({ top: r.offsetTop + hand() + (r.offsetHeight - hand() - innerHeight) * (i * BAND + .10), behavior: 'smooth' }); });
  const runs = $$('#runs div').map(d => [d.querySelector('u'), d.querySelector('em')]), hint = $('#hint');

  const t0 = performance.now(); let ready = false;
  const steps = $('.steps'), runsBox = $('#runs'), tiers = $('.tiers');
  function frame(now, force) {
    const time = (now - t0) / 1000; let name = force?.name ?? Object.keys(stages).filter(k => stages[k].near).sort((a, b) => mid(stages[a]) - mid(stages[b]))[0]; if (!name) { last = 0; return; }
    // the old system goes dark, then a cord of light rises and uncovers the tower; text only shows on a settled picture
    const h = force ? force.h ?? +(name === 'temple') : swap.h; let dim = 1, rise = 2;
    if (name === 'workflow' || name === 'temple') {
      name = h < .42 ? 'workflow' : 'temple'; root.classList.toggle('handed', name === 'temple');
      if (name === 'workflow') dim = 1 - smooth(.12, .40, h); else if (h < .88) rise = mix(0, 1.35, smooth(.42, .88, h));
      steps.style.opacity = runsBox.style.opacity = 1 - smooth(.02, .24, h); tiers.style.opacity = smooth(.74, .96, h);
    }
    const s = stages[name], p = force?.p ?? s.p, end = name === 'end', sc = scenes[end ? 'guardian' : name];
    for (const c of s.caps) { const o = smooth(c.a, c.a + .035, p) * (1 - smooth(c.b - .03, c.b, p)), on = o > .01; c.e.style.opacity = o; c.e.style.visibility = on ? 'visible' : 'hidden'; if (on && !c.on && c.e.dataset.decode != null) window.ninaiDecode?.(c.e); c.on = on; }
    if (name === 'guardian') hint.style.opacity = 1 - smooth(.01, .05, p);
    if (name === 'workflow') runs.forEach(([u, em], k) => { const d = clamp((p - .04 - k * .014) / .52); u.style.width = d * 100 + '%'; em.textContent = p > .72 + k * .04 ? 'Retired' : d >= 1 ? 'Reconciled' : d > 0 ? 'Reading' : 'Waiting'; });
if (!sc) return;
    if (name === 'guardian' || end) sc.update(p, end ? p : null, time, W / H, pointer, force ? force.intro ?? 1 : clamp(time / 3.4), H * PR); else sc.update(p, time, W / H, pointer, H * PR);
    if (name === 'temple') callouts(p, sc, W, H);
    finish.render(sc.scene, sc.cam, time, sc.bloom, dim, rise);
    // keep it smooth on modest graphics chips: lower the resolution, never the story
    if (last && !force) { const ms = Math.min(now - last, 60); slow = slow * .95 + ms * .05; if (time > 5 && slow > 34 && PR > .8) { PR = Math.max(.8, PR * .82); slow = 18; size(true); } } last = now;
    if (!ready) { ready = true; $('#world').classList.add('on'); $('.hero-still').classList.add('off'); loadRest(); }
  }
  const mid = s => { const r = s.sec.getBoundingClientRect(); return Math.max(r.top - innerHeight / 2, 0) + Math.max(innerHeight / 2 - r.bottom, 0); };
  async function loadRest() { for (const k of ['workflow', 'temple']) { await new Promise(r => setTimeout(r, 400)); try { scenes[k] = await warm(await make[k](), [1, .7, .5, .25, 0]); } catch (e) { console.error(e); } } }

  // For checking a single moment: open index.html#test, then run ninaiTest('workflow', .5) in the console.
  if (location.hash === '#test') { let clock = 7000; window.ninaiTest = async (name, p, n = 1, intro, ms = 16, h) => { while (!scenes[name === 'end' ? 'guardian' : name]) await new Promise(r => setTimeout(r, 100)); for (let i = 0; i < n; i++) frame(t0 + (clock += ms), { name, p, intro, h }); }; frame(performance.now(), { name: 'guardian', p: 0 }); return; }
  renderer.setAnimationLoop(now => { if (!document.hidden) frame(now); else last = 0; });
}
