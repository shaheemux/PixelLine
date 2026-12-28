// A small WebGL runner. It takes a canvas, sends it through one or more shaders and gives a canvas back.
// The canvas it returns is reused, so draw it somewhere straight away.
let gl, cv, progs = new Map(), quad, failed = false;
const VS = '#version 300 es\nin vec2 q;out vec2 v;void main(){v=q*.5+.5;gl_Position=vec4(q,0,1);}';
const HEAD = `#version 300 es
precision highp float;precision highp sampler3D;in vec2 v;out vec4 o;
uniform sampler2D t,t0,t1;uniform sampler3D t3;uniform vec2 sz,sz0,os;uniform vec4 a,b,c,d;uniform mat3 m;
vec4 S(vec2 p){return texture(t,p/sz);} vec4 S0(vec2 p){return texture(t0,p/sz0);}
vec3 U(vec4 p){return p.a>0.?p.rgb/p.a:p.rgb;} float L(vec3 x){return dot(x,vec3(.299,.587,.114));}
float H(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+vec2(1,1)),f.x),f.y);}
float F(vec2 p){float s=0.,k=.5;for(int i=0;i<6;i++){s+=k*N(p);p=p*2.03+17.;k*=.5;}return s;}
`;
function start() {
  if (gl || failed) return gl; cv = document.createElement('canvas');
  gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true, antialias: false }); if (!gl) { failed = true; return null; }
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); gl = null; progs = new Map(); });
  quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  return gl;
}
export const hasGl = () => !!start();
export const maxSide = () => (start() ? Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 16384) : 8192);
function prog(body) {
  if (progs.has(body)) return progs.get(body); const p = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, HEAD + body]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(`${gl.getShaderInfoLog(h)}\n${body}`); gl.attachShader(p, h); }
  gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (const n of ['t', 't0', 't1', 't3', 'sz', 'sz0', 'os', 'a', 'b', 'c', 'd', 'm']) u[n] = gl.getUniformLocation(p, n); progs.set(body, { p, u }); return progs.get(body);
}
const tex = (kind = 0, near) => { const t = gl.createTexture(), T = kind ? gl.TEXTURE_3D : gl.TEXTURE_2D; gl.bindTexture(T, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, near ? gl.NEAREST : gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(T, k, v); if (kind) gl.texParameteri(T, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE); return t; };
// steps: [{ f: shader, a, b, c, d, m, k: size of the result compared to the source }]
// more: { one: {data,n} 256 wide table, cube: {data,n}, field: {w,h,data} float pairs, img: canvas }
export function run(src, steps, more = {}, W = src.width, H = src.height) {
  if (!start()) return null; const made = [], keep = (x) => { made.push(x); return x; };
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const t0 = keep(tex()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  let t1 = null, t3 = null; gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  if (more.one) { t1 = keep(tex(0, true)); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 256, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, more.one); }
  if (more.cube) { t3 = keep(tex(1)); gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA8, more.cube.n, more.cube.n, more.cube.n, 0, gl.RGBA, gl.UNSIGNED_BYTE, more.cube.data); }
  if (more.field) { t1 = keep(tex()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, more.field.w, more.field.h, 0, gl.RG, gl.FLOAT, more.field.data); }
  if (more.img) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); t1 = keep(tex()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, more.img); }
  if (cv.width !== W) cv.width = W; if (cv.height !== H) cv.height = H;
  let from = t0, fw = src.width, fh = src.height; const fbs = [];
  steps.forEach((s, i) => {
    const last = i === steps.length - 1, w = last ? W : Math.max(1, Math.round(src.width * (s.k || 1))), h = last ? H : Math.max(1, Math.round(src.height * (s.k || 1))); let out = null;
    if (last) gl.bindFramebuffer(gl.FRAMEBUFFER, null); else { out = keep(tex()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); const fb = gl.createFramebuffer(); fbs.push(fb); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, out, 0); }
    gl.viewport(0, 0, w, h); const { p, u } = prog(s.f); gl.useProgram(p); gl.disable(gl.BLEND);
    const bind = (n, unit, T, x) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(T, x); gl.uniform1i(u[n], unit); };
    bind('t', 0, gl.TEXTURE_2D, from); bind('t0', 1, gl.TEXTURE_2D, t0); bind('t1', 2, gl.TEXTURE_2D, t1); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_3D, t3); gl.uniform1i(u.t3, 3); gl.activeTexture(gl.TEXTURE0);
    gl.uniform2f(u.sz, fw, fh); gl.uniform2f(u.sz0, src.width, src.height); gl.uniform2f(u.os, w, h); for (const n of ['a', 'b', 'c', 'd']) gl.uniform4f(u[n], ...[...(s[n] || []), 0, 0, 0, 0].slice(0, 4)); if (s.m) gl.uniformMatrix3fv(u.m, false, s.m);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); if (out) { from = out; fw = w; fh = h; }
  });
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); fbs.forEach((f) => gl.deleteFramebuffer(f)); made.forEach((x) => gl.deleteTexture(x)); return cv;
}
