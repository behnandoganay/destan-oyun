// WebGL2 alt katmanı: bağlam, gölgelendirici programları, dokular ve çizim hedefleri.
// Bağlam kaybolursa (telefon arka plana geçince olabilir) her şey aynı adreslerden yeniden kurulur.

export let gl = null;
let tuval = null;
export const yetenek = { yarim: false, enBuyuk: 4096 };
const yenidenKur = new Set();

export function glKur(cv) {
  tuval = cv;
  const o = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' };
  try { gl = cv.getContext('webgl2', o); } catch { gl = null; }
  if (!gl) return false;
  yetenekOku();
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); });
  cv.addEventListener('webglcontextrestored', () => {
    yetenekOku();
    for (const p of programlar) p.kur();
    for (const d of onbellek.values()) { d.hazir = false; d.tex = bosDoku(); d.soz = getir(d); }
    for (const f of yenidenKur) f();
  });
  return true;
}
export const kayipMi = () => !gl || gl.isContextLost();
export const yenidenKurulunca = (f) => { yenidenKur.add(f); };

function yetenekOku() {
  // Yarım duyarlıklı renk hedefi: 1'den parlak ışıklar taşabilsin diye
  yetenek.yarim = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
  yetenek.enBuyuk = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  gl.disable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); // önçarpılı alfa: alfa 0 ise toplamalı ışık
}

// ---------- programlar ----------
const programlar = [];
export function program(vs, fs) {
  const p = { pr: null, u: {} };
  p.kur = () => {
    const sh = (tip, src) => {
      const s = gl.createShader(tip);
      gl.shaderSource(s, `#version 300 es\nprecision highp float;\nprecision highp int;\n${src}`);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(`Gölgelendirici: ${gl.getShaderInfoLog(s)}`);
      return s;
    };
    p.pr = gl.createProgram();
    gl.attachShader(p.pr, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(p.pr, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p.pr);
    if (!gl.getProgramParameter(p.pr, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`Program: ${gl.getProgramInfoLog(p.pr)}`);
    p.u = {};
    const n = gl.getProgramParameter(p.pr, gl.ACTIVE_UNIFORMS) || 0;
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(p.pr, i).name.replace(/\[0\]$/, '');
      p.u[a] = gl.getUniformLocation(p.pr, a);
    }
  };
  p.kur();
  programlar.push(p);
  return p;
}
export function kullan(p) { gl.useProgram(p.pr); return p.u; }

// ---------- dokular ----------
const onbellek = new Map();
function bosDoku() {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  return t;
}

function resim(url) {
  return new Promise((ok, no) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => (im.decode ? im.decode().then(() => ok(im), () => ok(im)) : ok(im));
    im.onerror = () => no(new Error(`Görsel yüklenemedi: ${url}`));
    im.src = url;
  });
}

async function getir(d) {
  try {
    const im = await resim(d.url);
    if (kayipMi() || onbellek.get(d.url) !== d) return d;
    yukleResim(d, im);
  } catch (e) { d.hata = true; console.warn(e.message); }
  return d;
}
function yukleResim(d, im) {
  const { tekrar, mip, onc } = d.sec;
  gl.bindTexture(gl.TEXTURE_2D, d.tex);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, onc);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  d.w = im.naturalWidth || im.width; d.h = im.naturalHeight || im.height;
  suz(tekrar, mip);
  d.hazir = true;
}
function suz(tekrar, mip) {
  if (mip) gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const w = tekrar === 'ayna' ? gl.MIRRORED_REPEAT : tekrar ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, tekrar === 'x' ? gl.CLAMP_TO_EDGE : w);
  if (tekrar === 'x') gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
}

// Adresten doku: hemen döner (1x1 saydam), d.soz yüklenince çözülür.
export function doku(url, { tekrar = false, mip = true, onc = true } = {}) {
  let d = onbellek.get(url);
  if (d) return d;
  d = { url, tex: bosDoku(), w: 1, h: 1, hazir: false, hata: false, sec: { tekrar, mip, onc } };
  onbellek.set(url, d);
  d.soz = getir(d);
  return d;
}
// Listede olmayan dokuları bellekten atar (öneki eşleşenler arasında)
export function dokuTemizle(kalan) {
  for (const [url, d] of onbellek) if (!kalan(url)) { gl.deleteTexture(d.tex); onbellek.delete(url); }
}

// 2B tuvalden doku (kart yüzü gibi); kullanan işi bitince sil() çağırır
export function dokuTuval(cv) {
  const d = { tex: bosDoku(), w: cv.width, h: cv.height, hazir: false, sec: { tekrar: false, mip: true, onc: true } };
  yukleResim(d, cv);
  d.sil = () => gl.deleteTexture(d.tex);
  return d;
}

// Koddan üretilen doku (gürültü gibi)
export function dokuUret(w, h, uret, tekrar = true) {
  const d = { tex: null, w, h, hazir: true };
  const kur = () => {
    d.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, d.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, uret());
    suz(tekrar, true);
  };
  kur(); yenidenKurulunca(kur);
  return d;
}

export function bagla(birim, tex) { gl.activeTexture(gl.TEXTURE0 + birim); gl.bindTexture(gl.TEXTURE_2D, tex); }

// ---------- çizim hedefleri ----------
export function hedef(w, h, yarim = yetenek.yarim) {
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  if (yarim) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
  else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const f = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, f);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  if (yarim && gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) {
    gl.deleteTexture(t); gl.deleteFramebuffer(f); yetenek.yarim = false;
    return hedef(w, h, false);
  }
  return { tex: t, f, w, h };
}
export function hedefSil(h) { if (h) { gl.deleteTexture(h.tex); gl.deleteFramebuffer(h.f); } }
export function cizHedef(h) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, h ? h.f : null);
  gl.viewport(0, 0, h ? h.w : tuval.width, h ? h.h : tuval.height);
}
