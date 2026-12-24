// Callouts for the four layers: one card per layer, tied to it by a leader line. First one at a time, then all four around the tower.
import { BAND, clamp, smooth } from './kit.js';

export function createCallouts(root, goTo) {
  const pin = root.closest('.pin'), cards = [...root.querySelectorAll('#tierList li')].reverse(), names = [...root.querySelectorAll('.tags span')], svg = root.querySelector('svg'), NS = 'http://www.w3.org/2000/svg';
  // a leader line: soft glow, line, and a ring on the layer it points at
  const lead = () => { const g = document.createElementNS(NS, 'g'), glow = document.createElementNS(NS, 'path'), line = document.createElementNS(NS, 'path'), halo = document.createElementNS(NS, 'circle'), ring = document.createElementNS(NS, 'circle'); glow.setAttribute('class', 'glow'); halo.setAttribute('class', 'halo'); for (const q of [glow, line]) q.setAttribute('pathLength', 1); halo.setAttribute('r', 11); ring.setAttribute('r', 4.5); g.append(glow, line, halo, ring); svg.append(g);
    return (o, pts) => { g.style.display = o > .005 ? '' : 'none'; if (o <= .005) return; const d = 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), off = 1 - clamp(o * 1.35), end = pts[0]; for (const q of [glow, line]) { q.setAttribute('d', d); q.style.strokeDashoffset = -off; } g.style.opacity = Math.min(1, o * 2.5); for (const q of [halo, ring]) { q.setAttribute('cx', end[0]); q.setAttribute('cy', end[1]); } }; };
  const cardLeads = cards.map(lead), nameLeads = names.map(lead);
  cards.forEach((li, i) => { const b = li.firstElementChild; b.addEventListener('click', () => goTo(i)); b.addEventListener('focus', () => { if (b.matches(':focus-visible') && +li.style.opacity < .5) goTo(i); }); });

  let key = '', box = [], size = [];
  const measure = () => { box = cards.map(c => [c.offsetLeft, c.offsetTop, c.offsetWidth, c.offsetHeight]); size = names.map(t => [t.offsetWidth, t.offsetHeight]); };
  document.fonts?.ready.then(() => { key = ''; });

  return (p, temple, W, H) => {
    const tall = W / H < .8, fin = p > .83, all = i => smooth(.86 + (3 - i) * .018, .905 + (3 - i) * .018, p);
    root.classList.toggle('fin', fin); const k = W + 'x' + H + fin; if (k !== key) { key = k; measure(); }
    const top = pin.getBoundingClientRect().top, leave = 1 - clamp(-top / (H * .14)), at = (i, v) => { const q = temple.point(i, v); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H - top]; };
    const corner = (i, right) => { const s = temple.parts[i].s; return [[s, .62, s], [s, .62, -s], [-s, .62, s], [-s, .62, -s]].map(v => at(i, v)).sort((m, n) => right ? n[0] - m[0] : m[0] - n[0])[0]; };

    cards.forEach((li, i) => {
      const phase = (i ? smooth(i * BAND, i * BAND + .03, p) : 1) * (1 - (i < 3 ? smooth((i + 1) * BAND - .03, (i + 1) * BAND - .005, p) : smooth(.795, .82, p))), o = fin ? (tall ? 0 : all(i)) : phase;
      li.style.opacity = o; li.style.pointerEvents = o > .5 ? 'auto' : 'none'; li.classList.toggle('on', o > .5); if (i === 3) li.classList.toggle('lit', !!temple?.crowned());
      if (tall || !temple) return cardLeads[i](0);
      const [x, y, w, h] = box[i], s = temple.parts[i].s, right = fin && i % 2 === 1, cy = y + h / 2, a = fin ? corner(i, right) : at(i, temple.parts[i].lead ?? [-s * .97, .62, s * .97]);
      const ex = right ? x : x + w, run = Math.min(Math.abs(a[0] - ex) * .45, Math.abs(a[1] - cy) + 20) * (right ? -1 : 1); cardLeads[i](o * leave, [a, [ex + run, cy], [ex, cy]]);
    });

    // phones: the finished tower carries the layer names only, the cards were shown one by one on the way up
    names.forEach((e, i) => {
      const o = tall && fin && temple ? all(i) * leave : 0; e.style.opacity = o; e.style.visibility = o > .01 ? 'visible' : 'hidden'; if (o <= .005) return nameLeads[i](0);
      const right = i % 2 === 1, a = corner(i, right), [w, h] = size[i], y = a[1] + [58, -92, -64, -52][i] - h / 2, x = right ? W - 14 - w : 14, cx = x + w / 2; e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      nameLeads[i](o, [a, [cx, a[1] + (i ? -14 : 14)], [cx, i ? y + h : y]]);
    });
  };
}
