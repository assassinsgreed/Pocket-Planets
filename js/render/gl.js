// PS1-style planet renderer: one shared WebGL1 context drawing into a tiny canvas.
// Low-poly sphere, vertex snapping (wobble), affine texture mapping (warp), Gouraud
// lighting with a hard-ish terminator, and ordered dithering to a reduced palette.
import { bodyScale, buildTextures, hex } from './texture.js';
import { propModels, propColor, propOutline, hasProps, isSplit, crackNormal, SPLIT_GAP } from './features.js';
import { hasShape, shapeModel, shapePose } from './shapes.js';

const VS = `
attribute vec3 aPos;
attribute vec2 aUv;
attribute vec3 aNrm;
uniform mat4 uMVP;
uniform mat3 uRot;
uniform float uSnap;
uniform vec3 uLight;
varying vec3 vUvW;
varying float vLight;
varying float vRim;
varying float vFace;
varying vec3 vObj;
void main() {
  vObj = aPos;
  vec4 clip = uMVP * vec4(aPos, 1.0);
  vec2 ndc = clip.xy / clip.w;
  ndc = floor(ndc * uSnap + 0.5) / uSnap;          // vertex snapping: the PS1 wobble
  clip.xy = ndc * clip.w;
  vec3 n = normalize(uRot * aPos);
  vLight = dot(n, uLight);
  vRim = 1.0 - abs(n.z);
  vFace = dot(normalize(uRot * aNrm), uLight);     // a prop face's own normal
  vUvW = vec3(aUv * clip.w, clip.w);                // affine texture mapping trick
  gl_Position = clip;
}`;

const FS = `
precision mediump float;
uniform sampler2D uTex;
uniform float uMode;
uniform vec3 uColor;
uniform float uLevels;
uniform float uAlpha;
uniform vec4 uClip;
varying vec3 vObj;
varying vec3 vUvW;
varying float vLight;
varying float vRim;
varying float vFace;
float b2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return b2(0.5 * a) * 0.25 + b2(a); }
void main() {
  if (uClip.w != 0.0 && dot(vObj, uClip.xyz) * uClip.w < 0.0) discard;   // one half of a split planet
  vec2 uv = vUvW.xy / vUvW.z;
  float lit = clamp(smoothstep(-0.08, 0.22, vLight) * 0.92 + 0.08, 0.0, 1.0);
  vec3 col; float a = 1.0;
  if (uMode < 0.5) {                     // surface
    vec4 t = texture2D(uTex, uv);
    col = t.rgb * max(lit, t.a * 1.1);
  } else if (uMode < 1.5) {              // clouds
    vec4 t = texture2D(uTex, uv);
    col = t.rgb * (lit * 0.95 + 0.05); a = t.a;
  } else if (uMode < 2.5) {              // atmosphere rim (additive)
    float r = smoothstep(0.2, 0.95, vRim) * 1.25;
    col = uColor * r * (0.4 + 0.6 * smoothstep(-0.4, 0.4, vLight));
  } else if (uMode < 3.5) {              // rings: radius in uv.x
    float r = uv.x;
    float band = step(0.35, fract(r * 6.0 + sin(r * 31.0) * 0.25)) * (0.55 + 0.45 * fract(sin(floor(r * 6.0) * 12.9898) * 43758.5));
    col = uColor * (0.55 + 0.45 * lit); a = band * 0.85 * uAlpha;
  } else if (uMode < 4.5) {              // moons: flat colour
    col = uColor * lit;
  } else if (uMode < 5.5) {              // prop outlines: unlit
    col = uColor;
  } else if (uMode < 6.5) {              // props: day side by position, facets by face normal
    col = uColor * lit * (0.45 + 0.55 * clamp(vFace * 0.5 + 0.5, 0.0, 1.0));
  } else {                               // shapes: lit by the face toward you, either side
    float face = gl_FrontFacing ? vFace : -vFace;
    float fl = clamp(smoothstep(-0.3, 0.4, face) * 0.85 + 0.15, 0.0, 1.0);
    if (uMode < 7.5) { vec4 t = texture2D(uTex, uv); col = t.rgb * max(fl, t.a * 1.1); }
    else col = uColor * fl;
  }
  // ordered dither + colour quantisation
  float d = bayer4(gl_FragCoord.xy) - 0.5;
  col = floor(col * uLevels + 0.5 + d) / uLevels;
  gl_FragColor = vec4(col, a);
}`;

// ── tiny matrix helpers (column-major) ─────────────────────────────────────
const m4 = {
  mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s;
    }
    return o;
  },
  persp(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
    return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
  },
  trans(x, y, z) { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); },
  scale(s) { return new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1]); },
  rotY(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); },
  rotX(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); },
  rotZ(a) { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
  // Columns x, y, z (scaled axes) and translation t.
  cols(x, y, z, t) { return new Float32Array([...x, 0, ...y, 0, ...z, 0, ...t, 1]); },
  mat3(m) { return new Float32Array([m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]]); },
};

function sphereMesh(lon, lat) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= lat; i++) {
    const v = i / lat, phi = (v - 0.5) * Math.PI;
    for (let j = 0; j <= lon; j++) {
      const u = j / lon, th = u * Math.PI * 2;
      pos.push(Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th));
      uv.push(u, v);
    }
  }
  for (let i = 0; i < lat; i++) for (let j = 0; j < lon; j++) {
    const a = i * (lon + 1) + j, b = a + lon + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  return { pos: new Float32Array(pos), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
}

function ringMesh(seg, inner, outer) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    pos.push(c * inner, 0, s * inner, c * outer, 0, s * outer);
    uv.push(0, 0, 1, 0);
  }
  for (let i = 0; i < seg; i++) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  return { pos: new Float32Array(pos), uv: new Float32Array(uv), idx: new Uint16Array(idx) };
}

// Shapes reach SHAPE_EXTENT (1.15) where a sphere reaches 1, so they are drawn a little smaller.
const SHAPE_SCALE = 0.92;
// From the camera (4.4 away, half-angle 0.35) a ball of radius ~1.5 about the centre stays in
// frame however the system is turned or dragged; FRAME leaves a little room for vertex snapping.
const FRAME = 1.45;
const moonOrbit = i => 1.5 + i * 0.17;
const moonSize = i => 0.13 + 0.04 * ((i * 7) % 3);
// How far the outermost moon reaches (orbit, its bob of 0.25, its own radius), before sysScale.
const moonReach = n => { let r = 0; for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(moonOrbit(i), 0.25) + moonSize(i)); return r; };
const LIGHT = (() => { const v = [-0.62, 0.38, 0.68]; const l = Math.hypot(...v); return v.map(x => x / l); })();
// Tidally locked worlds are lit from the side, like a half moon, with their day side (u = 0)
// turned to the light and no spin: day, twilight band and night are all in view.
const SIDE_LIGHT = (() => { const v = [-0.95, 0.15, 0.3]; const l = Math.hypot(...v); return v.map(x => x / l); })();
const LOCKED_FACE = Math.atan2(-SIDE_LIGHT[2], SIDE_LIGHT[0]);

export function createGLRenderer(size = 128) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const gl = canvas.getContext('webgl', { antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false, alpha: true });
  if (!gl) return null;

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  const loc = n => gl.getUniformLocation(prog, n);
  const U = { mvp: loc('uMVP'), rot: loc('uRot'), snap: loc('uSnap'), light: loc('uLight'), tex: loc('uTex'), mode: loc('uMode'), color: loc('uColor'), levels: loc('uLevels'), alpha: loc('uAlpha'), clip: loc('uClip') };
  const aPos = gl.getAttribLocation(prog, 'aPos'), aUv = gl.getAttribLocation(prog, 'aUv'), aNrm = gl.getAttribLocation(prog, 'aNrm');

  const upload = m => {
    const b = { n: m.idx.length };
    b.pos = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.bufferData(gl.ARRAY_BUFFER, m.pos, gl.STATIC_DRAW);
    b.uv = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b.uv); gl.bufferData(gl.ARRAY_BUFFER, m.uv, gl.STATIC_DRAW);
    b.idx = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.idx, gl.STATIC_DRAW);
    return b;
  };
  const SPHERE = upload(sphereMesh(14, 9));
  const MOON = upload(sphereMesh(7, 5));
  const RING = upload(ringMesh(28, 1.35, 2.05));
  // Prop triangles change every frame: positions and face normals, refilled per draw.
  const PROP = { pos: gl.createBuffer(), nrm: gl.createBuffer(), uv: gl.createBuffer() };

  const bind = b => {
    gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(aNrm); gl.vertexAttribPointer(aNrm, 3, gl.FLOAT, false, 0, 0);   // a sphere's normal is its position
    gl.bindBuffer(gl.ARRAY_BUFFER, b.uv); gl.enableVertexAttribArray(aUv); gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.idx);
  };
  // Draws a list of { a, b, c, n } triangles.
  const drawTris = tris => {
    const pos = new Float32Array(tris.length * 9), nrm = new Float32Array(tris.length * 9);
    tris.forEach(({ a, b, c, n }, i) => {
      pos.set(a, i * 9); pos.set(b, i * 9 + 3); pos.set(c, i * 9 + 6);
      nrm.set(n, i * 9); nrm.set(n, i * 9 + 3); nrm.set(n, i * 9 + 6);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, PROP.pos); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, PROP.nrm); gl.bufferData(gl.ARRAY_BUFFER, nrm, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aNrm); gl.vertexAttribPointer(aNrm, 3, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(aUv);
    gl.drawArrays(gl.TRIANGLES, 0, tris.length * 3);
  };
  // Draws a shape's textured { a, b, c, n, uv } triangles.
  const drawTexTris = tris => {
    const uv = new Float32Array(tris.length * 6);
    tris.forEach((tr, i) => { uv.set(tr.uv[0], i * 6); uv.set(tr.uv[1], i * 6 + 2); uv.set(tr.uv[2], i * 6 + 4); });
    gl.bindBuffer(gl.ARRAY_BUFFER, PROP.uv); gl.bufferData(gl.ARRAY_BUFFER, uv, gl.DYNAMIC_DRAW);
    const pos = new Float32Array(tris.length * 9), nrm = new Float32Array(tris.length * 9);
    tris.forEach(({ a, b, c, n }, i) => {
      pos.set(a, i * 9); pos.set(b, i * 9 + 3); pos.set(c, i * 9 + 6);
      nrm.set(n, i * 9); nrm.set(n, i * 9 + 3); nrm.set(n, i * 9 + 6);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, PROP.pos); gl.bufferData(gl.ARRAY_BUFFER, pos, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aPos); gl.vertexAttribPointer(aPos, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, PROP.nrm); gl.bufferData(gl.ARRAY_BUFFER, nrm, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aNrm); gl.vertexAttribPointer(aNrm, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ARRAY_BUFFER, PROP.uv);
    gl.enableVertexAttribArray(aUv); gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, tris.length * 3);
  };
  const makeTex = img => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, img.width, img.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(img.data.buffer));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  };

  const cache = new Map();
  const prepare = (planet, revealed) => {
    const ck = `${planet.key}|${revealed ? 1 : 0}`;
    let p = cache.get(ck);
    if (p) return p;
    const v = planet.visual;
    const tx = buildTextures(v, revealed);
    const h = v.seed >>> 0;
    p = {
      surface: makeTex(tx.surface),
      clouds: tx.clouds ? makeTex(tx.clouds) : null,
      atmo: v.atmo ? hex(v.atmo).map(c => c / 255) : null,
      rings: v.rings ? hex(v.rings).map(c => c / 255) : null,
      moons: Math.min(v.moons || 0, 4),
      moonColor: hex(v.moonColor || '#b8b0a8').map(c => c / 255),
      tilt: ((h % 1000) / 1000 - 0.5) * 0.7,
      ringTilt: 0.35 + ((h >>> 10) % 100) / 400,
      light: v.locked ? SIDE_LIGHT : LIGHT,
      phase: v.locked ? LOCKED_FACE : (h % 6283) / 1000,
      spin: v.locked ? 0 : v.spin || 0.2,
      body: bodyScale(v),
      props: hasProps(v),
      propColor: propColor(v),
      propOutline: propOutline(v),
      split: isSplit(v, revealed) ? crackNormal(v) : null,
      shape: hasShape(v),
    };
    cache.set(ck, p);
    if (cache.size > 40) { const first = cache.keys().next().value; const old = cache.get(first); gl.deleteTexture(old.surface); if (old.clouds) gl.deleteTexture(old.clouds); cache.delete(first); }
    return p;
  };

  const proj = m4.persp(0.7, 1, 0.1, 20);
  const view = m4.trans(0, 0, -4.4);
  const PV = m4.mul(proj, view);

  // turn: { yaw, pitch } from dragging the planet, turning everything about the screen's axes
  // while the light stays where it is.
  function draw(planet, t, revealed = false, turn = null) {
    const p = prepare(planet, revealed);
    const D = turn && (turn.yaw || turn.pitch) ? m4.mul(m4.rotX(turn.pitch), m4.rotY(turn.yaw)) : null;
    gl.viewport(0, 0, size, size);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.uniform1f(U.snap, size / 5);
    gl.uniform3fv(U.light, p.light);
    gl.uniform1f(U.levels, 22);
    gl.uniform1f(U.alpha, 1);
    gl.uniform4f(U.clip, 0, 0, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(U.tex, 0);

    // Shrink the whole system until its outermost moon stays in frame (else moons orbit off the canvas).
    const sysScale = p.shape ? SHAPE_SCALE : Math.min(p.rings ? 0.68 : p.moons ? 0.82 : 0.95, p.props || p.split ? 0.85 : 1, p.moons ? FRAME / moonReach(p.moons) : 1);
    const tiltM = m4.mul(m4.rotZ(p.tilt), m4.rotX(0.18));
    const spinA = p.phase + t * p.spin;
    // Planet space: everything that turns with the surface (props, a split's halves).
    const local = (extraSpin = 0, shift = null) => {
      let M = m4.mul(m4.scale(sysScale), m4.mul(tiltM, m4.rotY(spinA + extraSpin)));
      if (shift) M = m4.mul(M, m4.trans(shift[0] * p.body, shift[1] * p.body, shift[2] * p.body));
      return M;
    };
    const model = (s, extraSpin = 0, shift = null) => m4.mul(local(extraSpin, shift), m4.scale(s * p.body));
    const setModel = M => { if (D) M = m4.mul(D, M); gl.uniformMatrix4fv(U.mvp, false, m4.mul(PV, M)); gl.uniformMatrix3fv(U.rot, false, m4.mat3(M)); };
    // A split planet is drawn as two clipped halves pushed apart along the crack.
    const halves = p.split ? [1, -1].map(side => ({ side, shift: p.split.map(c => c * side * SPLIT_GAP) })) : [{ side: 0, shift: null }];
    const eachHalf = fn => {
      for (const { side, shift } of halves) {
        gl.uniform4f(U.clip, p.split ? p.split[0] : 0, p.split ? p.split[1] : 0, p.split ? p.split[2] : 0, side);
        fn(shift);
      }
      gl.uniform4f(U.clip, 0, 0, 0, 0);
    };

    // An abstract world: its own triangles, seen from either side, and nothing else.
    if (p.shape) {
      gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true);
      const m = shapeModel(planet.visual, t);
      // The same pose the software renderer uses (some shapes rock rather than spin).
      const pose = shapePose(planet.visual, t);
      setModel(m4.mul(m4.scale(sysScale), m4.mul(m4.mul(m4.rotZ(pose.tilt), m4.rotX(0.18)), m4.mul(m4.rotY(pose.spin), m4.scale(p.body)))));
      gl.bindTexture(gl.TEXTURE_2D, p.surface);
      gl.uniform1f(U.mode, 7);
      drawTexTris(m.tex);
      const groups = new Map();
      for (const tr of m.flat) { const k = `${tr.color}|${tr.glow ? 1 : 0}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(tr); }
      for (const tris of groups.values()) {
        gl.uniform1f(U.mode, tris[0].glow ? 5 : 8);
        gl.uniform3fv(U.color, tris[0].color);
        drawTris(tris);
      }
      gl.enable(gl.CULL_FACE);
      return canvas;
    }

    // planet (no back-face culling when split, so the inside of each half shows)
    gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.depthMask(true);
    if (p.split) gl.disable(gl.CULL_FACE);
    bind(SPHERE);
    gl.bindTexture(gl.TEXTURE_2D, p.surface);
    gl.uniform1f(U.mode, 0);
    eachHalf(shift => { setModel(model(1, 0, shift)); gl.drawElements(gl.TRIANGLES, SPHERE.n, gl.UNSIGNED_SHORT, 0); });
    gl.enable(gl.CULL_FACE);

    // story props: low-poly models standing on the surface, snapped more finely so thin legs survive
    if (p.props) {
      gl.disable(gl.CULL_FACE);
      gl.uniform1f(U.snap, size / 2);
      setModel(m4.mul(local(), m4.scale(p.body)));
      const models = propModels(planet.visual, t, revealed);
      // Outlines first, without writing depth, so every body then draws over them.
      gl.depthMask(false);
      gl.uniform1f(U.mode, 5);
      gl.uniform3fv(U.color, p.propOutline);
      drawTris(models.flatMap(m => m.outline));
      gl.depthMask(true);
      gl.uniform1f(U.mode, 6);
      gl.uniform3fv(U.color, p.propColor);
      drawTris(models.flatMap(m => m.tris));
      gl.uniform1f(U.snap, size / 5);
      gl.enable(gl.CULL_FACE);
    }

    // moons
    if (p.moons) {
      bind(MOON);
      gl.uniform1f(U.mode, 4);
      gl.uniform3fv(U.color, p.moonColor);
      for (let i = 0; i < p.moons; i++) {
        const a = p.phase * (i + 1) + t * (0.35 + i * 0.12) + i * 2.1;
        const r = moonOrbit(i);
        const M = m4.mul(m4.scale(sysScale), m4.mul(tiltM, m4.mul(m4.trans(Math.cos(a) * r, Math.sin(a * 0.7) * 0.25, Math.sin(a) * r), m4.scale(moonSize(i)))));
        setModel(M);
        gl.drawElements(gl.TRIANGLES, MOON.n, gl.UNSIGNED_SHORT, 0);
      }
    }

    // clouds
    if (p.clouds) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      bind(SPHERE);
      gl.bindTexture(gl.TEXTURE_2D, p.clouds);
      gl.uniform1f(U.mode, 1);
      // Split clouds stop drifting, so each half's clouds stay on its own half.
      eachHalf(shift => { setModel(model(1.035, p.split ? 0 : t * p.spin * 0.35, shift)); gl.drawElements(gl.TRIANGLES, SPHERE.n, gl.UNSIGNED_SHORT, 0); });
    }

    // rings
    if (p.rings) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
      bind(RING);
      gl.uniform1f(U.mode, 3);
      gl.uniform3fv(U.color, p.rings);
      const M = m4.mul(m4.scale(sysScale), m4.mul(m4.rotZ(p.tilt), m4.rotX(p.ringTilt)));
      setModel(M);
      gl.drawElements(gl.TRIANGLES, RING.n, gl.UNSIGNED_SHORT, 0);
      gl.enable(gl.CULL_FACE);
    }

    // atmosphere rim
    if (p.atmo && !p.split) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      bind(SPHERE);
      gl.uniform1f(U.mode, 2);
      gl.uniform3fv(U.color, p.atmo);
      setModel(model(1.1));
      gl.drawElements(gl.TRIANGLES, SPHERE.n, gl.UNSIGNED_SHORT, 0);
    }
    gl.depthMask(true);
    return canvas;
  }

  return { draw, canvas, gl };
}
