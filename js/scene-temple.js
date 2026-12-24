// Scene 3: four layers, stacked like the tiers of a vimana, built from dark stone, glass and light.
import * as THREE from 'three';
import { BAND, clamp, smooth, mix, GRAD, BG, loadTexture, canvasTexture, lightCord, glyphStream, glyphRain, glassLeaves, kolamFloor, carvedStone, rackFace, rackUV, makeEnvironment, moulding, boxUV, mergeGeometries } from './kit.js';

export async function createTemple(renderer) {
  const textT = await loadTexture('tex/leaf-text.webp', { data: true });
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, .1, 120), T = Math.tan(THREE.MathUtils.degToRad(13)), clocks = [], glyphs = [];
  scene.background = new THREE.Color(BG); scene.fog = new THREE.Fog(BG, 20, 40); scene.environment = makeEnvironment(renderer); scene.environmentIntensity = .9;
  const key = new THREE.DirectionalLight('#ffb27a', 2.1); key.position.set(-7, 9, 8); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 8, bottom: -4, near: 1, far: 32 }); key.shadow.bias = -.0008; key.shadow.normalBias = .03;
  const rim = new THREE.DirectionalLight('#7b3bff', 2.0); rim.position.set(8, 3, -5); const front = new THREE.DirectionalLight('#cdb6ff', 1.5); front.position.set(2, 4, 12); scene.add(key, rim, front, new THREE.HemisphereLight('#7a5ae0', '#1a0a10', .7));
  const tick = o => { clocks.push(o.userData.u.time); if (o.userData.u.scale) glyphs.push(o.userData.u.scale); return o; };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 70), new THREE.MeshStandardMaterial({ color: '#0b0912', roughness: .62, metalness: .3 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  scene.add(tick(await kolamFloor(15, [0, .012, 0], { power: .75 }))); const rain = tick(glyphRain(900, [44, 18, 10], [0, 8, -14], { size: .30, power: .16 })); scene.add(rain);

  const tiers = [], merge = parts => mergeGeometries(parts.map(p => { const g = p.index ? p.toNonIndexed() : p; for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); return g; }));
  const neon = (t, k = 2.2) => { const a = new THREE.Color('#8A2BE2'), b = new THREE.Color('#D9468F'), c = new THREE.Color('#FA813E'); return new THREE.MeshBasicMaterial({ color: (t < .5 ? a.lerp(b, t * 2) : b.lerp(c, t * 2 - 1)).multiplyScalar(k) }); };
  const frame = (s, y, r) => { const g = []; for (const [w, d, x, z] of [[s * 2, r, 0, s], [s * 2, r, 0, -s], [r, s * 2, s, 0], [r, s * 2, -s, 0]]) { const b = new THREE.BoxGeometry(w + r, r, d); b.translate(x, y, z); g.push(b); } return merge(g); };

  async function tier(s, y, hall, pillars, hue) {
    const g = new THREE.Group(), mat = await carvedStone({ color: '#3b3350', power: 1 }), parts = [], lay = (q, x = 0, yy = 0, z = 0) => { q.translate(x, yy, z); parts.push(q); }; clocks.push(mat.userData.u.time);
    lay(moulding([[0, 0], [s, 0], [s, .07], [s - .05, .1], [s - .05, .14], [s - .015, .17], [s - .015, .2], [s - .05, .23], [s - .09, .25], [0, .25]]));
    const ph = hall, r = .062, pill = () => merge([moulding([[0, 0], [r * 1.7, 0], [r * 1.7, .07], [r * 1.25, .1]]), moulding([[r, .1], [r * .92, ph * .42], [r * 1.35, ph * .45], [r * 1.35, ph * .5], [r * .92, ph * .53], [r * .86, ph * .78]], 8), moulding([[r, ph * .78], [r * 1.75, ph * .84], [r * 1.75, ph * .88], [r * 1.2, ph * .9], [r * 2.3, ph], [0, ph]])]);
    const e = s - .2; for (let i = 0; i < pillars; i++) { const u = mix(-e, e, i / (pillars - 1)); lay(pill(), u, .25, e); lay(pill(), u, .25, -e); if (i && i < pillars - 1) { lay(pill(), e, .25, u); lay(pill(), -e, .25, u); } }
    const Y = .25 + ph; lay(moulding([[0, Y], [s - .1, Y], [s - .1, Y + .05], [s + .13, Y + .05], [s + .14, Y + .09], [s + .06, Y + .17], [s - .1, Y + .215], [s - .1, Y + .25], [0, Y + .25]]));
    const n = Math.round(s * 4); for (let i = 0; i < n; i++) { const u = mix(-s + .16, s - .16, i / (n - 1)); for (let q = 0; q < 4; q++) { const k = boxUV(new THREE.TorusGeometry(.066, .024, 6, 12, Math.PI)); k.translate(u, Y + .1, s + .1); k.rotateY(q * Math.PI / 2); parts.push(k); } }
    const m = new THREE.Mesh(merge(parts), mat); m.geometry = boxUV(m.geometry, .9); m.castShadow = m.receiveShadow = true; g.add(m);
    const line = neon(hue, 1.9), l1 = new THREE.Mesh(merge([frame(s + .012, .035, .014), frame(s + .142, Y + .07, .016), frame(s - .085, .262, .010)]), line); g.add(l1);
    g.position.y = y; g.userData = { y, mat, line, base: line.color.clone(), glow: [], s }; scene.add(g); tiers.push(g); return g;
  }
  const ring4 = (f) => { for (let q = 0; q < 4; q++) f(q * Math.PI / 2); }, put = (o, a, x, y, z) => { o.position.set(x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)); o.rotation.y = a; };

  // 1. Source systems: old racks in the lowest hall
  const A = await tier(2.35, 0, .82, 6, .02);
  { const mats = await Promise.all([0, 1, 2, 3].map(k => rackFace(k))); mats.forEach(m => clocks.push(m.userData.u.time)); ring4(a => { for (let i = 0; i < 4; i++) { const k = i % 3, b = new THREE.Mesh(rackUV(new THREE.BoxGeometry(.70, .80, .4), k, .62), [mats[3], mats[3], mats[3], mats[3], mats[k], mats[3]]); put(b, a, (i - 1.5) * .84, .65, 1.70); A.add(b); } }); A.userData.set = v => mats.forEach(m => { m.userData.u.power.value = v * 1.1; }); }

  // 2. Extraction layer: wheels of light, turning as data is read
  const B = await tier(1.92, 1.32, .74, 5, .36), wheels = [];
  { const wm = await carvedStone({ color: '#4a3d5e', power: .8 }); clocks.push(wm.userData.u.time); const spokes = [boxUV(new THREE.TorusGeometry(.29, .035, 8, 36), 1), boxUV(new THREE.CylinderGeometry(.075, .075, .12, 14).rotateX(Math.PI / 2), 1)]; for (let i = 0; i < 12; i++) { const c = new THREE.CylinderGeometry(.010, .022, .25, 6); c.translate(0, .17, 0); c.rotateZ(i * Math.PI / 6); spokes.push(boxUV(c, 1)); }
    const wg = merge(spokes), arc = merge([0, 1, 2].map(i => { const t = new THREE.TorusGeometry(.245, .010, 6, 20, 1.45); t.rotateZ(i * 2.094); return t; })), am = neon(.55, 3);
    ring4(a => { for (let i = 0; i < 4; i++) { const w = new THREE.Group(), s = new THREE.Mesh(wg, wm), l = new THREE.Mesh(arc, am), h = new THREE.Mesh(new THREE.CircleGeometry(.05, 20), am); l.position.z = .04; h.position.z = .064; w.add(s, l, h); put(w, a, (i - 1.5) * .86, .62, 1.62); B.add(w); wheels.push([w, a]); } }); const base = am.color.clone(); B.userData.set = v => am.color.copy(base).multiplyScalar(v); }

  // 3. Archive layer: glass leaves, tied
  const D = await tier(1.5, 2.56, .74, 4, .66);
  { const n = 6, lv = glassLeaves(textT, 4 * 3 * n, [.76, .02, .28], { power: 1.0 }), M = new THREE.Matrix4(); let c = 0; clocks.push(lv.userData.u.time); ring4(a => { for (let i = 0; i < 3; i++) for (let k = 0; k < n; k++) { const x = (i - 1) * .87, z = 1.13; M.makeRotationY(a); M.setPosition(x * Math.cos(a) + z * Math.sin(a), .32 + k * .092, -x * Math.sin(a) + z * Math.cos(a)); lv.setMatrixAt(c++, M); } }); D.add(lv);
    const cm = [neon(.1, 2.6), neon(.9, 2.6)]; ring4(a => { for (let i = 0; i < 3; i++) for (const s of [0, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, .62, 6), cm[s]); put(b, a, (i - 1) * .87 + (s ? .19 : -.19), .57, 1.13); D.add(b); } });
    const g = lv.geometry.attributes.aG; D.userData.set = v => { g.array.fill(Math.max(0, v - .5) * .5); g.needsUpdate = true; lv.userData.u.power.value = .35 + v * .8; }; }

  // 4. Ninai application: screens under the dome
  const G = await tier(1.06, 3.80, .62, 3, .95);
  { const scr = canvasTexture(640, 460, (g, w, h) => { g.fillStyle = '#1a0c10'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a1a10'; g.fillRect(0, 0, w, 64); g.strokeStyle = '#ff9a55'; g.lineWidth = 5; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#ffd9a8'; g.font = '700 34px Montserrat, Arial'; g.textBaseline = 'middle'; g.fillText('Archive Viewer', 28, 34); g.font = '600 38px Montserrat, Arial'; g.fillText('INV-2015-0428', 28, 116); g.fillStyle = '#FA813E'; g.beginPath(); g.roundRect(w - 200, 92, 170, 48, 8); g.fill(); g.fillStyle = '#1a0c10'; g.font = '700 26px Montserrat, Arial'; g.fillText('Read only', w - 178, 117); for (let i = 0; i < 5; i++) { g.fillStyle = '#b9743c'; g.fillRect(28, 178 + i * 52, 180 + (i * 53) % 90, 13); g.fillStyle = '#ffd9a8'; g.fillRect(w - 190 + (i * 37) % 60, 178 + i * 52, 160 - (i * 37) % 60, 13); } });
    const win = new THREE.MeshBasicMaterial({ map: scr }); ring4(a => { for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.74, .54), win); put(m, a, s * .43, .56, .84); G.add(m); } }); G.userData.set = v => win.color.setScalar(.25 + v * 1.0);
    const dm = G.userData.mat, add = (q, y) => { const m = new THREE.Mesh(boxUV(q, .9), dm); m.position.y = y; m.castShadow = m.receiveShadow = true; G.add(m); };
    add(moulding([[0, 0], [.92, 0], [.92, .06], [.78, .1], [.7, .12], [.7, .3], [.76, .33], [.76, .37], [0, .37]], 8), 1.12); add(moulding([[.76, 0], [.97, .05], [.98, .1], [.9, .16], [.93, .3], [.9, .48], [.79, .66], [.6, .82], [.36, .93], [.2, .97], [.2, 1.02], [0, 1.02]], 8), 1.49);
    const k = 1 / Math.cos(Math.PI / 8); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8, P = [[.985, .1], [.905, .16], [.937, .3], [.907, .48], [.797, .66], [.607, .82], [.367, .93], [.2, .985]].map(([r, y]) => new THREE.Vector3(Math.cos(a) * r * k, 1.49 + y, Math.sin(a) * r * k)); G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 24, .009, 5), G.userData.line)); }
    const kal = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.17, 0], [.2, .03], [.1, .07], [.07, .1], [.15, .16], [.2, .25], [.18, .34], [.08, .41], [.05, .44], [.1, .47], [.05, .5], [.035, .56], [.012, .7], [0, .72]].map(p => new THREE.Vector2(...p)), 28), new THREE.MeshStandardMaterial({ color: '#d98a3a', metalness: 1, roughness: .22, emissive: '#ff7a2c', emissiveIntensity: .55 })); kal.position.y = 2.5; G.add(kal); }

  // ---------- one way only: out of the source and up ----------
  const cols = [0, 1, 2, 3].map(q => { const a = q * Math.PI / 2 + Math.PI / 4, r = i => [2.95, 2.45, 1.95, 1.45][i] * 1.0, s = glyphStream(innerWidth < 900 ? 110 : 210, { from: [Math.cos(a) * 3.3, .4, Math.sin(a) * 3.3], to: [Math.cos(a) * 1.55, 4.5, Math.sin(a) * 1.55], fromSize: [.22, .3, .1], toSize: [.16, .3, .16], bend: [Math.cos(a) * .25, .1, Math.sin(a) * .25], size: .12, speed: .12, power: .95 }); scene.add(tick(s)); return s; });

  const look = new THREE.Vector3(), pt = new THREE.Vector3(), CY = [1.0, 2.25, 3.5, 3.5], DIST = [15.2, 14.4, 13.6, 20.5];
  // where the callout lines land: s is a layer's half width, lead a point of its own
  const parts = [{ s: 2.35 }, { s: 1.92 }, { s: 1.5 }, { s: 1.06, lead: [-.80, 1.72, .42] }];

  // ---------- the Ninai application takes its place over all layers: one veil of light runs down the tower, once ----------
  const VT = 4.72, veilU = { w: { value: 2 }, a: { value: 0 }, hold: { value: 0 }, time: { value: 0 } }; clocks.push(veilU.time);
  const veil = new THREE.Mesh(new THREE.CylinderGeometry(1.36 * Math.SQRT2, 2.96 * Math.SQRT2, VT, 4, 1, true).rotateY(Math.PI / 4), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: veilU, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float w,a,hold,time; varying vec2 vUv; ${GRAD} void main(){ float v=vUv.y, e=abs(fract(vUv.x*4.)-.5)*2., d=v-w, on=step(0.,d), tail=on*exp(-d*2.6), line=exp(-abs(d)*70.)*2.4+exp(-abs(d)*14.)*.42, edge=smoothstep(.975,.995,e);
      vec2 g=vec2(floor(vUv.x*4.*(20.+(1.-v)*18.)),floor(v*40.)); float dots=step(.62,hash(g+floor(time*7.)))*smoothstep(.5,.2,abs(fract(v*40.)-.5))*step(.3,fract(vUv.x*4.*(20.+(1.-v)*18.)));
      float i=(line+tail*(.10+dots*.34)+edge*(tail*1.6+line))*a+edge*on*hold; gl_FragColor=vec4(cord(clamp(.12+v*.9,0.,1.))*i,1.); }` })); veil.position.y = VT / 2 + .02; veil.renderOrder = 30; scene.add(veil);
  const ringU = { t: { value: 0 }, a: { value: 0 } }, ring = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: ringU, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t,a; varying vec2 vUv; ${GRAD} void main(){ vec2 p=(vUv-.5)*2.; float d=length(p), an=atan(p.y,p.x)/6.2832; float r=exp(-abs(d-t*.92)*90.)*1.5+exp(-abs(d-t*.74)*150.)*step(.4,fract(an*30.))*.9, core=exp(-d*d*26.)*1.3; gl_FragColor=vec4(cord(clamp(.5+.5*p.x/max(d,.12),0.,1.))*(r+core)*a*smoothstep(1.,.8,d),1.); }` })); ring.renderOrder = 1; scene.add(ring);
  let fired = null;
  return {
    scene, cam, bloom: .52, parts, crowned: () => fired !== null, point: (i, v) => pt.set(...v).add(tiers[i].position).project(cam),
    // p runs through four layers, bottom to top; each settles as its callouts arrive
    update(p, time, aspect, pointer, px) {
      const tall = aspect < .8, active = clamp(Math.floor((p + .012) / BAND), 0, 3), whole = smooth(.80, .89, p); for (const c of clocks) c.value = time; for (const s of glyphs) s.value = px / T / 2;
      // plays once each time the application lands, then rests
      if (p > 3 * BAND + .035) fired ??= p < .8 ? time : -99; else if (p < 3 * BAND - .06) fired = null;
      const e = fired === null ? -1 : time - fired, run = clamp(e / 2.3), wave = 1.08 - 1.3 * run * (2 - run) * (e < 0 ? 0 : 1), flash = e < 0 ? 0 : smooth(0, .16, e) * Math.exp(-Math.max(0, e - .16) * 1.5), alive = e >= 0 && e < 4;
      veilU.w.value = wave; veilU.a.value = alive ? smooth(0, .1, e) * (1 - smooth(2.2, 3.6, e)) : 0; veilU.hold.value = active === 3 && e >= 0 ? .30 * smooth(1.2, 2.6, e) * (1 - whole) : 0; veil.visible = veilU.a.value + veilU.hold.value > .002;
      ringU.t.value = 1 - (1 - clamp(e / 1.9)) ** 2.2; ringU.a.value = alive ? 1 - smooth(.5, 1.9, e) : 0; ring.visible = ringU.a.value > .002;
      tiers.forEach((t, i) => { const k = i === 0 ? 1 : smooth(i * BAND - .05, i * BAND + .03, p), u = t.userData, pass = alive ? Math.exp(-((((u.y + .6) / VT - wave) * 5) ** 2)) * 1.1 : 0, on = Math.max(whole, i === active ? 1 + (i === 3 ? flash * 1.7 : 0) : (active === 3 ? .42 : .22) + (i < 3 ? pass : 0)); t.visible = k > 0; t.position.y = u.y + (1 - k) * 3; u.k = mix(u.k ?? on, on, alive ? .3 : .1); u.set(u.k); u.mat.userData.u.lines.value = .25 + u.k * 1.1; u.line.color.copy(u.base).multiplyScalar(.18 + u.k); });
      wheels.forEach(([w, a], i) => { w.rotation.set(0, a, 0); w.rotateZ(-(p * 9 + time * .35) * (i % 2 ? 1 : -1)); });
      const rise = smooth(.14, .74, p); cols.forEach(c => { c.userData.u.amount.value = smooth(.14, .25, p); c.visible = p > .13; c.material.uniforms.B.value.y = mix(1.2, 4.6, rise); const w = mix(2.35, 1.5, rise); c.material.uniforms.B.value.x = Math.sign(c.material.uniforms.A.value.x) * w * .72 * 1.0; c.material.uniforms.B.value.z = Math.sign(c.material.uniforms.A.value.z) * w * .72; });
      // the camera rests on each layer while its callouts are read, then climbs
      const step = a => { let v = a[0]; for (let i = 0; i < 3; i++) v += (a[i + 1] - a[i]) * smooth(i + .72, i + 1.14, p / BAND); return v; };
      const cy = mix(step(CY) + (tall ? .25 : 0), 3.4, whole), dist = mix(step(DIST), 22.5, whole) * (tall ? mix(.74, .68, whole) / aspect + .1 : Math.max(1, 1.5 / aspect)), az = mix(.40 - .70 * clamp(p / .8), -.62, whole) + pointer.x * .05, el = mix(.27, .2, p) - pointer.y * .03;
      look.set(0, cy - (tall ? dist * mix(.085, .05, whole) : 0), 0); cam.aspect = aspect; cam.position.set(Math.sin(az) * Math.cos(el) * dist, look.y + Math.sin(el) * dist, Math.cos(az) * Math.cos(el) * dist); cam.lookAt(look); ring.position.set(0, tiers[3].position.y + 1.9, 0); ring.quaternion.copy(cam.quaternion); rain.position.set(-Math.sin(az) * 14, 8, -Math.cos(az) * 14); rain.rotation.y = az;
      if (tall) cam.clearViewOffset(); else cam.setViewOffset(1000 * aspect, 1000, mix(-195, 0, whole) * aspect, 0, 1000 * aspect, 1000); scene.fog.near = dist + 6; scene.fog.far = dist + 26; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    },
  };
}
