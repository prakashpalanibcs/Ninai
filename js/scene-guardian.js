// Scene 1: the Yaazhi, the stone ball in its mouth, and the glass palm-leaf archive inside the ball.
// World units: 100 px of the photograph = 1 unit, photo centre at 0,0.
import * as THREE from 'three';
import { clamp, smooth, mix, GRAD, BG, loadTexture, canvasTexture, lightCord, glyphRain, glyphStream, makeRelief, makeEnvironment } from './kit.js';

const IMG = { w: 16.72, h: 9.41 }, BALL = new THREE.Vector3(.69, 1.405, -.14), R = .462, LEAVES = 13, L = 2.7, W = .46, TH = .05, PITCH = .135;

export async function createGuardian(renderer) {
  const [temple, lineT, textT] = await Promise.all([loadTexture('img/temple.webp'), loadTexture('tex/temple-lines.webp', { data: true }), loadTexture('tex/leaf-text.webp', { data: true })]);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .1, 80), T = Math.tan(THREE.MathUtils.degToRad(15));
  scene.background = new THREE.Color(BG); scene.environment = makeEnvironment(renderer);
  const all = [];                                     // everything with a clock

  // ---------- temple hall, its edges drawn in light ----------
  const back = new THREE.Mesh(new THREE.PlaneGeometry(IMG.w, IMG.h), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false, uniforms: { map: { value: temple }, lines: { value: lineT }, time: { value: 0 }, dim: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D map,lines; uniform float time,dim; varying vec2 vUv; ${GRAD} void main(){ vec3 t=texture2D(map,vUv).rgb; float l=dot(t,vec3(.3,.5,.2)), e=texture2D(lines,vUv).r;
      vec3 c=mix(vec3(l)*vec3(.62,.40,1.5),t,.30)*.85+vec3(.0016,.0009,.004); float w=pow(.5+.5*sin(vUv.y*13.-time*1.05+floor(vUv.x*9.)*1.9),9.); c+=cord(clamp(1.1-vUv.x,0.,1.))*e*(.05+w*.95);
      vec2 s=smoothstep(vec2(0.),vec2(.08,.22),vUv)*smoothstep(vec2(0.),vec2(.08,.22),1.-vUv); gl_FragColor=vec4(mix(vec3(.0021,.0018,.0037),c*dim,s.x*s.y),1.); }` }));
  back.position.z = -5; back.renderOrder = 0; scene.add(back); all.push(back.material.uniforms.time);
  const rain = glyphRain(900, [26, 13, 5], [2, 0, -4.4], { size: .17, power: .16 }); scene.add(rain); all.push(rain.userData.u.time);

  const relief = await makeRelief({ ball: [BALL.x, BALL.y] }), ru = relief.userData.u; scene.add(relief); all.push(ru.time);
  relief.userData.mesh.renderOrder = 20; relief.userData.mesh.onBeforeRender = r => r.clearDepth(); relief.userData.pts.renderOrder = 22;
  const dark = new THREE.Mesh(new THREE.CircleGeometry(.75, 40), new THREE.MeshBasicMaterial({ color: '#080306', transparent: true, depthTest: false, depthWrite: false })); dark.position.set(BALL.x + .02, BALL.y, -.75); dark.renderOrder = 3; scene.add(dark);

  // halo behind the opened archive
  const halo = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { a: { value: 0 }, time: { value: 0 }, k: { value: 1 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float a,time,k; varying vec2 vUv; ${GRAD} void main(){ vec2 p=(vUv-.5)*4.2/k; float d=length(p), an=atan(p.y,p.x); vec3 c=mix(vec3(.022,.010,.046),vec3(.0021,.0018,.0037),smoothstep(0.,.95,d));
      float r1=smoothstep(.0030,.0004,abs(d-.375))*step(.35,fract(an*3.8197+time*.05)), r2=smoothstep(.0026,.0004,abs(d-.435))*step(.82,fract(an*19.1-time*.12)), r3=smoothstep(.0028,.0004,abs(d-.56))*step(.5,fract(an*1.273-time*.03)); c+=cord(clamp(p.x*.9+.5,0.,1.))*(r1*.34+r2*.5+r3*.16); gl_FragColor=vec4(c,a); }` }));
  halo.renderOrder = 4; scene.add(halo); all.push(halo.material.uniforms.time);

  // ---------- the ball that is an archive ----------
  const stone = canvasTexture(2048, 1024, (g, w, h) => {      // R speckle, G letters, B rough height
    const id = g.createImageData(w, h); for (let i = 0; i < w * h; i++) { const v = 118 + (Math.random() - .5) * 64; id.data.set([v, 0, 0, 255], i * 4); } g.putImageData(id, 0, 0);
    g.globalAlpha = .06; for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() > .5 ? '#ff0000' : '#000'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 60, 0, 7); g.fill(); } g.globalAlpha = 1;
    g.globalCompositeOperation = 'lighter'; g.fillStyle = g.strokeStyle = '#00ff00'; g.lineWidth = 5;
    for (const y of [.36, .385, .615, .64]) { g.beginPath(); g.moveTo(0, h * y); g.lineTo(w, h * y); g.stroke(); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 172px Montserrat'; for (const x of [-.075, .258, .592, .925]) { g.fillText('Ninai', w * x, h * .508); g.beginPath(); g.arc(w * (x + 1 / 6), h * .5, 12, 0, 7); g.fill(); }
    for (const [y, size, n] of [[.292, 74, 7], [.708, 74, 7], [.195, 62, 5], [.805, 62, 5]]) { g.font = `700 ${size}px "Noto Sans Tamil"`; for (let i = 0; i < n; i++) g.fillText('நினை', w * (i + .5) / n, h * y); }   // the Tamil word on both hemispheres, the English one between them
  }, { srgb: false }); stone.wrapS = THREE.RepeatWrapping;

  const N = 80, K = 4, RINGS = 5, book = new THREE.Group(); scene.add(book);
  function slab(i) {
    const y0 = -1 + 2 * i / LEAVES, y1 = -1 + 2 * (i + 1) / LEAVES, ly = (i - (LEAVES - 1) / 2) * PITCH, A = [], An = [], Au = [], B = [], Bn = [], Bu = [], F = [], idx = [];
    const out = a => { const c = Math.cos(a), s = Math.sin(a), e = .10; return [Math.sign(c) * Math.abs(c) ** e, Math.sign(s) * Math.abs(s) ** e]; };
    const put = (a, r, y, f, n, ln, yy, cap) => { const [ox, oz] = out(a), x = ox * L * f, z = oz * W * f; A.push(Math.cos(a) * r, y, Math.sin(a) * r); An.push(...n); Au.push(1 - a / (Math.PI * 2), .5 + Math.asin(clamp(y, -1, 1)) / Math.PI); B.push(x, yy, z); Bn.push(...ln); Bu.push(x / (2 * L) + .5, .5 - z / (2 * W)); F.push(cap); };
    const strip = rows => { const b = A.length / 3 - rows * (N + 1); for (let r = 0; r < rows - 1; r++) for (let j = 0; j < N; j++) { const p = b + r * (N + 1) + j, q = p + N + 1; idx.push(p, q, p + 1, p + 1, q, q + 1); } };
    for (let k = 0; k <= K; k++) { const y = mix(y0, y1, k / K), r = Math.sqrt(Math.max(0, 1 - y * y)); for (let j = 0; j <= N; j++) { const a = j / N * Math.PI * 2; put(a, r, y, 1, [Math.cos(a) * r, y, Math.sin(a) * r], [Math.cos(a), 0, Math.sin(a)], ly + (k / K - .5) * TH, 1); } } strip(K + 1);
    for (const top of [1, -1]) { const y = top > 0 ? y1 : y0, r = Math.sqrt(Math.max(0, 1 - y * y)); for (let k = 0; k <= RINGS; k++) { const f = top > 0 ? 1 - k / RINGS : k / RINGS; for (let j = 0; j <= N; j++) put(j / N * Math.PI * 2, r * f, y, f, [0, top, 0], [0, top, 0], ly + top * TH / 2, top > 0 ? 0 : 2); } strip(RINGS + 1); }
    const g = new THREE.BufferGeometry(), at = (a, n) => new THREE.Float32BufferAttribute(a, n); g.setAttribute('position', at(A, 3)); g.setAttribute('normal', at(An, 3)); g.setAttribute('uv', at(Au, 2)); g.setAttribute('leafPos', at(B, 3)); g.setAttribute('leafNor', at(Bn, 3)); g.setAttribute('leafUv', at(Bu, 2)); g.setAttribute('face', at(F, 1)); g.setIndex(idx); return g;
  }
  const shared = { stone: { value: stone }, map: { value: textT }, time: { value: 0 }, mouth: { value: 1 }, lit: { value: 1 } }; all.push(shared.time);
  const slabs = Array.from({ length: LEAVES }, (_, i) => {
    const u = { ...shared, m: { value: 0 }, read: { value: 0 }, hot: { value: 0 }, id: { value: i } };
    const mesh = new THREE.Mesh(slab(i), new THREE.ShaderMaterial({ uniforms: u, transparent: true,
      vertexShader: `attribute vec3 leafPos,leafNor; attribute vec2 leafUv; attribute float face; uniform float m; varying vec2 vS,vL; varying vec3 vN,vV; varying float vF; void main(){ vS=uv; vL=leafUv; vF=face; vec4 w=modelMatrix*vec4(mix(position,leafPos,m),1.); vN=normalize(mat3(modelMatrix)*normalize(mix(normal,leafNor,m)+1e-5)); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `uniform sampler2D stone,map; uniform float time,m,read,hot,id,mouth,lit; varying vec2 vS,vL; varying vec3 vN,vV; varying float vF; ${GRAD}
        void main(){ vec3 n=normalize(vN); float f=pow(1.-max(dot(n,vV),0.),2.), g=smoothstep(.15,.75,m);
          vec4 s=texture2D(stone,vS); vec2 e=vec2(1./2048.,0.); float gx=(texture2D(stone,vS+e*2.).r-texture2D(stone,vS-e*2.).r), key=max(dot(n,normalize(vec3(-.65,.55,.6))),0.), rim=pow(max(dot(n,normalize(vec3(.9,.25,-.05))),0.),1.5);
          float w=pow(.5+.5*sin(vS.y*30.-time*1.6),6.); vec3 st=vec3(.10,.075,.075)*(s.r+gx*.6)*(key*3.2+.35)+vec3(.20,.05,.62)*rim*.8+vec3(1.,.36,.07)*s.g*(.85+w*1.6); st*=mix(1.,.30+.9*pow(max(dot(n,vV),0.),.9),mouth); 
          vec4 t=texture2D(map,vL); float cell=hash(floor(vL*vec2(130.,8.))), sw=smoothstep(cell*.8,cell*.8+.2,read), txt=mix(t.r,t.g,sw), sp=(1.-abs(sw*2.-1.))*step(.001,read)*step(read,.999)*step(.5,hash(floor(vL*vec2(130.,8.))+floor(time*14.)));
          float sweep=smoothstep(.04,0.,abs(vL.x-fract(time*.06+id*.077)));
          vec3 gl=vec3(.050,.020,.012)+vec3(.30,.11,.035)*f+vec3(1.,.46,.13)*txt*(1.05+sweep*1.8+hot*1.1)+vec3(1.,.42,.12)*sp; float a=clamp(.46+txt+f*.4+hot*.28,0.,1.);
          if(vF>.5&&vF<1.5){ gl=vec3(1.,.36,.075)*(.50+hot*1.3); a=.96; } if(vF>1.5){ gl=vec3(.03,.012,.01); a=.42; }
          float seam=(1.-abs(g*2.-1.)); vec3 c=mix(st,gl,g)+cord(fract(id*.077))*seam*.9*step(.4,hash(floor(vL*vec2(90.,6.))+floor(time*10.))); gl_FragColor=vec4(c*lit,mix(1.,a,g)); }` }));
    mesh.renderOrder = 10; mesh.frustumCulled = false; mesh.userData.u = u; book.add(mesh); return mesh;
  });
  slabs.forEach((s, i) => { s.renderOrder = 10 + i * .1; });

  // ---------- the cord: up one hole, down across, up the other. The N of Ninai, in light ----------
  const top = LEAVES * PITCH / 2, hx = L * .5, V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
  const cord = lightCord([V(-hx, -top - .55), V(-hx, -top), V(-hx, 0), V(-hx, top - .02), V(-hx, top + .24), V(-hx + .14, top + .30), V(0, 0), V(hx - .14, -top - .30), V(hx, -top - .24), V(hx, 0), V(hx, top), V(hx, top + .55)], { radius: .024, power: 1.5, tension: .12, dense: 4 }); book.add(cord); all.push(cord.userData.u.time);
  cord.material.depthTest = false; cord.renderOrder = 15;
  // letters drawn out of the ball into the leaves while it opens
  const burst = glyphStream(700, { from: [0, 0, 0], to: [0, 0, 0], fromSize: [.8, .8, 0], toSize: [L, top * 2, W], bend: [0, .9, 1.2], size: .07, speed: .22, power: .62 }); book.add(burst); all.push(burst.userData.u.time);
  // measuring rings around the ball
  const rings = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time: { value: 0 }, a: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float time,a; varying vec2 vUv; ${GRAD} void main(){ vec2 p=vUv-.5; float d=length(p),an=atan(p.y,p.x)/6.2832; float r=smoothstep(.0035,.0012,abs(d-.225))*step(.3,fract(an*2.+time*.06))+smoothstep(.012,.010,abs(d-.262))*step(.86,fract(an*72.-time*.2))*.7+smoothstep(.0025,.001,abs(d-.30))*step(.62,fract(an*3.-time*.05)); gl_FragColor=vec4(cord(fract(an+.5))*r*a,1.); }` }));
  rings.position.set(BALL.x, BALL.y, .5); rings.renderOrder = 26; scene.add(rings); all.push(rings.material.uniforms.time);

  const look = new THREE.Vector3(), ptr = new THREE.Vector2(), q0 = new THREE.Quaternion(), qL = new THREE.Quaternion(), pL = new THREE.Vector3(), eL = new THREE.Euler();
  return {
    scene, cam, bloom: .62,
    // p: 0..1 through the opening. end: 0..1 when the guardian returns. intro: 0..1 while the page opens.
    update(p, end, time, aspect, pointer, intro, px) {
      const tall = aspect < .8, isEnd = end !== null; if (isEnd) { p = 0; intro = smooth(-.15, .45, end); }
      for (const t of all) t.value = time;
      ptr.lerp(pointer, .06);
      const h0 = tall ? 8.6 / aspect * .98 : Math.min(IMG.h, IMG.w / aspect) * .965, go = smooth(.05, .30, p), open = smooth(.36, .58, p), read = smooth(.76, .87, p);
      const wide = tall ? Math.max(3.6, 2.8 / aspect) : Math.max(3.1, 5.2 / aspect);
      let vh = Math.exp(mix(Math.log(h0), Math.log(tall ? 2.6 : 2.35), go)); vh = mix(vh, wide, open); vh = mix(vh, tall ? wide : Math.max(3.25, 5.5 / aspect), read);
      const x0 = tall ? 2.75 : -.028 * h0 * aspect, y0 = !tall ? 0 : isEnd ? -h0 * .19 : h0 / 2 - IMG.h / 2 - .1, offX = tall ? 0 : -.2 * vh * aspect, offY = tall ? -.2 * vh : 0;
      look.set(mix(x0, BALL.x + offX, go), mix(y0, BALL.y + offY, go), 0);
      const d = vh / 2 / T, sway = 1 - go * .6; cam.aspect = aspect; cam.position.set(look.x + (ptr.x * 1.5 + Math.sin(time * .22) * .45) * sway, look.y + (ptr.y * .55 + Math.sin(time * .17) * .15) * sway, d + mix(0, BALL.z, go)); cam.lookAt(look); cam.updateProjectionMatrix();
      ru.home.value.set(x0, y0, h0 / 2 / T);
      const scale = px / T / 2; for (const u of [ru, rain.userData.u, burst.userData.u]) u.scale.value = scale;

      const gone = smooth(.36, .47, p);
      ru.lamp.value.set(mix(-7, ptr.x * 7, .75), ptr.y * 4.4); ru.gather.value = smooth(0, .62, intro); ru.solid.value = smooth(.42, 1, intro); ru.dim.value = 1 - gone; ru.alpha.value = 1 - smooth(.40, .47, p); ru.warm.value = 1 - go * .62; ru.core.value = (1.0 + .16 * Math.sin(time * 1.7)) * (1 - go * .72); ru.lines.value = .95 + go * .25;
      relief.visible = dark.visible = gone < 1; dark.material.opacity = smooth(.4, .8, intro) * (1 - gone); back.material.uniforms.dim.value = (.25 + .75 * intro) * (1 - go * .7); back.visible = gone < 1; back.scale.setScalar((d + 5) / d * 1.05); back.position.x = tall ? 1.4 : 0; rain.visible = true;
      halo.material.uniforms.a.value = smooth(.34, .48, p); halo.visible = p > .33; halo.material.uniforms.k.value = tall ? .5 : 1;
      rings.material.uniforms.a.value = smooth(.10, .22, p) * (1 - smooth(.36, .44, p)) * .8; rings.visible = p > .1 && p < .45;

      const m = smooth(.38, .58, p), tilt = m, s = R, tie = smooth(.60, .74, p), spin = -1.1 + smooth(.0, .38, p) * (Math.PI * 1.5 + 1.1 - .12);
      book.scale.setScalar(s * (isEnd ? 1 : mix(1, .80, tilt))); book.position.copy(BALL); if (!isEnd) book.position.y -= read * (tall ? .02 : .26) - tilt * .02;
      eL.set(mix(0, isEnd ? 0 : .46, tilt), mix(spin, isEnd ? .1 : -.40 + (p - .6) * .55 + Math.sin(time * .3) * .03, tilt), mix(0, .05, tilt)); book.rotation.copy(eL);
      { const f = (d + 4) / d; halo.position.copy(book.position).sub(cam.position).multiplyScalar(f).add(cam.position); halo.quaternion.copy(cam.quaternion); halo.scale.setScalar(vh * 4.2 * f); }
      shared.mouth.value = 1 - gone; shared.lit.value = isEnd || p < .01 ? smooth(.5, .9, intro) : 1;
      slabs.forEach((sl, i) => {
        const u = sl.userData.u, k = smooth(0, 1, clamp(m * 1.7 - (LEAVES - 1 - i) / LEAVES * .7)), spread = isEnd ? 0 : Math.sin(clamp((p - .38) / .24) * Math.PI);
        u.m.value = k; const run = smooth(.10, 0, Math.abs((p - .60) / .16 - i / LEAVES)); u.hot.value = Math.max(run * .9, i === LEAVES - 1 ? read * .8 : 0);
        sl.position.set(Math.sin(i * 3.7) * .06 * k * (1 - tie), (i - (LEAVES - 1) / 2) * .09 * spread, 0); sl.rotation.set(0, Math.sin(i * 2.3) * .20 * spread, 0);
        if (i === LEAVES - 1 && !isEnd) { q0.setFromEuler(sl.rotation); qL.copy(book.quaternion).invert().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.36, -.06, 0, 'YXZ'))); sl.quaternion.slerpQuaternions(q0, qL, read); pL.set(0, tall ? 2.0 : 1.95, .7).applyQuaternion(book.quaternion.clone().invert()); sl.position.lerp(pL, read); u.read.value = smooth(.84, .95, p); sl.renderOrder = read > .02 ? 17 : 10 + i * .1; }
      });
      cord.userData.u.grow.value = tie; cord.visible = tie > 0; cord.userData.u.power.value = isEnd ? .9 : 1.45;
      burst.userData.u.amount.value = isEnd ? 0 : smooth(.36, .44, p) * (1 - smooth(.56, .66, p)); burst.visible = !isEnd && p > .35 && p < .67;
    },
  };
}
