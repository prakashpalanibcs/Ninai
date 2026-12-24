// Scene 2: Extract, Archive, Retire. Three old systems are read as streams of letters,
// become three stacks of glass leaves, and are switched off. The guardian is behind them.
import * as THREE from 'three';
import { clamp, smooth, mix, BG, canvasTexture, loadTexture, lightCord, glyphStream, glyphRain, glassLeaves, makeRelief, kolamFloor, carvedStone, rackFace, rackUV, makeEnvironment, moulding, boxUV } from './kit.js';

const SYS = [{ name: 'ERP', h: 2.95, crop: 1 }, { name: 'CRM', h: 2.55, crop: .865 }, { name: 'Finance', h: 2.2, crop: .745 }];
const PER = 10, SX = 2.15, LL = 1.7, LW = .56, LT = .03, PITCH = .082, RW = 1.56, RD = 1.15, SZ = -1.25, PY = .42, PZ = 1.55;

export async function createWorkflow(renderer) {
  const textT = await loadTexture('tex/leaf-text.webp', { data: true });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 90), T = Math.tan(THREE.MathUtils.degToRad(14)), clocks = [], glyphs = [];
  scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 14, 30); scene.environment = makeEnvironment(renderer); scene.environmentIntensity = .75;
  const key = new THREE.DirectionalLight('#ffb27a', 1.7); key.position.set(-6, 6, 7); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -4, near: 1, far: 26 }); key.shadow.bias = -.0008; key.shadow.normalBias = .03;
  const rim = new THREE.DirectionalLight('#7b3bff', 3.2); rim.position.set(7, 4, -5); const front = new THREE.DirectionalLight('#cdb6ff', 2.6); front.position.set(1.5, 3.5, 12); const warm = new THREE.DirectionalLight('#ff9a5c', 1.8); warm.position.set(-9, 1.5, 5); scene.add(key, rim, front, warm, new THREE.HemisphereLight('#6d4fd0', '#1a0a10', .5));
  const tick = o => { clocks.push(o.userData.u.time); if (o.userData.u.scale) glyphs.push(o.userData.u.scale); return o; };

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 50), new THREE.MeshStandardMaterial({ color: '#0d0a14', roughness: .34, metalness: .6 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const kolam = await kolamFloor(15, [0, .012, .6], { power: .55 }); scene.add(tick(kolam)); scene.add(tick(glyphRain(700, [34, 13, 6], [0, 5, -9], { size: .24, power: .16 })));

  // ---------- old systems ----------
  const racks = await Promise.all(SYS.map(async (sys, k) => {
    const g = new THREE.Group(); g.position.set((k - 1) * SX, 0, SZ); scene.add(g); const face = await rackFace(k), side = await rackFace(3);
    const b = new THREE.Mesh(rackUV(new THREE.BoxGeometry(RW, sys.h, RD), k, sys.crop), [side, side, side, side, face, side]); b.position.y = sys.h / 2 + .03; b.castShadow = b.receiveShadow = true; g.add(b);
    const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(k === 0 ? '#8A2BE2' : k === 1 ? '#D9468F' : '#FA813E').multiplyScalar(2.6) }), bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .012), strip); m.position.set(x, y, RD / 2 + .008); g.add(m); };
    bar(.018, sys.h, -RW / 2 + .012, sys.h / 2 + .03); bar(.018, sys.h, RW / 2 - .012, sys.h / 2 + .03); bar(RW, .022, 0, sys.h + .03);
    const sign = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTexture(1024, 200, (c, w, h) => { c.fillStyle = '#fff'; c.font = '700 124px Montserrat, Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(sys.name, w / 2, h / 2 + 6); }) }), pl = new THREE.Mesh(new THREE.PlaneGeometry(1.75, .342), sign); pl.renderOrder = 40; scene.add(pl);
    clocks.push(face.userData.u.time, side.userData.u.time); g.userData = { face, side, strip, base: strip.color.clone(), sign, pl }; return g;
  }));

  // ---------- plinth: storage you control ----------
  const cs = await carvedStone({ color: '#2b2538', power: .9 }); clocks.push(cs.userData.u.time);
  const pg = moulding([[0, 0], [1, 0], [1, .07], [.975, .10], [.975, .31], [1, .34], [1, PY], [0, PY]]); pg.scale(3.55, 1, 1); const plinth = new THREE.Mesh(boxUV(pg, 1.15), cs); plinth.position.z = PZ; plinth.receiveShadow = true; scene.add(plinth);
  const edge = tick(lightCord([[-3.55, PY + .012, PZ + 1.0], [0, PY + .012, PZ + 1.0], [3.55, PY + .012, PZ + 1.0]].map(v => new THREE.Vector3(...v)), { radius: .012, power: 1.2, dense: 2 })); scene.add(edge);

  // ---------- glass leaves, one stack per system ----------
  const leaves = glassLeaves(textT, PER * 3, [LL, LT, LW], { power: .95 }); clocks.push(leaves.userData.u.time); scene.add(leaves); const M = new THREE.Matrix4(), H = PER * PITCH;
  for (let k = 0; k < 3; k++) for (let i = 0; i < PER; i++) leaves.setMatrixAt(k * PER + i, M.makeTranslation((k - 1) * SX, PY + .06 + i * PITCH, PZ));
  const cords = SYS.map((_, k) => { const x = (k - 1) * SX, a = x - LL / 4, b = x + LL / 4, y0 = PY + .01, y1 = PY + H + .12, V = (X, Y) => new THREE.Vector3(X, Y, PZ); const c = tick(lightCord([V(a, y0), V(a, (y0 + y1) / 2), V(a, y1), V(a + .05, y1 + .03), V(x, (y0 + y1) / 2), V(b - .05, y0 - .0), V(b, y0 + .03), V(b, (y0 + y1) / 2), V(b, y1 + .16)], { radius: .013, power: 1.7, tension: .1, dense: 3 })); c.material.depthTest = false; scene.add(c); return c; });
  const streams = SYS.map((s, k) => { const m = tick(glyphStream(innerWidth < 900 ? 320 : 620, { from: [(k - 1) * SX, s.h * .52, SZ + RD / 2 + .05], to: [(k - 1) * SX, PY + H * .5, PZ], fromSize: [RW * .46, s.h * .44, 0], toSize: [LL / 2, H, LW / 2], bend: [0, 1.0, .5], size: .10, speed: .20, power: .95 })); scene.add(m); return m; });

  // ---------- the guardian ----------
  const relief = await makeRelief({ home: [2.75, 0, 17] }), ru = relief.userData.u; clocks.push(ru.time); glyphs.push(ru.scale); ru.warm.value = .8; ru.foot.value = 1; relief.scale.setScalar(.56); relief.position.set(-1.75, 2.55, -3.6); scene.add(relief); relief.userData.mesh.renderOrder = 6; relief.userData.pts.renderOrder = 7;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(.46, 32, 20), new THREE.MeshBasicMaterial({ map: canvasTexture(1024, 512, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#6b2a0c'); g.addColorStop(.5, '#a8481a'); g.addColorStop(1, '#4a1a08'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = '#ffd9a0'; c.lineWidth = 5; for (const y of [.34, .66]) { c.beginPath(); c.moveTo(0, h * y); c.lineTo(w, h * y); c.stroke(); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 100px Montserrat'; for (const x of [-.083, .25, .583, .917]) c.fillText('Ninai', w * x, h * .51); c.font = '700 46px "Noto Sans Tamil"'; for (const y of [.24, .77]) for (let i = 0; i < 8; i++) c.fillText('நினை', w * (i + .5) / 8, h * y); }) })); ball.position.set(.69, 1.405, -.2); relief.add(ball);

  const look = new THREE.Vector3();
  return {
    scene, cam, bloom: .58,
    update(p, time, aspect, pointer, px) {
      const tall = aspect < .8, near = smooth(.64, .96, p), guard = smooth(.72, .94, p); for (const c of clocks) c.value = time; for (const s of glyphs) s.value = px / T / 2;
      racks.forEach((g, k) => { const u = g.userData, off = smooth(.68 + k * .04, .74 + k * .04, p), fl = off > 0 && off < 1 ? (Math.sin(time * 60 + k) > .2 ? 1 : .2) : 1, on = (1 - off) * fl, sink = smooth(.76 + k * .03, .94 + k * .02, p);
        u.face.userData.u.power.value = u.side.userData.u.power.value = on; u.face.userData.u.read.value = p > .015 && p < .62 ? SYS[k].crop * (1 - fract(time * .11 + k * .3)) : -1; u.strip.color.copy(u.base).multiplyScalar(.04 + on * .96);
        g.position.y = -sink * 3.3; g.visible = sink < 1; const s = u.sign, done = smooth(.84, .94, p); u.pl.quaternion.copy(cam.quaternion);
        s.color.setScalar(mix(.10 + on * .85, .92, done)); s.opacity = (1 - smooth(.76, .82, p)) + done; u.pl.scale.setScalar(mix(1, .82, done)); u.pl.position.set((k - 1) * SX, done > 0 ? PY + H + .52 : SYS[k].h + .34 - sink * 3.3, done > 0 ? PZ : SZ + .3); });
      const aK = leaves.geometry.attributes.aK, aR = leaves.geometry.attributes.aR, aG = leaves.geometry.attributes.aG;
      for (let k = 0; k < 3; k++) for (let i = 0; i < PER; i++) { const n = k * PER + i, s = .07 + i * .044 + k * .016; aK.array[n] = smooth(s, s + .07, p); aG.array[n] = Math.max(smooth(.09, 0, Math.abs(p - s - .07)) * .9, smooth(.12, 0, Math.abs((p - .56) / .12 - i / PER)) * smooth(.54, .58, p) * .6); aR.array[n] = 0; }
      aK.needsUpdate = aG.needsUpdate = aR.needsUpdate = true;
      streams.forEach((s, k) => { const a = smooth(.01, .06, p) * (1 - smooth(.52 + k * .015, .60 + k * .015, p)); s.userData.u.amount.value = a; s.visible = a > .01; s.material.uniforms.SB.value.y = H * Math.min(1, .15 + p * 1.8); });
      cords.forEach((c, k) => { const t = smooth(.55 + k * .02, .66 + k * .02, p); c.userData.u.grow.value = t; c.visible = t > 0; });
      kolam.userData.u.glow.value = .55 + near * .9; edge.userData.u.power.value = .8 + near * .8;
      relief.visible = p > .70; ru.gather.value = smooth(.0, .6, guard); ru.solid.value = smooth(.45, 1, guard); ru.lines.value = 1.25; ball.visible = guard > .6; ball.scale.setScalar(smooth(.6, .85, guard)); ball.rotation.y = Math.sin(time * .35) * .22; ru.lamp.value.set(pointer.x * 6 + 2, pointer.y * 4);

      cam.aspect = aspect; const fit = tall ? 7 / aspect / 2 : Math.max(1, 1.62 / aspect), dist = tall ? fit / T : mix(13.8, 14.6, near) * fit, az = mix(-.24, .03, p) + pointer.x * .05, el = mix(.27, .16, near) - pointer.y * .02;
      look.set(0, mix(1.35, tall ? 1.7 : 1.95, near) - (tall ? 1.9 : 0), mix(.35, .5, near)); cam.position.set(look.x + Math.sin(az) * Math.cos(el) * dist, look.y + Math.sin(el) * dist, look.z + Math.cos(az) * Math.cos(el) * dist); cam.lookAt(look);
      if (tall) cam.clearViewOffset(); else cam.setViewOffset(1000 * aspect, 1000, -190 * aspect, 0, 1000 * aspect, 1000); scene.fog.near = dist + 2; scene.fog.far = dist + 20; cam.updateProjectionMatrix();
    },
  };
}
const fract = x => x - Math.floor(x);
