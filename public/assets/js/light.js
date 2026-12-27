/**
 * The three-light set. White solids float over a white floor and are lit by a red, a green
 * and a blue lamp. Where one lamp is blocked the floor shows the other two mixed, so every
 * object throws three coloured shadows. The visitor moves the lamps with the pointer; as the
 * page scrolls the lamps line up and the colours close into one.
 *
 * Items are { shape, at: [x, y, height], turn: [x, y, z in degrees], size } with an optional `tall`
 * position for narrow screens. The compositions live in sets.js.
 *
 * A scene that moves its own parts (the padlock in lock.js) passes `pose` instead: a function that
 * returns one matrix per item, or null to leave an item out. `tone: 1` paints an item in ink.
 */
const RAD = Math.PI / 180;
const VS_SOLID = `attribute vec3 p;attribute vec3 n;uniform mat4 vp;uniform mat4 m;varying vec3 N;varying vec3 W;
void main(){vec4 w=m*vec4(p,1.);W=w.xyz;N=mat3(m[0].xyz,m[1].xyz,m[2].xyz)*n;gl_Position=vp*w;}`;
const VS_SHADOW = `attribute vec3 p;uniform mat4 vp;uniform mat4 m;uniform vec3 lamp;
void main(){vec4 w=m*vec4(p,1.);w.xyz-=lamp*(w.z/lamp.z);gl_Position=vp*w;}`;
const VS_QUAD = `attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
// The eight corners of the colour cube, set to the brand palette. White stays white.
const MIX = `vec3 ink(vec3 c){c=clamp(c,0.,1.);vec3 d=1.-c;
return d.r*d.g*d.b*vec3(.09,.075,.16)+c.r*c.g*c.b*vec3(1.)
+d.r*c.g*c.b*vec3(.071,.722,1.)+c.r*d.g*c.b*vec3(1.,.247,.592)+c.r*c.g*d.b*vec3(1.,.788,.075)
+c.r*d.g*d.b*vec3(1.,.353,.169)+d.r*c.g*d.b*vec3(.071,.718,.416)+d.r*d.g*c.b*vec3(.29,.227,1.);}`;
const FS_SOLID = `precision mediump float;varying vec3 N;varying vec3 W;uniform mat3 lamps;uniform vec3 eye;uniform float tone;${MIX}
void main(){vec3 n=normalize(N);vec3 v=normalize(eye-W);
vec3 l=max(n*lamps,0.);vec3 c=.52+l*.63;
vec3 h0=normalize(lamps[0]+v),h1=normalize(lamps[1]+v),h2=normalize(lamps[2]+v);
vec3 s=pow(max(vec3(dot(n,h0),dot(n,h1),dot(n,h2)),0.),vec3(42.))*.16;
float rim=pow(1.-max(dot(n,v),0.),2.5);
vec3 o=ink(min(c,.975)+s);o=mix(o,o*vec3(.78,.8,.86),rim*.55);o=mix(o,vec3(.051,.043,.086),tone);gl_FragColor=vec4(o,1.);}`;
const FS_BLACK = 'precision mediump float;void main(){gl_FragColor=vec4(0.);}';
const FS_BLUR = `precision mediump float;varying vec2 uv;uniform sampler2D t;uniform vec2 d;
void main(){vec3 c=texture2D(t,uv).rgb*.1964;
c+=(texture2D(t,uv+d*1.411).rgb+texture2D(t,uv-d*1.411).rgb)*.2969;
c+=(texture2D(t,uv+d*3.294).rgb+texture2D(t,uv-d*3.294).rgb)*.0945;
c+=(texture2D(t,uv+d*5.176).rgb+texture2D(t,uv-d*5.176).rgb)*.0104;gl_FragColor=vec4(c,1.);}`;
const FS_FLOOR = `precision mediump float;varying vec2 uv;uniform sampler2D t;${MIX}
void main(){gl_FragColor=vec4(ink(texture2D(t,uv).rgb),1.);}`;

export const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Where a point on the screen (-1 to 1 each way) lies at height h above the floor. */
function reach(eye, target, fov, aspect, sx, sy, h) {
  const z = norm(eye.map((e, i) => e - target[i])); const x = norm(cross([0, 1, 0], z)); const y = cross(z, x); const k = Math.tan(fov * RAD / 2);
  const d = z.map((v, i) => -v + x[i] * sx * k * aspect + y[i] * sy * k); const far = (h - eye[2]) / d[2];
  return [eye[0] + d[0] * far, eye[1] + d[1] * far, h];
}
function view(eye, target, fov, aspect) {
  const z = norm(eye.map((e, i) => e - target[i])); const x = norm(cross([0, 1, 0], z)); const y = cross(z, x);
  const f = 1 / Math.tan(fov * RAD / 2); const n = 1; const far = 60;
  const P = [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + n) / (n - far), -1, 0, 0, 2 * far * n / (n - far), 0];
  const V = [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, eye), -dot(y, eye), -dot(z, eye), 1];
  return mul(P, V);
}
export function place([x, y, z], [rx, ry, rz], s) {
  const [cx, sx, cy, sy, cz, sz] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)];
  return new Float32Array([cy * cz * s, cy * sz * s, -sy * s, 0, (sx * sy * cz - cx * sz) * s, (sx * sy * sz + cx * cz) * s, sx * cy * s, 0, (cx * sy * cz + sx * sz) * s, (cx * sy * sz - sx * cz) * s, cx * cy * s, 0, x, y, z, 1]);
}

const meshes = new Map();
export function loadShapes(url) {
  if (!meshes.has(url)) {
    meshes.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error('shapes'); return r.arrayBuffer(); }).then((buf) => {
      const len = new DataView(buf).getUint32(0, true);
      return { table: JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, len)).trim()), buf, base: 4 + len };
    }));
  }
  return meshes.get(url);
}

export async function lightSet(canvas, options) {
  const { items, shapes, lens = 19, eye = [0, -2.6, 14.5], look = [0, -0.1, 0.3], azimuth = 118, elevation = 50, spread = 27 } = options;
  const gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power', preserveDrawingBuffer: Boolean(options.keep), failIfMajorPerformanceCaveat: !options.anyway });
  if (!gl) return null;
  // A browser drawing 3D on the processor would stutter: it gets the still picture instead.
  const info = !options.anyway && gl.getExtension('WEBGL_debug_renderer_info');
  if (info && /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))) { gl.getExtension('WEBGL_lose_context')?.loseContext(); return null; }
  const data = await loadShapes(shapes);
  const program = (vs, fs) => {
    const pr = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([type, src]) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(pr, s); });
    gl.bindAttribLocation(pr, 0, 'p'); gl.bindAttribLocation(pr, 1, 'n'); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
    const u = {}; const count = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) { const info = gl.getActiveUniform(pr, i); u[info.name] = gl.getUniformLocation(pr, info.name); }
    return { pr, u };
  };
  const solid = program(VS_SOLID, FS_SOLID); const shade = program(VS_SHADOW, FS_BLACK);
  const blur = program(VS_QUAD, FS_BLUR); const ground = program(VS_QUAD, FS_FLOOR);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const used = {};
  items.forEach(({ shape }) => {
    if (used[shape]) return;
    const [voff, vcount, ioff, icount] = data.table[shape];
    const v = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, v); gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(data.buf, data.base + voff, vcount * 12), gl.STATIC_DRAW);
    const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(data.buf, data.base + ioff, icount * 2), gl.STATIC_DRAW);
    used[shape] = { v, i, icount };
  });
  const target = () => { const tex = gl.createTexture(); const fb = gl.createFramebuffer(); return { tex, fb }; };
  const A = target(); const B = target(); let W = 0; let H = 0; let sw = 0; let sh = 0;
  function resize() {
    const box = canvas.getBoundingClientRect(); const dpr = Math.min(window.devicePixelRatio || 1, options.maxDpr || 2);
    const w = Math.max(2, Math.round(box.width * dpr)); const h = Math.max(2, Math.round(box.height * dpr));
    if (w === W && h === H) return; W = w; H = h; canvas.width = w; canvas.height = h; sw = Math.max(2, Math.round(w / 2)); sh = Math.max(2, Math.round(h / 2));
    [A, B].forEach(({ tex, fb }) => {
      gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, sw, sh, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, val]) => gl.texParameteri(gl.TEXTURE_2D, k, val));
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    });
  }
  const mesh = (m, normals) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.SHORT, false, 12, 0);
    if (normals) { gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 12, 6); } else gl.disableVertexAttribArray(1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
  };
  const full = () => { gl.disableVertexAttribArray(1); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  const ease = (p) => 1 - Math.pow(1 - Math.min(Math.max(p, 0), 1), 4);
  /** Draws the set. t: seconds, px/py: pointer from -1 to 1, line: 0 (lamps apart) to 1 (lamps in line). */
  function draw({ t = 0, px = 0, py = 0, line = 0, intro = 1, spin = 0, part = 0, pose } = {}) {
    resize();
    const aspect = W / H; // `beside`: the set stands next to the words. Otherwise it sits under them, in its narrow arrangement.
    const besideWords = options.beside ? options.beside() : aspect > 1.25; const wide = besideWords ? 1 : 0;
    const fit = options.fit ? options.fit(besideWords) : { eye, look, lens };
    const E = fit.eye || eye; const vp = view(E, fit.look || look, fit.lens || lens, aspect);
    const open = ease(intro); const fan = (spread + part + 7 * Math.sin(t * 0.5) + (1 - open) * 46) * (1 - line);
    const lamps = [-1, 0, 1].map((k) => {
      const az = (azimuth + spin + k * fan + px * 42 + 9 * Math.sin(t * 0.37 + 1)) * RAD; const el = (elevation + py * 15 + 3 * Math.cos(t * 0.41)) * RAD;
      return [Math.cos(az) * Math.cos(el), Math.sin(az) * Math.cos(el), Math.sin(el)];
    });
    const models = pose ? pose((sx, sy, h) => reach(E, fit.look || look, fit.lens || lens, aspect, sx, sy, h), lamps) : items.map((it, i) => {
      const a = it.tall || it.at; const at = it.at.map((v, k) => a[k] + (v - a[k]) * wide); const ph = i * 1.13; const turn = it.turn || [0, 0, 0];
      const rise = ease(intro * 1.5 - i * 0.07); const S = (it.size || 1) * (it.tallSize ? it.tallSize + (1 - it.tallSize) * wide : 1);
      return place([at[0], at[1] + 0.05 * Math.sin(t * 0.8 + ph), Math.max(at[2] * rise + 0.13 * Math.sin(t * 0.9 + ph) * rise, 0.16)],
        [(turn[0] + 5 * Math.sin(t * 0.7 + ph) - py * 9) * RAD, (turn[1] + 6 * Math.cos(t * 0.6 + ph) + px * 11) * RAD, (turn[2] + 3 * Math.sin(t * 0.5 + ph)) * RAD], S / 8000);
    });
    gl.disable(gl.CULL_FACE); gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, A.fb); gl.viewport(0, 0, sw, sh); gl.colorMask(true, true, true, true); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(shade.pr); gl.uniformMatrix4fv(shade.u.vp, false, vp);
    lamps.forEach((L, k) => {
      gl.colorMask(k === 0, k === 1, k === 2, false); gl.uniform3fv(shade.u.lamp, L);
      models.forEach((M, i) => { if (!M || items[i].tone) return; const m = used[items[i].shape]; mesh(m, false); gl.uniformMatrix4fv(shade.u.m, false, M); gl.drawElements(gl.TRIANGLES, m.icount, gl.UNSIGNED_SHORT, 0); });
    });
    gl.colorMask(true, true, true, true); gl.useProgram(blur.pr); gl.uniform1i(blur.u.t, 0); gl.activeTexture(gl.TEXTURE0);
    const r = Math.max(sh / 620, 0.5) * (options.soft || 1);
    for (let i = 0; i < 2; i++) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, B.fb); gl.bindTexture(gl.TEXTURE_2D, A.tex); gl.uniform2f(blur.u.d, r * (1 + i) / sw, 0); full();
      gl.bindFramebuffer(gl.FRAMEBUFFER, A.fb); gl.bindTexture(gl.TEXTURE_2D, B.tex); gl.uniform2f(blur.u.d, 0, r * (1 + i) / sh); full();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(ground.pr); gl.uniform1i(ground.u.t, 0); gl.bindTexture(gl.TEXTURE_2D, A.tex); full();
    gl.enable(gl.DEPTH_TEST); gl.useProgram(solid.pr); gl.uniformMatrix4fv(solid.u.vp, false, vp); gl.uniform3fv(solid.u.eye, E);
    gl.uniformMatrix3fv(solid.u.lamps, false, new Float32Array(lamps.flat()));
    models.forEach((M, i) => { if (!M) return; const m = used[items[i].shape]; mesh(m, true); gl.uniform1f(solid.u.tone, items[i].tone || 0); gl.uniformMatrix4fv(solid.u.m, false, M); gl.drawElements(gl.TRIANGLES, m.icount, gl.UNSIGNED_SHORT, 0); });
    return lamps;
  }
  return { draw, sharpness: (dpr) => { options.maxDpr = dpr; } };
}
