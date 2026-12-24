// Shared parts for the 3D scenes: glass leaves, cords of light, streams of letters, the guardian in relief, bloom.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { ShaderPass } from '../vendor/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';

export const BAND = .2; // four layers: share of the scroll each one gets, the rest shows the whole tower
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mix = (a, b, t) => a + (b - a) * t;
export const BG = '#07060c';

const loader = new THREE.TextureLoader(), cache = {};
export function loadTexture(url, { repeat = false, mirror = false, data = false } = {}) {
  return cache[url] ??= new Promise((ok, no) => loader.load(new URL('../assets/' + url, import.meta.url).href, t => {
    t.colorSpace = data ? THREE.NoColorSpace : THREE.SRGBColorSpace; t.anisotropy = 8;
    if (repeat || mirror) t.wrapS = t.wrapT = mirror ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
    (t.image.decode?.() ?? Promise.resolve()).catch(() => {}).then(() => ok(t));
  }, undefined, no));
}
export function canvasTexture(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

// ---------- brand cord gradient, in light ----------
export const GRAD = `vec3 cord(float t){ vec3 a=vec3(.27,.024,.78),b=vec3(.72,.062,.27),c=vec3(1.,.225,.045); return t<.5?mix(a,b,t*2.):mix(b,c,t*2.-1.); }
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }`;

// A line of light with pulses running along it. from/to pick the part of the violet-to-orange range.
export function lightCord(points, { radius = .02, from = 0, to = 1, power = 2.2, detail = 24, tension = 0, speed = .35, dense = 3 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', tension), geo = new THREE.TubeGeometry(curve, points.length * detail, radius, 8, false);
  const u = { time: { value: 0 }, grow: { value: 1 }, power: { value: power } };
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float time,grow,power; varying vec2 vUv; ${GRAD}
      void main(){ if(vUv.x>grow) discard; float p=pow(.5+.5*sin((vUv.x*${dense.toFixed(1)}-time*${speed.toFixed(2)})*6.2832),18.); vec3 c=cord(mix(${from.toFixed(2)},${to.toFixed(2)},vUv.x));
      float tip=smoothstep(.03,0.,grow-vUv.x)*step(grow,.999); gl_FragColor=vec4((c*(.55+p*2.6)+c*tip*4.)*power,1.); }` }));
  m.userData = { u, curve }; m.renderOrder = 30; return m;
}

// ---------- letters: Tamil in the top half of the atlas, plain data in the bottom half ----------
let atlas;
export function glyphAtlas() {
  const T = [...'அஆஇஈஉஊஎஏஐஒஓகஙசஞடணதநபமயரலவழளறன௧௨௩'], D = [...'0123456789ABCDEFKLMNPRSTVXYZ/#.-'];
  return atlas ??= canvasTexture(1024, 1024, g => {
    g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i < 64; i++) { const t = i < 32; g.font = t ? '700 74px "Noto Sans Tamil"' : '600 88px Montserrat, Arial'; g.fillText((t ? T : D)[i % 32], (i % 8) * 128 + 64, (i >> 3) * 128 + 68, 112); }
  }, { srgb: false });
}
const GLYPH_FS = `uniform sampler2D atlas; varying float vG; varying vec4 vC; void main(){ vec2 p=gl_PointCoord; float g=floor(vG+.5); vec2 c=vec2(mod(g,8.),floor(g/8.)); float a=texture2D(atlas,vec2((c.x+p.x)/8.,1.-(c.y+p.y)/8.)).r; if(a*vC.a<.02) discard; gl_FragColor=vec4(vC.rgb*a*vC.a,1.); }`;

// Letters flow from a source rectangle to a target rectangle and turn from Tamil into plain data on the way.
export function glyphStream(n, { from, to, bend = [0, 1.2, .6], fromSize, toSize, size = .11, speed = .16, power = 1.5, hue = [0, 1] }) {
  const a = new Float32Array(n * 4), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a.set([Math.random(), Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random()], i * 4); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(b, 3)); geo.setAttribute('seed', new THREE.BufferAttribute(a, 4));
  const V = v => ({ value: new THREE.Vector3(...v) }), u = { atlas: { value: glyphAtlas() }, time: { value: 0 }, amount: { value: 1 }, scale: { value: 1000 }, A: V(from), B: V(to), K: V(bend), SA: V(fromSize), SB: V(toSize), lowY: { value: 1 }, power: { value: power } };
  const m = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: GLYPH_FS,
    vertexShader: `attribute vec4 seed; uniform vec3 A,B,K,SA,SB; uniform float time,amount,scale,lowY,power; varying float vG; varying vec4 vC; ${GRAD}
      void main(){ float t=fract(seed.x+time*${speed.toFixed(3)}*(.7+seed.w*.6)); float e=t*t*(3.-2.*t);
        vec3 a=A+vec3(seed.y,seed.z*lowY,0.)*SA, b=B+vec3(seed.y*.96,seed.w-.5,seed.z)*SB; float pinch=sin(t*3.1416); vec3 p=mix(a,b,e)+K*pinch; p.x=mix(p.x,mix(A.x,B.x,e)+seed.y*.12*SA.x,pinch*.55);
        float k=floor(time*(3.+seed.w*5.)+seed.w*40.); vG=floor(hash(vec2(seed.x*91.,k))*31.99)+(t>.42+seed.w*.2?32.:0.);
        float fade=smoothstep(0.,.08,t)*smoothstep(1.,.90,t)*step(seed.w,amount); vC=vec4(cord(mix(${hue[0].toFixed(2)},${hue[1].toFixed(2)},t))*power*(1.+smoothstep(.12,0.,abs(t-.5-seed.w*.1))*1.4),fade);
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=max(${size.toFixed(3)}*(.7+seed.w*.7)*scale/-mv.z,2.); }` }));
  m.frustumCulled = false; m.renderOrder = 28; m.userData.u = u; return m;
}
// A quiet rain of old letters far behind everything
export function glyphRain(n, [w, h, d], center, { size = .16, power = .22 } = {}) {
  const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const col = Math.floor(Math.random() * 46) / 46; a.set([col, Math.random(), Math.random(), Math.random()], i * 4); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); geo.setAttribute('seed', new THREE.BufferAttribute(a, 4));
  const u = { atlas: { value: glyphAtlas() }, time: { value: 0 }, scale: { value: 1000 }, power: { value: power } };
  const m = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, fragmentShader: GLYPH_FS,
    vertexShader: `attribute vec4 seed; uniform float time,scale,power; varying float vG; varying vec4 vC; ${GRAD}
      void main(){ float sp=.02+.03*hash(vec2(seed.x*77.,1.)), y=fract(seed.y-time*sp); vec3 p=vec3((seed.x-.5)*${w.toFixed(1)},(floor(y*30.)/30.-.5)*${h.toFixed(1)},(hash(vec2(seed.x*31.,3.))-.5)*${d.toFixed(1)});
        vG=floor(hash(vec2(seed.y*57.,floor(time*.8+seed.w*9.)))*31.99); float head=pow(fract(y*2.+seed.x*7.),5.); vC=vec4(cord(seed.x)*power*(.35+head*2.6),smoothstep(0.,.15,y)*smoothstep(1.,.85,y));
        vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=${size.toFixed(3)}*scale/-mv.z; }` }));
  m.position.set(...center); m.frustumCulled = false; m.renderOrder = 1; m.userData.u = u; return m;
}

// ---------- smoked-glass palm leaves ----------
// aK per leaf: 0 hidden, 1 formed. aR per leaf: 0 old script, 1 readable record.
export function glassLeaves(textT, count, [L, T, W], { power = 1.15, order = 12 } = {}) {
  const g = new THREE.BoxGeometry(L, T, W), side = new Float32Array(g.attributes.position.count);
  for (let i = 0; i < side.length; i++) side[i] = Math.abs(g.attributes.normal.getY(i)) > .5 ? (g.attributes.normal.getY(i) > 0 ? 0 : 2) : 1;
  g.setAttribute('side', new THREE.BufferAttribute(side, 1));
  g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(count).fill(1), 1)); g.setAttribute('aR', new THREE.InstancedBufferAttribute(new Float32Array(count), 1)); g.setAttribute('aG', new THREE.InstancedBufferAttribute(new Float32Array(count), 1));
  const u = { map: { value: textT }, time: { value: 0 }, power: { value: power } };
  const m = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: true,
    vertexShader: `attribute float side,aK,aR,aG; varying float vS,vK,vR,vG2; varying vec2 vUv; varying vec3 vN,vV; void main(){ vUv=uv; vS=side; vK=aK; vR=aR; vG2=aG; mat4 mm=modelMatrix*instanceMatrix; vec4 w=mm*vec4(position,1.); vN=normalize(mat3(mm)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D map; uniform float time,power; varying float vS,vK,vR,vG2; varying vec2 vUv; varying vec3 vN,vV; ${GRAD}
      void main(){ float x=vUv.x; if(abs(x-.5)*2.>vK) discard; float form=smoothstep(.10,0.,vK-abs(x-.5)*2.)*step(vK,.995);
        float f=pow(1.-abs(dot(vN,vV)),2.); vec3 c; float a;
        if(vS>.5&&vS<1.5){ c=vec3(1.,.36,.075)*(.42+vG2*1.6); a=.95; }
        else { vec4 t=texture2D(map,vUv); float cell=hash(floor(vUv*vec2(120.,8.))); float sw=smoothstep(cell*.8,cell*.8+.2,vR); float txt=mix(t.r,t.g,sw); float spark=(1.-abs(sw*2.-1.))*step(.001,vR)*step(vR,.999)*step(.55,hash(floor(vUv*vec2(120.,8.))+floor(time*14.)));
          float sweep=smoothstep(.05,0.,abs(x-fract(time*.07+vG2*.3)));
          c=vec3(.055,.022,.012)+vec3(.30,.11,.03)*f+vec3(1.,.46,.13)*txt*power*(1.+sweep*1.6+vG2*1.2+vR*.7)+vec3(1.,.4,.1)*spark*.8; a=clamp(.50+txt+f*.4+vG2*.2,0.,1.); if(vS>1.5){ c=vec3(.03,.012,.01); a=.45; } }
        c+=cord(x)*form*5.; gl_FragColor=vec4(c,a*smoothstep(0.,.05,vK)); }` }), count);
  m.frustumCulled = false; m.renderOrder = order; m.userData.u = u; return m;
}

// ---------- the guardian in relief ----------
// Photograph + depth + normals. Neon lights move over real carving; light runs through the carved lines.
export const YZ = { cx: .59 * 10 + 5.41 - 8.36, cy: 4.705 - (.2 + 4.605), w: 10.82, h: 9.21 };   // where the cut-out sits in the photograph, 100 px = 1 unit
export async function makeRelief({ ball = [.69, 1.405], relief = 2.5, home = [0, 0, 17] } = {}) {
  const [c, n, d] = await Promise.all([loadTexture('img/yaazhi.webp'), loadTexture('tex/yaazhi-n.webp', { data: true }), loadTexture('tex/yaazhi-depth.png', { data: true })]);
  const u = { map: { value: c }, nrm: { value: n }, dep: { value: d }, time: { value: 0 }, solid: { value: 1 }, dim: { value: 1 }, lines: { value: 1 }, alpha: { value: 1 }, warm: { value: 1 }, relief: { value: relief }, home: { value: new THREE.Vector3(...home) }, ball: { value: new THREE.Vector2(...ball) }, lamp: { value: new THREE.Vector2(-9, 3) }, core: { value: 1 }, scale: { value: 1000 }, gather: { value: 1 }, foot: { value: 0 } };
  const common = `uniform sampler2D dep; uniform float relief; uniform vec3 home; varying vec2 vUv; varying vec3 vP;
    vec3 place(vec2 uv, vec3 p){ float z=(texture2D(dep,uv).r*1.05-.44)*relief; p.xy+=vec2(${YZ.cx.toFixed(3)},${YZ.cy.toFixed(3)}); p.xy=(p.xy-home.xy)*(home.z-z)/home.z+home.xy; p.z=z; return p; }`;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(YZ.w, YZ.h, 250, 212), new THREE.ShaderMaterial({ uniforms: u, transparent: true,
    vertexShader: `${common} varying vec2 vF; void main(){ vUv=uv; vF=position.xy+vec2(${YZ.cx.toFixed(3)},${YZ.cy.toFixed(3)}); vP=place(uv,position); gl_Position=projectionMatrix*modelViewMatrix*vec4(vP,1.); }`,
    fragmentShader: `uniform sampler2D map,nrm; uniform float time,solid,dim,lines,alpha,warm,core,foot; uniform vec2 ball,lamp; varying vec2 vUv,vF; varying vec3 vP; ${GRAD}
      void main(){ vec4 t=texture2D(map,vUv); vec3 q=texture2D(nrm,vUv).rgb; vec3 n=normalize(vec3(q.rg*2.-1.,.55)); float cre=q.b; if(t.a<.03) discard;
        float y=(vF.y+4.7)/9.4, scan=mix(-.06,1.08,solid), keep=smoothstep(scan+.015,scan-.015,y+hash(floor(vF*14.))*.05); if(keep<.02) discard; float edge=smoothstep(.05,0.,abs(y-scan))*step(solid,.999);
        float l=dot(t.rgb,vec3(.3,.5,.2)), al=mix(sqrt(l),.42,.35);
        vec3 c=mix(vec3(l),t.rgb,.55)*vec3(.74,.60,.98)*.66*warm;                                             // the stone itself
        c+=al*vec3(.30,.10,1.)*pow(max(dot(n,normalize(vec3(.92,.22,.30))),0.),1.6)*1.05*(.35+.65*warm);                      // violet from the right
        c+=al*vec3(1.,.16,.42)*pow(max(dot(n,normalize(vec3(-.55,.80,.18))),0.),2.6)*.26*warm;                      // rose from above
        vec2 tb=ball-vF; float db=length(tb); c+=al*vec3(1.,.34,.07)*max(dot(n,normalize(vec3(tb,.55))),0.)*exp(-db*1.05)*2.7*core;   // the ball as a lamp
        vec2 tl=lamp-vF; c+=al*vec3(1.,.72,.5)*max(dot(n,normalize(vec3(tl,1.4))),0.)*exp(-dot(tl,tl)*.16)*.42*warm;                       // the pointer as a lamp
        float w=pow(.5+.5*sin(db*1.55-time*1.25),7.), w2=pow(.5+.5*sin(db*4.1-time*2.4+hash(floor(vF*3.))*2.),12.);
        c+=cord(clamp(1.-db/7.2,0.,1.))*cre*(.16+w*2.5+w2*.9)*lines*smoothstep(7.6,5.,abs(vF.x-4.));
        c+=vec3(1.,.35,.1)*edge*2.2; c=mix(c,vec3(.0024,.0021,.0045),foot*smoothstep(-2.2,-4.3,vF.y)); gl_FragColor=vec4(c*dim,t.a*alpha*keep); }` }));
  // the same shape as points of data
  const img = c.image, cv = document.createElement('canvas'); cv.width = 216; cv.height = 184; const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 216, 184); const px = g.getImageData(0, 0, 216, 184).data, uv = [], sd = [];
  for (let j = 0; j < 184; j++) for (let i = 0; i < 216; i++) if (px[(j * 216 + i) * 4 + 3] > 90) { uv.push((i + .5) / 216, 1 - (j + .5) / 184); sd.push(Math.random(), Math.random(), Math.random()); }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(uv.length / 2 * 3), 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); pg.setAttribute('seed', new THREE.Float32BufferAttribute(sd, 3));
  const pts = new THREE.Points(pg, new THREE.ShaderMaterial({ uniforms: { ...u, atlas: { value: glyphAtlas() } }, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, fragmentShader: GLYPH_FS,
    vertexShader: `attribute vec3 seed; uniform sampler2D nrm; uniform float time,solid,gather,scale,alpha; ${common} varying float vG; varying vec4 vC; ${GRAD}
      void main(){ vUv=uv; vec3 p=place(uv,vec3((uv-.5)*vec2(${YZ.w.toFixed(2)},${YZ.h.toFixed(2)}),0.)); float y=(p.y+4.7)/9.4, k=smoothstep(seed.x*.55,seed.x*.55+.45,gather);
        vec3 far=vec3((floor(seed.y*34.)/34.-.5)*20.+3.,p.y+9.*(1.-seed.z)+2.,-3.+seed.x*4.); p=mix(far,p,k*k*(3.-2.*k)); float scan=mix(-.06,1.08,solid);
        float cre=texture2D(nrm,uv).b; vG=floor(hash(vec2(seed.x*77.,floor(time*3.+seed.y*9.)))*31.99)+(seed.z>.5?32.:0.); float above=smoothstep(scan-.01,scan+.03,y);
        vC=vec4(cord(clamp(1.-length(uv-vec2(.29,.66))*1.5,0.,1.))*(.55+cre*2.2),above*smoothstep(0.,.15,k)*alpha*(1.-smoothstep(.96,1.,solid))); vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv; gl_PointSize=(.052+cre*.05)*scale/-mv.z*1.5; }` }));
  pts.frustumCulled = false; mesh.frustumCulled = false; const group = new THREE.Group(); group.add(mesh, pts); group.userData = { u, mesh, pts }; return group;
}

// ---------- floor with a kolam drawn in light ----------
export async function kolamFloor(size, at, { power = .9 } = {}) {
  const k = await loadTexture('tex/kolam.webp', { data: true }), u = { map: { value: k }, time: { value: 0 }, power: { value: power }, glow: { value: 1 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D map; uniform float time,power,glow; varying vec2 vUv; ${GRAD} void main(){ vec4 t=texture2D(map,vUv); float d=length(vUv-.5)*2.; float w=pow(.5+.5*sin(d*9.-time*1.1),8.), x=pow(.5+.5*sin((vUv.x+vUv.y)*30.-time*2.),20.)+pow(.5+.5*sin((vUv.x-vUv.y)*30.+time*1.7),20.);
      vec3 c=cord(clamp(vUv.x,0.,1.))*(t.r*(.10+w*.8+x*.5)+t.g*(.35+w)); gl_FragColor=vec4(c*power*glow*smoothstep(1.,.55,d),1.); }` }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 4 * 0; m.position.set(...at); m.renderOrder = 2; m.userData.u = u; return m;
}

// ---------- surroundings, stone, metal ----------
let envMap; // same light for all three scenes, so it is made once
export function makeEnvironment(renderer) {
  if (envMap) return envMap;
  const s = new THREE.Scene(), p = new THREE.PMREMGenerator(renderer); s.background = new THREE.Color('#050409');
  const add = (c, i, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add('#ff8a45', 11, -6, 2.5, 4, 1.2, 6); add('#8A2BE2', 13, 6, 3, -2, 1.2, 7); add('#D9468F', 6, 3, 5, 5, 5, .7); add('#ffe2c4', 2.2, 0, 7, 0, 4, 4); add('#6a39c9', 4, 0, 1, -7, 9, .5);
  envMap = p.fromScene(s, .03).texture; p.dispose(); return envMap;
}
export function boxUV(geo, scale = .35) {
  const g = geo.index ? geo.toNonIndexed() : geo; g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), [u, v] = ay > ax && ay > az ? [p.getX(i), p.getZ(i)] : ax > az ? [p.getZ(i), p.getY(i)] : [p.getX(i), p.getY(i)]; uv[i * 2] = u * scale; uv[i * 2 + 1] = v * scale; }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
export function moulding(profile, sides = 4) { const k = 1 / Math.cos(Math.PI / sides); return boxUV(new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r * k, y)), sides, Math.PI / sides)); }

// Dark carved stone whose lines carry light. Same ornament as on the guardian.
export async function carvedStone({ color = '#3a3348', power = 1, glow = 0 } = {}) {
  const t = await loadTexture('tex/carve.webp', { data: true, mirror: true }), u = { time: { value: 0 }, lines: { value: power }, carve: { value: t } };
  const m = new THREE.MeshStandardMaterial({ color, roughness: .42, metalness: .55, envMapIntensity: 1 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = 'varying vec2 vC; varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=uv; vO=position;');
    s.fragmentShader = `uniform sampler2D carve; uniform float time,lines; varying vec2 vC; varying vec3 vO; ${GRAD}\n` + s.fragmentShader
      .replace('#include <normal_fragment_maps>', `vec3 q=texture2D(carve,vC).rgb; { vec2 d=(q.rg*2.-1.)*.9; vec3 dx=normalize(dFdx(-vViewPosition)+1e-6),dy=normalize(dFdy(-vViewPosition)+1e-6); normal=normalize(normal+dx*d.x+dy*d.y); }`)
      .replace('#include <emissivemap_fragment>', `{ vec3 q2=texture2D(carve,vC).rgb; float w=pow(.5+.5*sin(vO.y*3.-time*1.3+vO.x*.8+vO.z*.8),8.); totalEmissiveRadiance+=cord(clamp(vO.y*.22+.1,0.,1.))*q2.b*(.10+w*1.5)*lines; }`); };
  m.userData.u = u; return m;
}
// Front of an old server rack, rendered from a modelled one. col picks one of four faces.
export async function rackFace(col, { crop = 1 } = {}) {
  const [c, n, e] = await Promise.all([loadTexture('tex/rack-c.webp'), loadTexture('tex/rack-n.webp', { data: true }), loadTexture('tex/rack-e.webp', { data: true })]);
  const u = { leds: { value: e }, time: { value: 0 }, power: { value: 1 }, read: { value: -1 } };
  const m = new THREE.MeshStandardMaterial({ map: c, normalMap: n, normalScale: new THREE.Vector2(1.6, 1.6), roughness: .44, metalness: .25, envMapIntensity: 1.3 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.fragmentShader = `uniform sampler2D leds; uniform float time,power,read; ${GRAD}\n` + s.fragmentShader.replace('#include <emissivemap_fragment>', `{ float e=texture2D(leds,vMapUv).r; vec2 id=floor(vMapUv*vec2(150.,110.)); float h=hash(id), b=step(.30,fract(h*7.+time*(.3+h*1.3))); vec3 lc=h>.66?vec3(.45,.10,1.):h>.16?vec3(1.,.36,.06):vec3(1.,.10,.32); totalEmissiveRadiance+=lc*e*(.35+b*3.)*power;
      float y=vMapUv.y, sc=smoothstep(.018,0.,abs(y-read)), tr=smoothstep(.22,0.,y-read)*step(read,y); totalEmissiveRadiance+=vec3(1.,.40,.12)*(sc*2.6+tr*diffuseColor.r*1.6)*power*step(0.,read)*step(read,.999); }`); };
  m.userData.u = u; return m;
}
export function rackUV(geo, col, crop = 1) { const uv = geo.attributes.uv, n = geo.attributes.normal; for (let i = 0; i < uv.count; i++) { const f = Math.abs(n.getZ(i)) > .5 ? col : 3; uv.setXY(i, (f + .004 + uv.getX(i) * .992) / 4, uv.getY(i) * crop); } return geo; }

// ---------- finishing: bloom, a touch of lens, grain ----------
export function makeFinish(renderer) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: innerWidth < 900 ? 2 : 4 }), comp = new EffectComposer(renderer, rt), pass = new RenderPass(new THREE.Scene(), new THREE.Camera()), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .62, .62, .62);
  const lens = new ShaderPass({ uniforms: { tDiffuse: { value: null }, time: { value: 0 }, amt: { value: 1 }, dim: { value: 1 }, rise: { value: 2 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float time,amt,dim,rise; varying vec2 vUv; ${GRAD} void main(){ vec2 d=vUv-.5; float r=dot(d,d); vec2 o=d*r*.010*amt; vec3 c=vec3(texture2D(tDiffuse,vUv+o).r,texture2D(tDiffuse,vUv).g,texture2D(tDiffuse,vUv-o).b); c*=1.-r*.75; float e=vUv.y-rise+d.x*d.x*.10; c*=dim*(1.-smoothstep(-.26,0.,e)); c+=cord(vUv.x)*(exp(-abs(e)*520.)*3.2+exp(-abs(e)*38.)*.34)*step(rise,1.5)*smoothstep(0.,.07,rise); c+=(hash(gl_FragCoord.xy+fract(time)*60.)-.5)*.010; gl_FragColor=vec4(max(c,0.),1.); }` });
  comp.addPass(pass); comp.addPass(bloom); comp.addPass(lens); comp.addPass(new OutputPass());
  // dim: 1 lit, 0 dark. rise: height of the cord of light that uncovers the picture from the floor up (2 = fully uncovered)
  return { target: rt, render(scene, cam, time, strength = .62, dim = 1, rise = 2) { lens.uniforms.dim.value = dim; lens.uniforms.rise.value = rise; pass.scene = scene; pass.camera = cam; bloom.strength = strength; lens.uniforms.time.value = time; comp.render(); }, size(w, h, pr) { comp.setPixelRatio(pr); comp.setSize(w, h); bloom.setSize(w * pr / 2, h * pr / 2); } };
}
export { mergeGeometries, THREE };
