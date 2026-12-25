// Sahne motoru: arenalar, canavar kuklaları, ışıklar, parçacıklar, şeritler ve son işlem.
// Dünya eksenleri: x sağ, y yukarı, z izleyiciye doğru. Zemin z azaldıkça hafifçe yükselir.
// Kamera hep -z yönüne bakar; kaydırma ve yakınlaşma ile gerçek derinlik (paralaks) oluşur.
import {
  gl, glKur, kayipMi, program, kullan, doku, dokuUret, bagla, hedef, hedefSil, cizHedef, yenidenKurulunca,
} from './gl.js';
import { kaliteKur } from './kalite.js';
const k = () => S.k(); // oyunun hız ayarı (ui.js bağlar)

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const EGIM = 0.12;
export const yerY = (z) => -EGIM * z;
export const YER = { p: { x: -0.56, z: 0 }, e: { x: 0.88, z: -2.8 } };
const D0 = 5.2, GEN0 = 3.0, BOY0 = 2.3;

export const S = {
  k: () => 1,
  var: false,            // WebGL çalışıyor mu
  t: 0, hiz: 1,          // oyun saati (sn) ve zaman çarpanı (yavaş çekim < 1)
  sade: RM,              // hareket azaltma: sarsıntı ve parlama yok
  arena: null, eskiArena: null, arenaGecis: 1,
  aktor: { p: null, e: null },
  kam: { x: 0, y: 1.7, z: D0, zoom: 1, don: 0, sin: 0, ox: 0, oy: 0, tam: 0 },
  // son işlem: hepsi yumuşakça değiştirilebilir
  son: {
    parlak: 0.9, vin: 0.55, kroma: 0, radyal: 0, isi: 0, bant: 0, karart: 0, gren: 0.035, cizgi: 0, cizgiYon: -1,
    flas: [1, 1, 1, 0], darbe: [1, 1, 1, 0], dx: 0.5, dy: 0.5, doy: 1, kont: 1, kal: [0, 0, 0], kaz: [1, 1, 1], huzme: 0, hx: 0.5, hy: 0.5,
  },
  los: 0,                // arenayı karart (canavarlar aydınlık kalır)
  losRenk: [0.02, 0.02, 0.05],
  arka: null,            // tam ekran çizilen büyülü arka plan {tip, renk1, renk2, oran, hiz}
  ruzgar: 0.25,
  kare: 0, fps: 60, kalite: 2,
  oran: 1,               // bu kare 60 Hz'lik kaç kareye denk (120 Hz ekranda 0.5)
  kat: 0,                // 0 düello, 1 sinema: yalnızca etkin katın parçaları çizilir
  atla: 1,               // ara sahne geçilirken saat bu kadar hızlanır
};

let cv = null, W = 390, H = 780, olc = 2, alan = { x: 0, y: 100, w: 390, h: 360 };
let F = 676, mx = 195, my = 240; // odak uzaklığı (px) ve ufuk noktası
const VP = new Float32Array(16);

// ---------- zaman: bütün efektler oyun saatine bağlıdır ----------
const tweenler = new Set(), bekleyen = new Set();
let doniyor = false, raf = 0, sonT = 0;
const calisiyor = () => S.var && (doniyor || S.elle);

export const E = {
  dz: (t) => t,
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  i: (t) => t * t * t, o: (t) => 1 - (1 - t) ** 3,
  i2: (t) => t * t, o2: (t) => 1 - (1 - t) ** 2,
  o5: (t) => 1 - (1 - t) ** 5, i5: (t) => t ** 5,
  geri: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2,
  zipla: (t) => 1 - Math.cos(t * Math.PI * 4.5) * Math.exp(-t * 6),
  sin: (t) => 0.5 - 0.5 * Math.cos(Math.PI * t),
};
export const bekle = (ms) => (calisiyor()
  ? new Promise((ok) => bekleyen.add({ t: S.t + ms / 1000, ok }))
  : new Promise((r) => setTimeout(r, ms * k())));
// Bir nesnenin sayı (ya da sayı dizisi) alanlarını hedefe götürür. Diziler kopyalanır: paletteki ortak renkler bozulmaz
const kopya = (v) => (Array.isArray(v) ? [...v] : v);
export function tw(o, hedefler, ms, e = 'io') {
  for (const t of tweenler) if (t.o === o) t.l = t.l.filter((x) => !(x.a in hedefler));
  const liste = Object.entries(hedefler);
  if (!calisiyor() || ms <= 0) { for (const [a, b] of liste) o[a] = kopya(b); return ms > 0 ? bekle(ms) : Promise.resolve(); }
  const l = liste.map(([a, b]) => { const dizi = Array.isArray(b) && (o[a] = kopya(o[a] || b)); return { a, b: kopya(b), b0: kopya(o[a]), son: kopya(o[a]), dizi }; });
  return new Promise((ok) => tweenler.add({ o, l, t0: S.t, d: ms / 1000, e: typeof e === 'function' ? e : E[e], ok }));
}
// Geçişin bir değeri bu kareye taşıması. Değeri bu arada başka bir satır yazdıysa son söz onundur ve geçiş o değeri bırakır:
// yoksa sıfırlanan bir bulanıklık, bitmesine birkaç ms kalmış geçişle bir sonraki karede geri gelir ve öyle kalırdı.
function gecisYaz(o, x, v) {
  const { a, b, b0, son, dizi } = x;
  if (!dizi) {
    if (o[a] !== son) return false;
    o[a] = x.son = b0 + (b - b0) * v;
    return true;
  }
  if (o[a] !== dizi) return false;
  for (let i = 0; i < b.length; i++) if (dizi[i] !== son[i]) return false;
  for (let i = 0; i < b.length; i++) dizi[i] = son[i] = b0[i] + (b[i] - b0[i]) * v;
  return true;
}
function tweenGuncelle() {
  for (const t of tweenler) {
    const u = Math.min(1, (S.t - t.t0) / t.d), v = t.e(u);
    for (let i = t.l.length - 1; i >= 0; i--) if (!gecisYaz(t.o, t.l[i], v)) t.l.splice(i, 1);
    if (u >= 1) { tweenler.delete(t); t.ok(); }
  }
  for (const b of bekleyen) if (S.t >= b.t) { bekleyen.delete(b); b.ok(); }
}
// Her karede çağrılan geçici işler: f(yaş, dt) false dönerse biter
const isler = new Set();
export function her(f, sure = Infinity) {
  const o = { f, t0: S.t, sure, kt: S.kat };
  if (S.var) isler.add(o);
  return () => isler.delete(o);
}

// ---------- gölgelendiriciler ----------
const ISIK = `
uniform vec4 uIsikP[6]; uniform vec3 uIsikR[6]; uniform int uIsikN;
vec3 isiklar(vec3 p, vec3 n, float sar){
  vec3 t=vec3(0.);
  for(int i=0;i<uIsikN;i++){ vec3 l=uIsikP[i].xyz-p; float d=length(l); float a=1./(1.+pow(d/uIsikP[i].w,2.)*4.); a*=smoothstep(uIsikP[i].w*4.,0.,d);
    t+=uIsikR[i]*a*max(0.,(dot(n,l/max(d,.001))+sar)/(1.+sar)); }
  return t; }`;

const VS_LEV = `
layout(location=0) in vec2 a;
uniform mat4 uVP; uniform vec3 uKon; uniform vec4 uOlc; uniform vec2 uDon; uniform vec4 uUV; uniform vec4 uSal; uniform float uCevir;
out vec2 vUV; out vec3 vDun; out vec2 vA;
void main(){
  vec2 l=vec2((a.x-uOlc.z)*uOlc.x*uCevir,(uOlc.w-a.y)*uOlc.y); float y=clamp(1.-a.y,0.,1.);
  l.x+=uSal.x*(y*y*sin(uSal.z*1.6+uSal.y)+.35*y*sin(uSal.z*3.7+uSal.y*2.3+a.y*4.));
  l=vec2(uDon.x*l.x-uDon.y*l.y,uDon.y*l.x+uDon.x*l.y);
  vec3 p=uKon+vec3(l,0.); vDun=p; vUV=uUV.xy+a*uUV.zw; vA=a; gl_Position=uVP*vec4(p,1.);
}`;
const FS_LEV = `
in vec2 vUV; in vec3 vDun; in vec2 vA; out vec4 o;
uniform sampler2D uDoku,uGur; uniform vec4 uRenk,uSis; uniform float uEk,uIsikli,uT,uYildiz,uBulan; uniform vec4 uKoz,uKes; uniform vec2 uEkr,uEtek; ${ISIK}
void main(){
  vec4 c=uBulan>0.?textureLod(uDoku,vUV,uBulan):texture(uDoku,vUV);
  if(uEtek.x+uEtek.y>0.){ float n=texture(uGur,vec2(vA.x*.8+vDun.z*.37,vA.y*.5)).r; if(uEtek.x>0.) c*=smoothstep(n*uEtek.x*.55,n*uEtek.x*.55+uEtek.x*.5,1.-vA.y); if(uEtek.y>0.) c*=smoothstep(n*uEtek.y*.7,n*uEtek.y*.7+uEtek.y*.5,min(vA.x,1.-vA.x)+max(0.,vA.y-.55)*uEtek.y*.3); }
  if(uYildiz>0.){ float p=smoothstep(.45,.9,dot(c.rgb,vec3(.33)))*(1.-smoothstep(.3,.5,dot(textureLod(uDoku,vUV,3.5).rgb,vec3(.33)))); float n=texture(uGur,vUV*9.+uT*.021).b; c.rgb*=1.+p*uYildiz*(n*2.4-1.); }
  if(uIsikli>0.) c.rgb+=c.rgb*isiklar(vDun,vec3(0.,0.,1.),.6)*uIsikli+isiklar(vDun,vec3(0.,0.,1.),.6)*c.a*.03*uIsikli;
  c.rgb*=uRenk.rgb; c.rgb=mix(c.rgb,uSis.rgb*c.a,uSis.a);
  if(uKoz.w>0.){ float n=texture(uGur,vA*1.3).r*.75+texture(uGur,vA*4.1).g*.25; float d=n-uKoz.w*1.15+.08; float a=smoothstep(0.,.05,d); c.rgb=c.rgb*a+uKoz.rgb*c.a*a*(1.-smoothstep(.02,.13,d))*2.5; c.a*=a; }
  if(uKes.w!=0.) c*=smoothstep(0.,.006,(dot(gl_FragCoord.xy/uEkr,uKes.xy)-uKes.z)*uKes.w); // ekranı bölen çizginin yalnız bir yanı
  o=vec4(c.rgb,c.a*(1.-uEk))*uRenk.a;
}`;

// Canavar: pinlerle bükülen ızgara + normal haritasıyla yeniden ışıklandırma
const VS_CAN = `
layout(location=0) in vec2 a;
uniform mat4 uVP; uniform vec3 uKon; uniform vec4 uOlc; uniform vec2 uDon; uniform vec2 uEsne; uniform float uCevir,uYansi;
uniform vec4 uPinA[10],uPinB[10],uPinC[10]; uniform vec2 uPinD[10]; uniform int uPinN;
uniform vec4 uGec[14]; uniform float uGecG; uniform int uGecN;
out vec2 vUV; out vec3 vDun; out float vYer;
void main(){
  vec2 q=a;
  for(int i=0;i<uPinN;i++){ vec2 d=a-uPinA[i].xy; vec2 e=d*uPinA[i].zw; float w=exp(-dot(e,e)*1.4);
    vec2 r=a-uPinD[i]; float c=cos(uPinB[i].z),s=sin(uPinB[i].z); vec2 rr=vec2(c*r.x-s*r.y,s*r.x+c*r.y);
    q+=w*((rr-r)+uPinB[i].xy+d*uPinB[i].w+uPinC[i].xy*sin(dot(d,vec2(uPinC[i].z,uPinC[i].z*.6))+uPinC[i].w)); }
  if(uGecG!=0.){ vec2 k=vec2(0.); float n=0.; for(int i=0;i<uGecN;i++){ vec2 d=a-uGec[i].xy; float w=1./(dot(d,d)+.0025); w*=w; k+=w*uGec[i].zw; n+=w; } q+=k/n*uGecG; }
  vec2 l=vec2((q.x-uOlc.z)*uOlc.x*uCevir*uEsne.x,(uOlc.w-q.y)*uOlc.y*uEsne.y);
  l=vec2(uDon.x*l.x-uDon.y*l.y,uDon.y*l.x+uDon.x*l.y); vYer=l.y;
  if(uYansi>0.) l.y=-l.y*uYansi;
  vec3 p=uKon+vec3(l,0.); vDun=p; vUV=a; gl_Position=uVP*vec4(p,1.);
}`;
const FS_CAN = `
in vec2 vUV; in vec3 vDun; in float vYer; out vec4 o;
uniform sampler2D uDoku,uVeri,uGur; uniform float uCevir,uT,uAlfa,uIsi,uYansi,uSil,uDon2,uBulan; uniform vec3 uOrtam; uniform vec4 uFlas,uTon,uKoz,uKenar,uArk; ${ISIK}
void main(){
  vec2 uv=vUV; if(uYansi>0.) uv.x+=sin(vDun.y*26.+uT*2.6)*.008+sin(vDun.y*61.-uT*3.7)*.004;
  vec4 c=uBulan>0.?textureLod(uDoku,uv,uBulan):texture(uDoku,uv); if(c.a<.004) discard;
  vec3 v=texture(uVeri,uv).rgb; vec2 nx=v.xy*2.-1.; vec3 n=vec3(nx.x*uCevir,nx.y,sqrt(max(.05,1.-dot(nx,nx)))); float e=v.z;
  float g=dot(c.rgb,vec3(.3,.59,.11)); vec3 al=c.rgb*.8+g*.25+.06*c.a;
  vec3 b=c.rgb*mix(uOrtam,vec3(1.),e*.7)+al*isiklar(vDun,n,.25);
  b+=c.rgb*e*uIsi;
  // buz tutma, durum renkleri
  if(uDon2>0.){ float f=texture(uGur,uv*3.).g; vec3 bz=vec3(.55,.85,1.)*(g*1.25+.12*c.a)+vec3(.8,.95,1.)*smoothstep(.55,.75,f)*c.a*.35; b=mix(b,bz,uDon2*(.75+.25*f)); }
  b=mix(b,uTon.rgb*(g*1.5+.05*c.a),uTon.a);
  float kn=pow(1.-n.z,2.); b+=uKenar.rgb*uKenar.a*kn*c.a*1.6;
  if(uArk.a>0.){ float ic=textureLod(uDoku,uv,3.6).a; b+=uArk.rgb*uArk.a*(1.-smoothstep(.45,.97,ic))*smoothstep(-.5,.7,n.y)*(.35+1.3*kn)*c.a; } // manzaranın ışığı arkadan kenarlara vurur
  b=mix(b,uFlas.rgb*c.a,uFlas.a); b*=1.-uSil;
  float a=c.a;
  if(uKoz.w>0.){ float m=texture(uGur,uv*1.1).r*.7+texture(uGur,uv*3.7).g*.3; m=mix(m,1.-uv.y,.35); float d=m-uKoz.w*1.2+.1; float y=smoothstep(0.,.04,d); b=b*y+uKoz.rgb*c.a*y*(1.-smoothstep(.01,.12,d))*3.; a*=y; }
  float s=1.; if(uYansi>0.) s=clamp(1.-vYer*.62,0.,1.)*.5;
  o=vec4(b,a)*uAlfa*s;
}`;
const FS_GOLGE = `
in vec2 vUV; in vec3 vDun; in float vYer; out vec4 o; uniform sampler2D uDoku; uniform float uAlfa,uKoyu;
void main(){ float a=textureLod(uDoku,vUV,3.2).a*.6+textureLod(uDoku,vUV,4.5).a*.4; o=vec4(0.,0.,0.,a*uAlfa*uKoyu*clamp(1.15-vYer*.45,0.,1.)); }`;
// Siluetin çevresinde arenanın sis renginde yumuşak hale: canavar kalabalık manzaradan ayrılır
const FS_HALE = `
in vec2 vUV; in vec3 vDun; in float vYer; out vec4 o; uniform sampler2D uDoku; uniform vec4 uHale;
void main(){ float a=textureLod(uDoku,vUV,4.2).a*.5+textureLod(uDoku,vUV,5.4).a*.5; vec2 k=smoothstep(vec2(0.),vec2(.12),vUV)*smoothstep(vec2(0.),vec2(.12),1.-vUV); a=smoothstep(.03,.8,a)*k.x*k.y*smoothstep(-.05,.3,vYer)*uHale.a; o=vec4(uHale.rgb*a,a); }`;
const VS_GOLGE = VS_CAN.replace('vec3 p=uKon+vec3(l,0.);', 'vec3 p=uKon+vec3(l.x+l.y*uYatik.x,EG*l.y*uYatik.y+.004,-l.y*uYatik.y);')
  .replace('uniform float uCevir,uYansi;', `uniform float uCevir,uYansi; uniform vec2 uYatik; const float EG=${EGIM.toFixed(3)};`);

// Zemin: gerçek perspektifli yüzey; büyüler onu aydınlatır, lav ve su kendi hareket eder
const VS_ZEM = `
layout(location=0) in vec2 a; uniform mat4 uVP; uniform vec4 uAln; out vec3 vDun;
void main(){ vec3 p=vec3(mix(uAln.x,uAln.y,a.x),0.,mix(uAln.z,uAln.w,a.y)); p.y=${(-EGIM).toFixed(3)}*p.z; vDun=p; gl_Position=uVP*vec4(p,1.); }`;
const FS_ZEM = `
in vec3 vDun; out vec4 o; uniform sampler2D uDoku,uGur,uGok2; uniform vec4 uSis,uRenk; uniform float uOlcek,uT,uLav,uSu,uCim; uniform vec3 uUc; uniform vec4 uHalka[4]; ${ISIK}
void main(){
  vec2 p=vec2(vDun.x,vDun.z); vec2 uv=p*uOlcek+.5; vec3 n=vec3(0.,1.,0.);
  vec3 c;
  if(uSu>0.){
    vec2 w=vec2(texture(uGur,p*vec2(.16,.3)+uT*vec2(.012,.03)).r-.5,texture(uGur,p*vec2(.23,.41)-uT*vec2(.017,.021)).g-.5);
    float h=0.; for(int i=0;i<4;i++){ float d=length((p-uHalka[i].xy)*vec2(1.,1.35)); float r=uHalka[i].z; h+=uHalka[i].w*sin((d-r)*17.)*exp(-pow((d-r)*3.2,2.)); }
    w+=h*.22; vec3 g=textureLod(uGok2,vec2(.5+vDun.x*.045+w.x*.28,.93-clamp((2.4-vDun.z)*.052,0.,.7)+w.y*.35),1.5).rgb;
    vec3 t=texture(uDoku,uv+w*.05).rgb; float fr=clamp(.32+(-vDun.z+2.)*.085,.25,.9); c=mix(t,g*1.02,fr); c+=pow(max(0.,w.x+w.y+h*.5),3.)*9.*vec3(.8,1.,1.)*.4;
    n=normalize(vec3(w.x*2.2,1.,w.y*2.2)); c+=isiklar(vDun,n,.1)*.35;
  } else {
    if(uCim>0.){ float r=texture(uGur,p*.09+uT*vec2(.05,.03)).r; uv+=vec2(sin(uT*1.9+p.x*3.+r*9.),0.)*.0022*uCim; }
    c=texture(uDoku,uv).rgb;
    if(uLav>0.){ float e=smoothstep(.3,.72,c.r-c.b*1.1); float f=texture(uGur,p*.22+uT*vec2(.02,-.015)).r; c+=c*e*uLav*(.35+1.5*f); }
    n=normalize(vec3(texture(uDoku,uv+vec2(.002,0.)).g-c.g,.16,texture(uDoku,uv+vec2(0.,.002)).g-c.g));
  }
  c*=uRenk.rgb; c+=(c*1.2+.05)*isiklar(vDun,n,.35)*(1.-uSu*.6);
  float s=uSis.a*smoothstep(1.,-7.5,vDun.z); c=mix(c,uSis.rgb,s); c*=1.-.45*smoothstep(1.6,4.2,abs(vDun.x));
  float uz=vDun.z-uUc.x,k=texture(uGur,vec2(vDun.x*.13,vDun.z*.21)).r*.65+texture(uGur,p*.47).g*.35; float al=smoothstep(0.,1.,(uz-k*uUc.y*.75)/(uUc.y*.62)); // uzak kenar orta manzaraya karışır
  o=vec4(c*al,al)*uUc.z;
}`;
// Zemine yatan işaretler: tamga çemberi, çatlak, halka
const VS_DEK = `
layout(location=0) in vec2 a; uniform mat4 uVP; uniform vec4 uKon; uniform vec2 uDon; uniform vec4 uUV; out vec2 vUV; out vec2 vA;
void main(){ vec2 l=(a-.5)*uKon.w; l=vec2(uDon.x*l.x-uDon.y*l.y,uDon.y*l.x+uDon.x*l.y); vec3 p=vec3(uKon.x+l.x,0.,uKon.z+l.y); p.y=${(-EGIM).toFixed(3)}*p.z+.006; vA=a*2.-1.; vUV=uUV.xy+a*uUV.zw; gl_Position=uVP*vec4(p,1.); }`;
const FS_DEK = `
in vec2 vUV; in vec2 vA; out vec4 o; uniform sampler2D uDoku,uGur; uniform vec4 uRenk; uniform float uEk,uAc,uT,uYan;
void main(){ vec4 c=texture(uDoku,vUV); float r=length(vA); float m=1.; if(uAc<1.) m=smoothstep(uAc*1.15,uAc*1.15-.12,r);
  float kn=(1.-smoothstep(0.,.14,abs(r-uAc*1.08)))*step(uAc,.999); vec3 b=c.rgb*uRenk.rgb*(1.+kn*2.5); if(uYan>0.) b*=1.+uYan*(texture(uGur,vA*.4+uT*.1).r-.4)*2.;
  o=vec4(b,c.a*(1.-uEk))*uRenk.a*m; }`;

const VS_PAR = `
layout(location=0) in vec2 a; layout(location=1) in vec4 iP; layout(location=2) in vec4 iB; layout(location=3) in vec4 iR;
uniform mat4 uVP; out vec2 vUV; out vec2 vL; out vec4 vR; flat out float vA; flat out float vE;
void main(){ vL=a*2.-1.; float c=cos(iP.w),s=sin(iP.w); vec2 l=(a-.5)*iB.xy; l=vec2(c*l.x-s*l.y,s*l.x+c*l.y); gl_Position=uVP*vec4(iP.xyz+vec3(l,0.),1.);
  float h=mod(iB.z,64.); vA=floor(iB.z/64.); vE=iB.w; vUV=(vec2(mod(h,8.),floor(h/8.))+vec2(a.x,1.-a.y)*.984+.008)/8.; vR=iR; }`;
const FS_PAR = `
in vec2 vUV; in vec2 vL; in vec4 vR; flat in float vA; flat in float vE; out vec4 o; uniform sampler2D uA0,uA1,uA2,uA3;
void main(){ vec4 c; if(vA<.5) c=texture(uA0,vUV); else if(vA<1.5) c=texture(uA1,vUV); else if(vA<2.5) c=texture(uA2,vUV); else { c=texture(uA3,vUV); c*=smoothstep(.98,.3,length(vL)); }
  o=vec4(c.rgb*vR.rgb,c.a*(1.-vE))*vR.a; }`;

// Şeritler: ışın, alev/su akışı, yıldırım, pençe izi
const VS_SER = `
layout(location=0) in vec3 p; layout(location=1) in vec2 uv; layout(location=2) in vec4 r; layout(location=3) in vec2 t;
uniform mat4 uVP; out vec2 vUV; out vec4 vR; flat out vec2 vT; void main(){ vUV=uv; vR=r; vT=t; gl_Position=uVP*vec4(p,1.); }`;
const FS_SER = `
in vec2 vUV; in vec4 vR; flat in vec2 vT; out vec4 o; uniform sampler2D uGur; uniform float uT;
void main(){ float e=abs(vUV.y),tip=vT.x; vec3 c; float a=1.;
  if(tip<.5){ float h=exp(-e*e*4.5)*(1.-smoothstep(.7,1.,e)); float k=exp(-e*e*40.); c=vR.rgb*h*.75+mix(vR.rgb,vec3(1.),.8)*k*1.6; }
  else if(tip<1.5){ float n=texture(uGur,vec2(vUV.x*vT.y-uT*1.5,vUV.y*.22+uT*.07)).r, m=texture(uGur,vec2(vUV.x*vT.y*2.3-uT*2.6,vUV.y*.5-uT*.1)).g;
    float g=1.-e; float f=smoothstep(.12,.75,g*1.25+(n*.7+m*.5-.62)*1.1); c=vR.rgb*f*(.55+m*.9)+mix(vR.rgb,vec3(1.),.75)*smoothstep(.72,1.15,g+n*.35)*1.3; }
  else if(tip<2.5){ float n=texture(uGur,vec2(vUV.x*vT.y,vUV.y*.3)).r; float ic=smoothstep(1.,.2,vUV.y*.5+.5); float g=smoothstep(1.,.55,e)*(.35+ic*1.1); c=vR.rgb*g*(.6+n*.8)+vec3(1.)*pow(ic,7.)*smoothstep(1.,.8,e)*1.5; a=g; }
  else { float n=texture(uGur,vec2(vUV.x*vT.y-uT*.25,vUV.y*.4+uT*.13)).r; float g=smoothstep(1.,.2,e+(n-.5)*.9); c=vR.rgb*g; a=g; o=vec4(c*vR.a,g*vR.a); return; }
  o=vec4(c*vR.a,0.); }`;

const VS_TAM = 'layout(location=0) in vec2 a; out vec2 v; void main(){ v=a; gl_Position=vec4(a*2.-1.,0.,1.); }';
// Büyülü tam ekran arka planlar (destan hamlesi, çağırma, paket)
const FS_ARKA = `
in vec2 v; out vec4 o; uniform sampler2D uGur; uniform float uT,uOran,uAsp; uniform vec3 uR1,uR2,uR3; uniform int uTip; uniform vec2 uMrk;
float g1(vec2 p){ return texture(uGur,p).r; } float g2(vec2 p){ return texture(uGur,p).g; }
float fb(vec2 p){ return g1(p)*.55+g2(p*2.1+.3)*.28+g1(p*4.3+.7)*.17; }
void main(){
  vec2 p=(v-uMrk)*vec2(uAsp,1.); float r=length(p),an=atan(p.y,p.x); vec3 c=uR3; float t=uT;
  if(uTip==0){ // dönen ışınlar ve sis
    float q=0.; q+=smoothstep(.45,.75,textureLod(uGur,vec2(an*.95493*.5+t*.012,.13+t*.004),0.).g); q+=.6*smoothstep(.5,.8,textureLod(uGur,vec2(an*.95493-t*.017,.71),0.).r);
    float s=fb(p*.5+vec2(t*.02,-t*.05)); c=mix(uR3,uR1,smoothstep(1.1,.0,r)*.75+s*.25); c+=uR2*q*smoothstep(1.25,.1,r)*.55; c+=uR2*exp(-r*5.)*1.3; }
  else if(uTip==1){ // alev duvarı
    vec2 q=v*vec2(uAsp,1.)*1.1; float w=fb(q*vec2(.55,.32)+vec2(0.,-t*.33)+(g2(q*.4+t*.05)-.5)*.35); float h=1.-v.y; float f=smoothstep(.18,.95,w*.95+h*.55-.28);
    c=mix(uR3,uR1,smoothstep(.1,.55,f)); c=mix(c,uR2,smoothstep(.5,.85,f)); c+=vec3(1.,.95,.75)*smoothstep(.8,1.1,f)*1.2; }
  else if(uTip==2){ // fırtına bulutları
    vec2 q=v*vec2(uAsp,1.); float s=fb(q*.5+vec2(t*.05,t*.012)+(g2(q*.3-t*.02)-.5)*.3); float s2=fb(q*.9-vec2(t*.08,0.)); c=mix(uR3,uR1,smoothstep(.3,.72,s)); c=mix(c,uR2,smoothstep(.55,.8,s*.6+s2*.45)*.7);
    float y=pow(max(0.,sin(t*2.1)*sin(t*5.3+1.)*sin(t*.9+2.)),6.); c+=uR2*y*2.2*smoothstep(.4,.7,s2); }
  else if(uTip==3){ // su altı ışıkları
    vec2 q=v*vec2(uAsp,1.)*1.5; vec2 d=vec2(g1(q*.25+t*.02),g2(q*.25-t*.017))-.5; float a=abs(g1(q*.33+d*.35+t*.02)-.5),b=abs(g2(q*.37-d*.4-t*.015)-.5); float k=pow(1.-min(1.,(a+b)*5.5),4.);
    c=mix(uR3,uR1,smoothstep(0.,1.1,v.y+.15*d.x)); c+=uR2*k*(.35+v.y); float h=smoothstep(.45,.8,texture(uGur,vec2(p.x*.5+p.y*.22+t*.01,.4)).g); c+=uR2*h*.35*v.y; }
  else if(uTip==4){ // kara girdap
    float s=an*.159155+.45*log(r+.06)+t*.06; float n=textureLod(uGur,vec2(s*2.,log(r+.05)*.35-t*.12),0.).r*.6+textureLod(uGur,vec2(s*4.,log(r+.05)*.7-t*.2),0.).g*.4; float f=smoothstep(.38,.78,n);
    c=mix(uR3,uR1,f*smoothstep(0.,.35,r)); c+=uR2*pow(f,4.)*1.3*smoothstep(.02,.3,r)*smoothstep(1.4,.5,r); c*=smoothstep(.0,.22,r); }
  else if(uTip==5){ // çapraz hız şeritleri
    vec2 q=vec2(p.x*.93+p.y*.37,-p.x*.37+p.y*.93); float n=texture(uGur,vec2(q.x*.12-t*1.4,q.y*1.9)).r*.6+texture(uGur,vec2(q.x*.2-t*2.3,q.y*4.7)).g*.4; float b=exp(-pow(q.y*1.9,2.));
    c=mix(uR3,uR1,smoothstep(.3,.75,n)*.8+b*.35); c+=uR2*smoothstep(.62,.86,n)*(.4+b); }
  else if(uTip==7){ // çapraz bölünmüş ekran: altta uR1, üstte uR2
    float d=(v.y-.5)+(v.x-.5)*.34; d+=(g1(vec2(v.x*.9+t*1.9,t*.37))-.5)*.022; float y=step(0.,d),yn=y*2.-1.; vec2 q=vec2(v.x*uAsp,v.y+v.x*.34); vec3 r1=mix(uR1,uR2,y);
    float n=texture(uGur,vec2(q.x*.16+t*1.7*yn,q.y*2.1)).r*.6+texture(uGur,vec2(q.x*.3+t*2.9*yn,q.y*5.3)).g*.4; c=r1*(.16+.55*smoothstep(.35,.8,n))+r1*smoothstep(.66,.88,n)*1.2; c*=.55+.75*smoothstep(.55,.0,abs(d)); c+=uR3*exp(-abs(d)*130.)*1.5+r1*exp(-abs(d)*22.)*1.1; }
  else { // yıldızlı gök ve ışık perdeleri
    vec2 q=v*vec2(uAsp,1.); float st=smoothstep(.93,.99,texture(uGur,q*3.1).b)*(.5+.5*sin(t*3.+texture(uGur,q).b*40.)); float p1=fb(vec2(q.x*.7+t*.012,q.y*.12-t*.01)); float a=smoothstep(.42,.78,p1)*smoothstep(.15,.75,v.y); c=mix(uR3,uR1,smoothstep(1.,.1,v.y)*.6)+uR2*a*.75+vec3(1.)*st*.8; }
  o=vec4(c,1.)*uOran;
}`;

const FS_KUC = `
in vec2 v; out vec4 o; uniform sampler2D uD; uniform vec2 uP; uniform float uEsik;
void main(){ vec3 c=texture(uD,v+uP*vec2(-.5,-.5)).rgb+texture(uD,v+uP*vec2(.5,-.5)).rgb+texture(uD,v+uP*vec2(-.5,.5)).rgb+texture(uD,v+uP*vec2(.5,.5)).rgb; c*=.25; if(!(c.r+c.g+c.b<1e6)) c=vec3(0.); // bozuk piksel parıltıyla ekrana yayılmasın
  if(uEsik>0.){ float m=max(c.r,max(c.g,c.b)); c*=max(0.,m-uEsik)/max(m,.001); c=min(c,vec3(4.)); } o=vec4(c,1.); }`;
const FS_BUL = `
in vec2 v; out vec4 o; uniform sampler2D uD; uniform vec2 uP;
void main(){ vec3 c=texture(uD,v).rgb*.227; c+=(texture(uD,v+uP*1.385).rgb+texture(uD,v-uP*1.385).rgb)*.316; c+=(texture(uD,v+uP*3.231).rgb+texture(uD,v-uP*3.231).rgb)*.0703; o=vec4(c,1.); }`;
const FS_SON = `
in vec2 v; out vec4 o; uniform sampler2D uS,uB1,uB2,uB3,uGur; uniform vec2 uBoy,uMrk,uHz; uniform vec4 uDal[4]; uniform float uDalG[4];
uniform float uT,uIsi,uKroma,uRadyal,uParlak,uVin,uBant,uKarart,uGren,uCizgi,uCizgiYon,uHuzme,uDoy,uKont; uniform vec3 uKal,uKaz; uniform vec4 uFlas,uDarbe; uniform vec2 uDarbeM;
vec3 al(vec2 p){ if(uKroma>.0001){ vec2 d=(p-.5)*uKroma; return vec3(texture(uS,p+d).r,texture(uS,p).g,texture(uS,p-d).b); } return texture(uS,p).rgb; }
void main(){
  float as=uBoy.x/uBoy.y; vec2 p=v;
  for(int i=0;i<4;i++) if(uDal[i].w!=0.){ vec2 d=(v-uDal[i].xy)*vec2(as,1.); float l=length(d); float q=(l-uDal[i].z)/uDalG[i]; p-=d/max(l,.001)*vec2(1./as,1.)*uDal[i].w*exp(-q*q)*q; }
  if(uIsi>0.){ float n=texture(uGur,vec2(v.x*2.2,v.y*1.4-uT*.35)).r-.5; float m=texture(uGur,vec2(v.x*4.1+.3,v.y*2.6-uT*.6)).g-.5; p+=vec2(n,m)*.012*uIsi; }
  vec3 c;
  if(uRadyal>.001){ c=vec3(0.); vec2 d=(p-uMrk)*uRadyal*.16; for(int i=0;i<10;i++) c+=al(p-d*float(i)/10.); c/=10.; } else c=al(p);
  if(!(c.r+c.g+c.b<1e6)) c=vec3(0.);
  vec3 b=texture(uB1,p).rgb*.5+texture(uB2,p).rgb*.45+texture(uB3,p).rgb*.5; c+=b*uParlak;
  if(uHuzme>.001){ vec3 h=vec3(0.); vec2 d=(p-uHz)/14.; vec2 q=p; float w=1.; for(int i=0;i<14;i++){ q-=d*.95; h+=texture(uB1,q).rgb*w; w*=.93; } c+=h/14.*uHuzme*2.2; }
  if(uCizgi>.001){ vec2 d=(v-uMrk)*vec2(as,1.); float n,m; if(uCizgiYon<0.){ float an=atan(d.y,d.x)*.159155; n=textureLod(uGur,vec2(an*3.,floor(uT*18.)*.137),0.).b; m=smoothstep(.22,.75,length(d)); n=smoothstep(.72,.95,n); }
    else { vec2 q=vec2(d.x*cos(uCizgiYon)+d.y*sin(uCizgiYon),-d.x*sin(uCizgiYon)+d.y*cos(uCizgiYon)); n=smoothstep(.7,.93,texture(uGur,vec2(q.x*.05-uT*1.7,q.y*1.3)).b); m=smoothstep(.02,.5,abs(q.y)); } c+=n*m*uCizgi*.8; }
  float g=dot(c,vec3(.3,.59,.11)); c=mix(vec3(g),c,uDoy); c=(c-.5)*uKont+.5; c=max(c,0.)*uKaz+uKal;
  float mk=max(c.r,max(c.g,c.b)); if(mk>.7){ float y=.7+.3*(1.-exp(-(mk-.7)/.55)); vec3 k1=mix(c,.7+.3*(1.-exp(-(c-.7)/.55)),step(.7,c)),k2=mix(c*(y/mk),vec3(y),smoothstep(1.2,6.,mk)*.8); c=mix(k1,k2,.36); } // parlak yerler beyaza değil kendi rengine doysun
  float vg=length((v-.5)*vec2(min(as,1.)*1.15,1.)); c*=1.-uVin*smoothstep(.32,.78,vg);
  c+=uFlas.rgb*uFlas.a*(c*1.5+.16); c=mix(c,uFlas.rgb,smoothstep(.62,1.,uFlas.a)); c*=1.-uKarart;
  if(uDarbe.a>.001){ // büyük vuruşta iki tonlu mürekkep karesi: önce açık zemin üstünde siluet, sonra tersi
    float l=dot(c,vec3(.3,.59,.11))+(texture(uGur,v*vec2(3.*as,3.)).r-.5)*.12; vec2 d=(v-uDarbeM)*vec2(as,1.); float n=textureLod(uGur,vec2(atan(d.y,d.x)*.159155*2.,.31+step(.5,uDarbe.a)*.2),0.).b;
    float q=smoothstep(.17,.27,l),cz=smoothstep(.55,.62,n)*smoothstep(.16,.5,length(d)); q=mix(q,1.-q,step(.5,uDarbe.a)); q=mix(q,1.-step(.5,uDarbe.a),cz); c=mix(vec3(.015,.01,.02),uDarbe.rgb,q); }
  c+=(texture(uGur,v*uBoy/256.+fract(uT*7.3)).b-.5)*uGren;
  c*=smoothstep(uBant*.5-.002,uBant*.5+.002,v.y)*smoothstep(uBant*.5-.002,uBant*.5+.002,1.-v.y);
  o=vec4(c,1.);
}`;

let P = null, vao = {}, tampon = {}, gurultu = null, hs = null;
function gurultuUret() {
  const n = 256, o = new Uint8Array(n * n * 4);
  let s = 1234567;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const kat = (h) => { const a = new Float32Array(h * h).map(r); return (x, y) => { const X = x * h / n, Y = y * h / n, i = Math.floor(X), j = Math.floor(Y), u = X - i, v = Y - j, f = (t) => t * t * (3 - 2 * t), A = f(u), B = f(v), g = (p, q) => a[(q % h) * h + (p % h)]; return (g(i, j) * (1 - A) + g(i + 1, j) * A) * (1 - B) + (g(i, j + 1) * (1 - A) + g(i + 1, j + 1) * A) * B; }; };
  const K1 = [8, 16, 32, 64].map(kat), K2 = [10, 20, 40, 80].map(kat), G = [0.5, 0.27, 0.15, 0.08];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = (y * n + x) * 4;
    let a = 0, b = 0;
    for (let q = 0; q < 4; q++) { a += K1[q](x, y) * G[q]; b += K2[q](x, y) * G[q]; }
    o[i] = Math.max(0, Math.min(255, (a - 0.5) * 1.75 * 255 + 128)); o[i + 1] = Math.max(0, Math.min(255, (b - 0.5) * 1.75 * 255 + 128)); o[i + 2] = r() * 255; o[i + 3] = 255;
  }
  return o;
}

const IZG = 22; // kukla ızgarası
function kurTampon() {
  const yap = (veri) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, veri, gl.STATIC_DRAW); return b; };
  const nit = (yer, n, tip, adim, bas, bol = 0) => { gl.enableVertexAttribArray(yer); gl.vertexAttribPointer(yer, n, tip, false, adim, bas); gl.vertexAttribDivisor(yer, bol); };
  tampon = {}; vao = {};
  vao.dort = gl.createVertexArray(); gl.bindVertexArray(vao.dort); tampon.dort = yap(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])); nit(0, 2, gl.FLOAT, 0, 0);
  const g = [], ix = [];
  for (let y = 0; y <= IZG; y++) for (let x = 0; x <= IZG; x++) g.push(x / IZG, y / IZG);
  for (let y = 0; y < IZG; y++) for (let x = 0; x < IZG; x++) { const a = y * (IZG + 1) + x, b = a + 1, c = a + IZG + 1, d = c + 1; ix.push(a, b, c, b, d, c); }
  vao.izgara = gl.createVertexArray(); gl.bindVertexArray(vao.izgara); yap(new Float32Array(g)); nit(0, 2, gl.FLOAT, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); vao.izgN = ix.length;
  vao.par = gl.createVertexArray(); gl.bindVertexArray(vao.par); gl.bindBuffer(gl.ARRAY_BUFFER, tampon.dort); nit(0, 2, gl.FLOAT, 0, 0);
  tampon.par = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tampon.par); gl.bufferData(gl.ARRAY_BUFFER, MAXP * 48, gl.DYNAMIC_DRAW); parNit(0);
  vao.ser = gl.createVertexArray(); gl.bindVertexArray(vao.ser); tampon.ser = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tampon.ser); gl.bufferData(gl.ARRAY_BUFFER, MAXS * 44, gl.DYNAMIC_DRAW);
  nit(0, 3, gl.FLOAT, 44, 0); nit(1, 2, gl.FLOAT, 44, 12); nit(2, 4, gl.FLOAT, 44, 20); nit(3, 2, gl.FLOAT, 44, 36);
  gl.bindVertexArray(null);
}
function parNit(bas) {
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, bas * 48 + i * 16); gl.vertexAttribDivisor(1 + i, 1); }
}

// ---------- kurulum ----------
export function sahneKur(canvas) {
  cv = canvas;
  if (!glKur(cv)) { cv.hidden = true; return false; }
  try {
    P = {
      lev: program(VS_LEV, FS_LEV), can: program(VS_CAN, FS_CAN), gol: program(VS_GOLGE, FS_GOLGE), hal: program(VS_CAN, FS_HALE), zem: program(VS_ZEM, FS_ZEM), dek: program(VS_DEK, FS_DEK),
      par: program(VS_PAR, FS_PAR), ser: program(VS_SER, FS_SER), arka: program(VS_TAM, FS_ARKA), kuc: program(VS_TAM, FS_KUC), bul: program(VS_TAM, FS_BUL), son: program(VS_TAM, FS_SON),
    };
    kurTampon(); yenidenKurulunca(() => { kurTampon(); hs = null; });
    gurultu = dokuUret(256, 256, gurultuUret);
  } catch (e) { console.warn(e); cv.hidden = true; return false; }
  S.var = true;
  S.kalite = Math.min(2, window.devicePixelRatio || 1); kaliteSec = kaliteKur(S.kalite);
  boyutla();
  addEventListener('resize', boyutla);
  document.addEventListener('visibilitychange', () => { sonT = 0; });
  return true;
}
function boyutla() {
  if (!S.var) return;
  const r = cv.getBoundingClientRect();
  W = Math.max(1, r.width || cv.clientWidth || 390); H = Math.max(1, r.height || cv.clientHeight || 780);
  const w = Math.round(W * S.kalite), h = Math.round(H * S.kalite);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; hedefTemizle(); }
  olc = S.kalite;
}
function hedefTemizle() { if (hs) { for (const h of Object.values(hs)) hedefSil(h); hs = null; } }
function hedefler() {
  if (hs) return hs;
  const w = cv.width, h = cv.height, b = (n) => hedef(Math.max(2, Math.round(w / n)), Math.max(2, Math.round(h / n)));
  hs = { ana: hedef(w, h), b1: b(4), b1x: b(4), b2: b(9), b2x: b(9), b3: b(20), b3x: b(20) };
  return hs;
}
// Arenanın ekrandaki yeri (canvas'a göre css px)
export function alanAyarla(el) {
  if (!S.var || !el) return;
  const a = el.getBoundingClientRect(), c = cv.getBoundingClientRect();
  if (a.width) alan = { x: a.left - c.left, y: a.top - c.top, w: a.width, h: a.height };
  if (Math.abs(c.width - W) > 1 || Math.abs(c.height - H) > 1) boyutla();
}
export function baslat() { if (S.var && !doniyor) { doniyor = true; sonT = 0; boyutla(); raf = requestAnimationFrame(kare); } }
export function durdur() {
  doniyor = false; cancelAnimationFrame(raf);
  for (const t of tweenler) { for (const x of t.l) t.o[x.a] = x.b; t.ok(); } tweenler.clear();
  for (const b of bekleyen) b.ok(); bekleyen.clear();
}
export const suruyor = () => doniyor;

// ---------- kamera ----------
const titre = { guc: 0 };
export function sars(guc = 0.5) { if (!S.sade) titre.guc = Math.min(1.4, Math.max(titre.guc, guc)); }
// Destan hamlesinde panel ve kartlar çekilir: kadraj arena şeridinden bütün ekrana genişler (kam.tam 0..1)
const cerceve = () => { const q = S.kam.tam; return q ? { x: alan.x - alan.w * 0.07 * q, w: alan.w * (1 + 0.14 * q), y: alan.y + (H * 0.2 - alan.y) * q, h: alan.h + (H * 0.56 - alan.h) * q } : alan; };
export function kameraAyarla() {
  const K = S.kam, s = K.sin, t = S.t, alan = cerceve();
  const fA = Math.min(alan.w / GEN0, alan.h / BOY0) * D0, fS = Math.min(W / 2.5, H / 4.4) * D0;
  F = (fA + (fS - fA) * s) * K.zoom;
  const yA = alan.y + alan.h * 0.975 - fA * (1.7 / D0), yS = H * 0.3;
  mx = alan.x + alan.w / 2; mx += (W / 2 - mx) * s; my = yA + (yS - yA) * s;
  const g = titre.guc * titre.guc, n = (a, b) => (Math.sin(t * a + b) + Math.sin(t * a * 1.7 + b * 2.1)) * 0.5;
  const px = K.x + (S.sade ? 0 : Math.sin(t * 0.23) * 0.045), py = K.y + (S.sade ? 0 : Math.sin(t * 0.31) * 0.02), pz = K.z;
  const don = K.don + n(43, 1) * g * 0.028, c = Math.cos(don), d = Math.sin(don);
  const sx = (mx + K.ox + n(57, 3) * g * 13) * 2 / W - 1, sy = 1 - (my + K.oy + n(49, 5) * g * 13) * 2 / H, fx = 2 * F / W, fy = 2 * F / H;
  // [fx*(cX - dY) + sx*w ; fy*(dX + cY) + sy*w ; 0 ; w=-Z] ve öteleme
  const m = VP;
  m[0] = fx * c; m[4] = -fx * d; m[8] = -sx; m[12] = -fx * c * px + fx * d * py + sx * pz;
  m[1] = fy * d; m[5] = fy * c; m[9] = -sy; m[13] = -fy * d * px - fy * c * py + sy * pz;
  m[2] = 0; m[6] = 0; m[10] = 0; m[14] = 0;
  m[3] = 0; m[7] = 0; m[11] = -1; m[15] = pz;
}
// Dünya noktası -> canvas css pikseli
export function ekran(x, y, z) {
  const m = VP, w = m[11] * z + m[15], X = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, Y = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
  return [(X + 1) / 2 * W, (1 - Y) / 2 * H, F / w];
}
// Ekran pikseli -> verilen derinlikteki dünya noktası
export function dunya(px, py, z = 0) {
  const K = S.kam, w = K.z - z;
  return [K.x + (px - mx - K.ox) * w / F, K.y - (py - my - K.oy) * w / F, z];
}
// Kamerayı bir noktaya yaklaştır: q = 1 ise nokta arenanın ortasına gelir, 0 ise yerinde kalır
export function odak([X, Y, Z], { zoom = 1.18, q = 0.4, ms = 320, e = 'io', don = 0 } = {}) {
  const alan = cerceve(), f = Math.min(alan.w / GEN0, alan.h / BOY0) * D0, w = D0 - Z, x0 = alan.x + alan.w / 2, y0 = alan.y + alan.h * 0.975 - f * (1.7 / D0);
  const px = x0 + f * X / w, py = y0 + f * (1.7 - Y) / w, hx = px + (x0 - px) * q, hy = py + (alan.y + alan.h * 0.52 - py) * q;
  return tw(S.kam, { x: 0, y: 1.7, z: D0, zoom, ox: hx - (x0 + f * zoom * X / w), oy: hy - (y0 + f * zoom * (1.7 - Y) / w), don }, ms, e);
}
const DURUS = { x: 0, y: 1.7, z: D0, zoom: 1, don: 0, ox: 0, oy: 0, sin: 0, tam: 0 };
export const kamSifirla = (ms = 500) => tw(S.kam, DURUS, ms, 'io');
// Kamera dinlenme konumundayken bir noktanın ekrandaki yeri (dokunma alanları için)
export const ekranDur = (X, Y, Z) => { const f = Math.min(alan.w / GEN0, alan.h / BOY0) * D0, w = D0 - Z; return [alan.x + alan.w / 2 + f * X / w, alan.y + alan.h * 0.975 - f * (1.7 / D0) + f * (1.7 - Y) / w]; };

// ---------- ışıklar ----------
const isiklar = new Set();
// omur verilirse ışık kendiliğinden söner; dönen nesnenin alanları değiştirilebilir
export function isik(x, y, z, renk, guc = 1, yar = 1.5, omur = 0) {
  const i = { x, y, z, r: renk[0], g: renk[1], b: renk[2], guc, yar, t0: S.t, omur, kt: S.kat };
  if (S.var) isiklar.add(i);
  i.sil = () => isiklar.delete(i);
  return i;
}
const iP = new Float32Array(24), iR = new Float32Array(18);
let iN = 0;
function isikHazirla() {
  const l = [];
  for (const i of isiklar) {
    const u = i.omur ? (S.t - i.t0) / i.omur : 0;
    if (u >= 1) { isiklar.delete(i); continue; }
    if (i.kt !== S.kat) continue;
    l.push([i, i.guc * (i.omur ? (1 - u) ** 1.5 : 1) * (i.titre ? 1 + i.titre * (Math.sin(S.t * 23 + i.x * 9) * 0.5 + Math.sin(S.t * 37) * 0.5) : 1)]);
  }
  l.sort((a, b) => b[1] - a[1]);
  iN = Math.min(6, l.length);
  for (let n = 0; n < iN; n++) { const [i, g] = l[n]; iP.set([i.x, i.y, i.z, i.yar], n * 4); iR.set([i.r * g, i.g * g, i.b * g], n * 3); }
}
function isikVer(u) { gl.uniform1i(u.uIsikN, iN); if (iN) { gl.uniform4fv(u.uIsikP, iP); gl.uniform3fv(u.uIsikR, iR); } }

// ---------- parçacıklar ----------
const MAXP = 2200, MAXS = 9000;
const havuz = [], canli = [];
const rast = (a, b) => a + Math.random() * (b - a);
const ar = (v) => (Array.isArray(v) ? rast(v[0], v[1]) : v);
export const rst = rast;
// Hücre adları (gorsel/parca.webp, 8x8) ve hareketli kareler (64: alev, 128: patlama, 192: duman)
export const H8 = {
  isik: 0, kivilcim: 1, yildiz: 2, halka: 3, duman: [4, 7], alev: [8, 11], kor: 12, yaprak: 13, tuy: 14, kar: 15, buz: 16, tas: 17, damla: 18, ruh: 19,
  petal: 20, kabarcik: 21, toz: 22, cimen: 23, tamga: [24, 31], parilti: 32, kafatasi: 33, tuyak: 34, sicrama: [35, 37], saman: 38, kan: 39, yildiz5: 56, yukari: 57, asagi: 58, kalkan: 59, kalp: 60, goz: 61,
};
// Her karede parça bırakan işler bunun içinde çağrılır: 120 Hz ekranda iki kat parça çıkmasın, görüntü 60 Hz'deki gibi kalsın
let kareIci = 0;
export function kareBasi(f) { const e = kareIci; kareIci = Math.min(1, S.oran); try { f(); } finally { kareIci = e; } }
export function parca(o) {
  if (!S.var) return;
  const ist = o.n ?? 1;
  let n = Math.floor(ist * (S.sade ? 0.5 : 1) * (S.kalite < 1.3 ? 0.6 : 1) * (kareIci || 1) + Math.random()); // küsurat olasılık olur
  if (!n && !kareIci && ist >= 1) n = 1;
  const [x, y, z] = o.p, s = o.yay || [0, 0, 0], v = o.v || [0, 0, 0], vr = o.vr || [0, 0, 0];
  for (let i = 0; i < n && canli.length < MAXP; i++) {
    const p = havuz.pop() || {};
    let a = 0, q = 0;
    if (o.kure) { a = rast(0, 6.283); q = Math.sqrt(Math.random()); }
    p.x = x + (o.kure ? Math.cos(a) * q * s[0] : rast(-s[0], s[0])); p.y = y + (o.kure ? Math.sin(a) * q * s[1] : rast(-s[1], s[1])); p.z = z + rast(-s[2], s[2]);
    p.vx = v[0] + rast(-vr[0], vr[0]); p.vy = v[1] + rast(-vr[1], vr[1]); p.vz = v[2] + rast(-vr[2], vr[2]);
    if (o.sac) { const b = o.sacAci ? rast(o.sacAci[0], o.sacAci[1]) : rast(0, 6.283), g = ar(o.sac); p.vx += Math.cos(b) * g; p.vy += Math.sin(b) * g * (o.sacY ?? 1); p.vz += rast(-0.4, 0.4) * g * (o.sacZ ?? 1); }
    p.om = ar(o.omur ?? 1); p.t = -(o.gec ? ar(o.gec) : 0);
    const bb = o.boy ?? [0.2, 0], rr = 1 + rast(-1, 1) * (o.boyR ?? 0.35); p.b0 = bb[0] * rr; p.b1 = bb[1] * rr;
    p.r0 = o.renk[0]; p.r1 = o.renk[1] || o.renk[0]; p.al = o.alfa ?? 1; p.ek = o.ek ?? 1;
    const h = o.hucre ?? 0; p.h = Array.isArray(h) ? h[0] + Math.floor(Math.random() * (h[1] - h[0] + 1)) : h;
    p.kr = o.kare || 0; p.d = o.don ? ar(o.don) : 0; p.vd = o.vdon ? ar(o.vdon) : 0;
    p.gy = o.cek ?? 0; p.su = o.sur ?? 0; p.ge = o.ger ?? 0; p.gi = o.girdap ?? 0; p.he = o.hedef || null; p.to = rast(0, 100); p.kn = o.kon ?? 0.12; p.zm = o.zemin || 0; p.en = o.en ?? 1; p.sn = o.son; p.kt = S.kat;
    canli.push(p);
  }
}
// Sürekli kaynak: saniyede `hiz` parça; kapat() ile biter
export function kaynak(o, sure = Infinity) {
  let birik = 0;
  const kapat = her((t, dt) => {
    if (o.once?.(t, o) === false) return false;
    birik += (o.hiz ?? 20) * dt;
    if (birik >= 1) { const n = Math.floor(birik); birik -= n; parca({ ...o, n: o.demet ? n * o.demet : n }); }
    return true;
  }, sure);
  return kapat;
}
const pVeri = new Float32Array(MAXP * 12);
const kova = [[], [], []];
function parcaGuncelle(dt) {
  let j = 0;
  for (let i = 0; i < canli.length; i++) {
    const p = canli[i];
    p.t += dt;
    if (p.t >= p.om) { if (p.sn) p.sn(p); havuz.push(p); continue; }
    canli[j++] = p;
    if (p.t < 0) continue;
    if (p.gi) { const T = S.t * 1.3 + p.to; p.vx += (Math.sin(p.y * 2.7 + T) + Math.sin(p.y * 5.9 - T * 1.7) * 0.5) * p.gi * dt; p.vy += (Math.cos(p.x * 2.9 + T * 1.2) * 0.6) * p.gi * dt; }
    if (p.he) { const h = p.he, dx = h.x - p.x, dy = h.y - p.y, dz = h.z - p.z, d = Math.hypot(dx, dy, dz) + 0.05, g = h.guc * dt; p.vx += dx / d * g; p.vy += dy / d * g; p.vz += dz / d * g; if (d < (h.yut ?? 0.12)) p.t = p.om; }
    p.vy -= p.gy * dt;
    if (p.su) { const f = Math.exp(-p.su * dt); p.vx *= f; p.vy *= f; p.vz *= f; }
    p.x += (p.vx + (p.ek < 0.9 ? S.ruzgar * 0.4 : 0)) * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.d += p.vd * dt;
    if (p.zm && p.y < yerY(p.z) + 0.02) { p.y = yerY(p.z) + 0.02; p.vy *= -p.zm; p.vx *= 0.6; p.vd *= 0.5; }
  }
  canli.length = j;
}
function parcaYaz() {
  kova[0].length = kova[1].length = kova[2].length = 0;
  const zp = (S.aktor.p?.z ?? 0) + 0.02, ze = (S.aktor.e?.z ?? -2.8) + 0.02;
  for (const p of canli) if (p.t >= 0 && p.kt === S.kat) kova[p.z < ze ? 0 : p.z < zp ? 1 : 2].push(p);
  let n = 0;
  const araliklar = [];
  for (const b of kova) {
    const bas = n;
    for (const p of b) {
      const u = p.t / p.om, bo = p.b0 + (p.b1 - p.b0) * u, i = n * 12, r0 = p.r0, r1 = p.r1;
      const a = p.al * Math.min(1, u / Math.max(0.001, p.kn)) * Math.min(1, (1 - u) / 0.35);
      let w = bo * p.en, h = bo, d = p.d;
      if (p.ge) { const vx = p.vx, vy = p.vy - EGIM * p.vz, v = Math.hypot(vx, vy); d = Math.atan2(vy, vx) - Math.PI / 2; h = bo * (1 + v * p.ge); }
      pVeri[i] = p.x; pVeri[i + 1] = p.y; pVeri[i + 2] = p.z; pVeri[i + 3] = d;
      pVeri[i + 4] = w; pVeri[i + 5] = h; pVeri[i + 6] = p.kr ? p.kr + Math.min(63, Math.floor(u * 63.9)) : p.h; pVeri[i + 7] = p.ek;
      pVeri[i + 8] = r0[0] + (r1[0] - r0[0]) * u; pVeri[i + 9] = r0[1] + (r1[1] - r0[1]) * u; pVeri[i + 10] = r0[2] + (r1[2] - r0[2]) * u; pVeri[i + 11] = a;
      n++;
    }
    araliklar.push([bas, n - bas]);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, tampon.par);
  if (n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, pVeri, 0, n * 12);
  return araliklar;
}

// ---------- şeritler ----------
const seritler = new Set();
// yol(u,t): ya da nokta dizisi; en(u); tip 0 ışın, 1 akış, 2 pençe, 3 gölge akışı
export function serit(o) {
  const s = { en: 0.1, renk: [1, 1, 1], tip: 0, sik: 1, omur: 0.5, t0: S.t, alfa: 1, z: 0, kt: S.kat, ...o };
  if (S.var) seritler.add(s);
  s.sil = () => seritler.delete(s);
  return s;
}
const sVeri = new Float32Array(MAXS * 11);
let sN = 0;
function seritYaz() {
  sN = 0;
  const l = [];
  for (const s of seritler) {
    const t = S.t - s.t0, u = s.omur ? t / s.omur : 0;
    if (u >= 1) { seritler.delete(s); continue; }
    if (t < 0 || s.kt !== S.kat) continue;
    const pts = typeof s.yol === 'function' ? s.yol(t, u) : s.yol;
    if (!pts || pts.length < 2) continue;
    const bas = sN, m = pts.length;
    const al = typeof s.alfa === 'function' ? s.alfa(u, t) : s.alfa * (s.omur ? Math.min(1, (1 - u) * 3) : 1);
    if (sN + m * 2 + 4 > MAXS) break;
    let zz = 0;
    for (let i = 0; i < m; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(m - 1, i + 1)], c = pts[i];
      let dx = b[0] - a[0], dy = b[1] - a[1]; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      const v = i / (m - 1), e = (typeof s.en === 'function' ? s.en(v, u) : s.en), r = s.renk;
      zz += c[2];
      for (const y of [-1, 1]) {
        const q = sN * 11;
        sVeri[q] = c[0] - dy * e * y; sVeri[q + 1] = c[1] + dx * e * y; sVeri[q + 2] = c[2]; sVeri[q + 3] = v; sVeri[q + 4] = y;
        sVeri[q + 5] = r[0]; sVeri[q + 6] = r[1]; sVeri[q + 7] = r[2]; sVeri[q + 8] = al * (c[3] ?? 1); sVeri[q + 9] = s.tip; sVeri[q + 10] = s.sik;
        sN++;
      }
    }
    l.push({ z: (s.zSira ?? zz / m) + 0.01, bas, n: sN - bas });
  }
  if (sN) { gl.bindBuffer(gl.ARRAY_BUFFER, tampon.ser); gl.bufferSubData(gl.ARRAY_BUFFER, 0, sVeri, 0, sN * 11); }
  return l;
}

// ---------- zemine yatan işaretler ----------
const dekaller = new Set();
export function dekal(o) {
  const d = { x: 0, z: 0, boy: 1, don: 0, vdon: 0, renk: [1, 1, 1], alfa: 1, ek: 1, ac: 1, yan: 0, uv: [0, 0, 1, 1], kt: S.kat, ...o };
  if (S.var) dekaller.add(d);
  d.sil = () => dekaller.delete(d);
  return d;
}
// ---------- serbest levhalar (dev el, ay, geçit, sütun...) ----------
const levhalar = new Set();
export function levha(o) {
  const l = { x: 0, y: 0, z: 0, w: 1, h: 1, ax: 0.5, ay: 0.5, don: 0, renk: [1, 1, 1], alfa: 1, ek: 0, cevir: 1, sal: 0, isikli: 0, uv: [0, 0, 1, 1], bulan: 0, koz: [1, 0.6, 0.2, 0], sis: 0, kt: S.kat, ...o };
  if (typeof l.doku === 'string') l.doku = doku(l.doku);
  if (S.var) levhalar.add(l);
  l.sil = () => levhalar.delete(l);
  return l;
}
// Sinema katında kurulan her şeyi siler; düellodaki aura ve hava olayları kalır
export function katTemizle(kt = 1) {
  for (const l of [seritler, dekaller, levhalar, isiklar, isler]) for (const q of l) if (q.kt === kt) l.delete(q);
  for (let i = canli.length - 1; i >= 0; i--) if (canli[i].kt === kt) { havuz.push(canli[i]); canli.splice(i, 1); }
}
export function temizle() { canli.length = 0; seritler.clear(); dekaller.clear(); levhalar.clear(); isiklar.clear(); isler.clear(); dalgalar.length = 0; }

// ---------- şok dalgası (ekran bozulması) ----------
const dalgalar = [];
export function dalga(x, y, z, { guc = 0.05, boy = 0.7, en = 0.09, ms = 600 } = {}) {
  if (!S.var || S.sade) return;
  const d = { x, y, z, guc, en, r: 0.02, boy, t0: S.t, omur: ms / 1000 };
  dalgalar.push(d); if (dalgalar.length > 4) dalgalar.shift();
}
export function flas(renk = [1, 1, 1], guc = 0.6, ms = 260) {
  if (S.sade) guc *= 0.25; else if (!S.arka) guc *= S.arena?.t.renk?.flas ?? 1; // karlı ve gündüz arenalarda ekran beyaza patlamasın
  S.son.flas[0] = renk[0]; S.son.flas[1] = renk[1]; S.son.flas[2] = renk[2]; S.son.flas[3] = guc;
  return tw(S.son, { flas: [renk[0], renk[1], renk[2], 0] }, ms, 'o2');
}
// Darbe karesi: çizgi film vuruşlarındaki tek anlık mürekkep çizim (büyük hamlelerde bir kez)
export function darbe([x, y, z], renk = [1, 1, 1], ms = 120) {
  if (S.sade || !S.var) return;
  const [X, Y] = ekran(x, y, z); S.son.dx = X / W; S.son.dy = 1 - Y / H; S.son.darbe = [...renk, 1]; darbeS = ms / 1000;
}
let darbeS = 0;
// Vuruş anında zaman bir an durur: darbe hissi
export async function dur(ms = 70, h = 0.05) {
  if (!doniyor || S.sade) return;
  const e = S.hiz; if (e < 0.5) return;
  S.hiz = h; await new Promise((r) => setTimeout(r, ms * Math.min(1.2, k()))); if (S.hiz === h) S.hiz = e;
}
const halkalar = new Float32Array(16);
let halkaS = 0;
const halkaL = [];
export function suHalkasi(x, z, guc = 1) { halkaL.push({ x, z, guc, t0: S.t }); if (halkaL.length > 4) halkaL.shift(); }

// ---------- arena ----------
// tanim: { gok, katman:[{doku,z,y,w,h,...}], zemin:{doku,olcek,lav,su,cim}, renk:{ortam,kal,kaz,sis}, hava(fn) }
export async function arenaKoy(tanim, ms = 900) {
  if (!S.var) return;
  const a = arenaHazirla(tanim);
  await arenaYukle(tanim);
  if (S.arena?.ad === tanim.ad) return;
  if (S.arena?.havaKapat) S.arena.havaKapat.forEach((f) => f());
  S.eskiArena = ms > 0 ? S.arena : null; S.arena = a;
  a.havaKapat = tanim.hava ? tanim.hava(a) : [];
  if (S.eskiArena) { S.arenaGecis = 0; await tw(S, { arenaGecis: 1 }, ms, 'io'); S.eskiArena = null; } else S.arenaGecis = 1;
}
export function arenaKaldir() { S.arena?.havaKapat?.forEach((f) => f()); S.arena = S.eskiArena = null; }
function arenaHazirla(t) {
  return { ad: t.ad, t, gok: t.gok && doku(t.gok), bulut: t.bulut && doku(t.bulut.doku, { tekrar: 'x' }), zemin: t.zemin && doku(t.zemin.doku, { tekrar: 'ayna' }), katman: (t.katman || []).map((l) => ({ ...l, d: doku(l.doku, l.kay ? { tekrar: 'x' } : {}) })) };
}
export const arenaYukle = (t) => (S.var ? Promise.all([t.gok, t.bulut?.doku, t.zemin?.doku, ...(t.katman || []).map((l) => (l.kay ? null : l.doku))].filter(Boolean).map((u) => doku(u, u === t.zemin?.doku ? { tekrar: 'ayna' } : u === t.bulut?.doku ? { tekrar: 'x' } : {}).soz).concat((t.katman || []).filter((l) => l.kay).map((l) => doku(l.doku, { tekrar: 'x' }).soz))) : Promise.resolve());

// ---------- canavar kuklaları ----------
// bilgi: { bekle:{doku,veri,ax,ay,gen}, saldir:{...}, olc, pin:{bekle:fn, saldir:fn}, renk }
export function aktorKoy(yan, id, bilgi) {
  const y = YER[yan], cevir = yan === 'p' ? 1 : -1;
  // ayak görselin ortasında olmayabilir (kanat, kuyruk): gövde kadraja otursun diye kaydır
  const kay = (bilgi.bekle.ax - 0.5) * bilgi.bekle.gen * bilgi.olc * 0.85 * cevir;
  const a = {
    id, yan, bilgi, x: y.x + kay, z: y.z, y: 0, dx: 0, dy: 0, dz: 0, olc: 1, ex: 1, ey: 1, don: 0, alfa: 1, mix: 0, ger: 0, cevir,
    isi: 0.55, flas: [1, 1, 1, 0], ton: [1, 0.4, 0.1, 0], koz: [1, 0.7, 0.3, 0], kenar: [1, 1, 1, 0], sil: 0, don2: 0, gol: 1, losla: 0, faz: Math.random() * 9, canli: 1, iz: 0, izL: [], ucus: bilgi.ucus || 0, kt: S.kat,
  };
  S.aktor[yan] = a;
  return a;
}
// Oyuncunun uzun canavarı, yüzü rakibin bilgi panelinin (arenanın tepesindeki ~74 px) altında kalacak kadar küçülür
export function sigdir(b) {
  const p = b.bekle, o = Math.min(alan.w / GEN0, alan.h / BOY0) * D0 / (D0 - YER.p.z), ay = ekranDur(YER.p.x, yerY(YER.p.z) + (b.ucus || 0), YER.p.z)[1];
  const goz = (p.ay - b.goz[0][1]) * p.gen * b.olc * o, yer = ay - (alan.y + 74 + 24);
  if (goz > yer && yer > 0) b.olc *= Math.max(0.66, yer / goz);
  return b;
}
// Aktörün dünya konumu; u,v: görsel üzerindeki nokta (0..1)
export function nokta(a, u = 0.5, v = 0.5) {
  const b = a.mix > 0.5 ? a.bilgi.saldir : a.bilgi.bekle, g = b.gen * a.bilgi.olc * a.olc;
  const x = a.x + a.dx, z = a.z + a.dz, y = yerY(z) + a.y + a.dy + ucusY(a);
  return [x + (u - b.ax) * g * a.cevir * a.ex, y + (b.ay - v) * g * a.ey, z];
}
// Bekleme (0) ile saldırı (1) duruşu arasındaki yer. Beklerken kanat, kuyruk ve kollar bosta: [alt, üst, hız] ile salınır;
// ger < 0: saldırıdan önce yaylanma, darbeyle geri savrulma
function kipi(a) {
  const q = a.bilgi.bosta, s = q && !S.sade ? ((q[0] + q[1]) / 2 + (q[1] - q[0]) / 2 * Math.sin(S.t * q[2] + a.faz)) * (0.85 + 0.15 * Math.sin(S.t * 0.31 + a.faz * 2)) : 0;
  return a.mix + (1 - a.mix) * (a.ger + s);
}
// Adıyla bilinen nokta (goz, agiz, gogus, asa): duruş değişirken iki yer arasında kayar
export function noktaAd(a, ad) {
  const q = a.bilgi[ad] || [[0.5, 0.5], [0.5, 0.5]], m = kipi(a), yer = (i) => nokta({ ...a, mix: i }, ...q[i]), s = yer(1);
  if (a.mix >= 0.99) return s;
  return yer(0).map((x, i) => x + (s[i] - x) * m);
}
const ucusY = (a) => (a.ucus ? a.ucus + Math.sin(S.t * 1.5 + a.faz) * 0.05 : 0);
const pA = new Float32Array(40), pB = new Float32Array(40), pC = new Float32Array(40), pD = new Float32Array(20);
// Duruş geçişi: göz, ağız, göğüs ve ayak iki görselde aynı yere denk gelecek biçimde ızgara kaydırılır;
// iki resim üst üste solarken tek canavar gibi görünür
const gecisler = new WeakMap();
function gecisNok(b, poz) {
  let g = gecisler.get(b);
  if (!g) {
    const es = b.gec ? [[...b.goz[0], ...b.goz[1]], ...b.gec] : ['goz', 'agiz', 'gogus'].filter((x) => b[x]).map((x) => [...b[x][0], ...b[x][1]]), D = [b.bekle, b.saldir];
    const yap = (i) => {
      const p = D[i], o = D[1 - i], L = [p.ax, p.ay, 0, 0];
      for (const e of es) { const u = e[i * 2], v = e[i * 2 + 1], x = e[2 - i * 2], y = e[3 - i * 2]; L.push(u, v, (x - o.ax) * o.gen / p.gen + p.ax - u, p.ay - (o.ay - y) * o.gen / p.gen - v); }
      return new Float32Array(L);
    };
    g = { bekle: yap(0), saldir: yap(1) }; gecisler.set(b, g);
  }
  return g[poz];
}
function pinVer(u, a, poz) {
  const m = kipi(a), g = a.mix >= 0.99 ? 0 : poz === 'bekle' ? m : 1 - m; gl.uniform1f(u.uGecG, g);
  if (g) { const d = gecisNok(a.bilgi, poz); gl.uniform1i(u.uGecN, d.length / 4); gl.uniform4fv(u.uGec, d); }
  const l = a.bilgi.pin?.[poz]?.(S.t + a.faz, a) || [];
  const n = Math.min(10, l.length);
  for (let i = 0; i < n; i++) {
    const q = l[i];
    pA.set([q.c[0], q.c[1], 1 / q.r[0], 1 / (q.r[1] ?? q.r[0])], i * 4);
    pB.set([q.d?.[0] ?? 0, q.d?.[1] ?? 0, q.a ?? 0, q.s ?? 0], i * 4);
    pC.set(q.w ?? [0, 0, 0, 0], i * 4);
    pD.set(q.p ?? q.c, i * 2);
  }
  gl.uniform1i(u.uPinN, n);
  if (n) { gl.uniform4fv(u.uPinA, pA); gl.uniform4fv(u.uPinB, pB); gl.uniform4fv(u.uPinC, pC); gl.uniform2fv(u.uPinD, pD); }
}
function aktorGeo(u, a, b, ek = {}) {
  const g = b.gen * a.bilgi.olc * a.olc, z = a.z + a.dz;
  gl.uniformMatrix4fv(u.uVP, false, VP);
  gl.uniform3f(u.uKon, a.x + a.dx + (ek.x || 0), yerY(z) + a.y + a.dy + ucusY(a) + (ek.y || 0), z);
  gl.uniform4f(u.uOlc, g, g, b.ax, b.ay);
  gl.uniform2f(u.uDon, Math.cos(a.don + (ek.don || 0)), Math.sin(a.don + (ek.don || 0)));
  gl.uniform2f(u.uEsne, a.ex, a.ey);
  gl.uniform1f(u.uCevir, a.cevir);
}
const izgCiz = () => { gl.bindVertexArray(vao.izgara); gl.drawElements(gl.TRIANGLES, vao.izgN, gl.UNSIGNED_SHORT, 0); };
function pozlar(a) { const m = a.mix; return m <= 0.01 ? [['bekle', 1]] : m >= 0.99 ? [['saldir', 1]] : [['bekle', Math.min(1, (1 - m) * 1.6)], ['saldir', Math.min(1, m * 1.6)]]; }
function golgeCiz(a) {
  if (a.gol <= 0 || a.alfa <= 0) return;
  const u = kullan(P.gol), ar = S.arena?.t.golge || {};
  const yuk = a.y + a.dy + ucusY(a);
  for (const [poz, m] of pozlar(a)) {
    const b = a.bilgi[poz]; if (!b.d?.hazir) continue;
    const e = { ...a, y: 0, dy: -ucusY(a), bilgi: a.bilgi, don: 0 };
    aktorGeo(u, e, b); gl.uniform1f(u.uYansi, 0); gl.uniform2f(u.uYatik, (ar.x ?? 0.55) * 1, ar.z ?? 0.42);
    gl.uniform1f(u.uAlfa, a.alfa * m * a.gol * Math.max(0.25, 1 - yuk * 0.35) * (1 - Math.min(1, a.koz[3] * 1.1))); gl.uniform1f(u.uKoyu, ar.koyu ?? 0.62);
    pinVer(u, a, poz); bagla(0, b.d.tex); gl.uniform1i(u.uDoku, 0); izgCiz();
  }
}
function haleCiz(a) {
  const h = S.arena?.t.renk?.hale; if (!h || S.arka || a.alfa <= 0.05 || a.koz[3] > 0) return;
  const u = kullan(P.hal); gl.uniform1i(u.uDoku, 0); gl.uniform1f(u.uYansi, 0);
  for (const [poz, m] of pozlar(a)) {
    const b = a.bilgi[poz]; if (!b.d?.hazir) continue;
    aktorGeo(u, a, { ...b, gen: b.gen * 1.07 }); gl.uniform4f(u.uHale, h[0], h[1], h[2], h[3] * a.alfa * Math.min(1, m) * (1 - S.los * 0.6)); pinVer(u, a, poz); bagla(0, b.d.tex); izgCiz();
  }
}
const BEYAZ = [1, 1, 1, 1], YOK4 = [0, 0, 0, 0];
function aktorCiz(a, yansi = 0) {
  if (a.alfa <= 0.003 || a.koz[3] >= 1) return;
  const u = kullan(P.can), t = S.arena?.t.renk || {}, o = S.arka ? [1, 1, 1] : (t.ortam || [1, 1, 1]);
  gl.uniform1i(u.uDoku, 0); gl.uniform1i(u.uVeri, 1); gl.uniform1i(u.uGur, 2); bagla(2, gurultu.tex);
  const pr = (1 - a.losla) * (a.bilgi.parlak || 1); gl.uniform3f(u.uOrtam, o[0] * pr, o[1] * pr, o[2] * pr); gl.uniform1f(u.uT, S.t);
  gl.uniform4fv(u.uFlas, S.son.darbe[3] > 0.5 ? BEYAZ : a.flas); gl.uniform4fv(u.uTon, a.ton); gl.uniform4fv(u.uKoz, a.koz); gl.uniform4fv(u.uKenar, a.kenar); gl.uniform4fv(u.uArk, S.arka || yansi ? YOK4 : t.arkaIsik || YOK4);
  gl.uniform1f(u.uSil, a.sil); gl.uniform1f(u.uDon2, a.don2); gl.uniform1f(u.uYansi, yansi); gl.uniform1f(u.uBulan, yansi ? 1.5 : 0);
  gl.uniform1f(u.uIsi, a.isi * (0.8 + 0.35 * Math.sin(S.t * 2.1 + a.faz)));
  isikVer(u);
  const ciz1 = (alfa, ek) => {
    for (const [poz, m] of pozlar(a)) {
      const b = a.bilgi[poz]; if (!b.d?.hazir) continue;
      aktorGeo(u, a, b, ek); gl.uniform1f(u.uAlfa, a.alfa * m * alfa); pinVer(u, a, poz); bagla(1, (b.v?.hazir ? b.v : gurultu).tex); bagla(0, b.d.tex); izgCiz();
    }
  };
  // hareket izi: hızlı saldırılarda geride kalan solgun kopyalar
  if (a.iz > 0 && !yansi) for (let yas = 8; yas >= 0; yas -= 2) { const q = a.izL.find((q) => q[2] > yas - 0.3); if (q) ciz1(a.iz * 0.28 * (1 - yas / 9), { x: q[0] - a.x - a.dx, y: q[1] - a.y - a.dy }); }
  ciz1(1, {});
}

// ---------- levha çizimi ----------
function levCiz(l, d, ek = {}) {
  if (!d?.hazir) return;
  const u = kullan(P.lev);
  gl.uniform1i(u.uDoku, 0); gl.uniform1i(u.uGur, 2); bagla(0, d.tex); bagla(2, gurultu.tex);
  gl.uniformMatrix4fv(u.uVP, false, VP);
  gl.uniform3f(u.uKon, l.x, l.y, l.z); gl.uniform4f(u.uOlc, l.w, l.h, l.ax ?? 0.5, l.ay ?? 0.5); gl.uniform2f(u.uDon, Math.cos(l.don || 0), Math.sin(l.don || 0));
  const uv = l.uv || [0, 0, 1, 1]; gl.uniform4f(u.uUV, uv[0] + (l.kay ? S.t * l.kay : 0), uv[1], uv[2], uv[3]);
  gl.uniform4f(u.uSal, (l.sal || 0) * (0.5 + S.ruzgar), (l.x || 0) * 2.3 + (l.z || 0), S.t, 0); gl.uniform1f(u.uCevir, l.cevir ?? 1);
  const r = l.renk || [1, 1, 1], p = ek.renk || [1, 1, 1]; gl.uniform4f(u.uRenk, r[0] * p[0], r[1] * p[1], r[2] * p[2], (l.alfa ?? 1) * (ek.alfa ?? 1));
  const s = ek.sis || [0, 0, 0]; gl.uniform4f(u.uSis, s[0], s[1], s[2], l.sis || 0);
  gl.uniform1f(u.uEk, l.ek || 0); gl.uniform1f(u.uIsikli, l.isikli || 0); gl.uniform1f(u.uT, S.t); gl.uniform1f(u.uYildiz, l.yildiz || 0); gl.uniform1f(u.uBulan, l.bulan || 0); gl.uniform4fv(u.uKoz, l.koz || [0, 0, 0, 0]);
  gl.uniform4fv(u.uKes, l.kes || [0, 0, 0, 0]); gl.uniform2f(u.uEtek, l.etek || 0, l.yan || 0); if (l.kes) gl.uniform2f(u.uEkr, cv.width, cv.height);
  isikVer(u);
  if (l.sal) izgCiz(); else { gl.bindVertexArray(vao.dort); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
}

// z derinliğinde ekrana sığan dünya genişliği: kısa ve geniş ekranlarda manzara katmanları kenarda bitmesin
function gorunenGen(z) {
  const fA = Math.min(alan.w / GEN0, alan.h / BOY0) * D0, fS = Math.min(W / 2.5, H / 4.4) * D0, f = fA + (fS - fA) * S.kam.sin;
  return W / Math.max(1, f) * (D0 - z) * 1.1;
}
function arenaCiz(ar, alfa, isaret) {
  const t = ar.t, los = 1 - S.los, R = [los + S.losRenk[0] * S.los, los + S.losRenk[1] * S.los, los + S.losRenk[2] * S.los];
  const rk = t.renk?.manzara || [1, 1, 1], ek = { alfa, renk: [R[0] * rk[0], R[1] * rk[1], R[2] * rk[2]], sis: t.renk?.sis || [0, 0, 0] };
  const Z = -58, uz = S.kam.z - Z, g = Math.max(GEN0 / D0 * uz * (t.gokOlc ?? 1.28), gorunenGen(Z)), ufuk = 1.7 + (t.gokY ?? 1.6);
  if (ar.gok) { const o = ar.gok.h / Math.max(1, ar.gok.w); levCiz({ x: 0, y: ufuk, z: Z, w: g, h: g * o, ay: t.gokA ?? 0.72, yildiz: t.yildiz || 0 }, ar.gok, ek); }
  if (ar.bulut) { const b = t.bulut, n = b.tekrar ?? 1.5, bw = g * 1.1; levCiz({ x: 0, y: 1.7 + (b.y ?? 0.2), z: -50, w: bw, h: bw / n * 0.307, ay: 0.88, uv: [0, 0, n, 1], kay: b.hiz ?? 0.0016, alfa: b.alfa ?? 1, renk: b.renk, sis: b.sis }, ar.bulut, ek); }
  for (const l of levhalar) if (l.gokte && l.kt === S.kat) levCiz(l, l.doku, {}); // ay gibi gök cisimleri dağların ardında kalır
  for (const l of ar.katman) if (l.z < -7) { const b = Math.max(1, gorunenGen(l.z) / l.w); levCiz(b > 1 ? { ...l, w: l.w * b, h: l.h * b } : l, l.d, ek); }
  if (ar.zemin) {
    const z = t.zemin, u = kullan(P.zem);
    gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform4f(u.uAln, -7.5, 7.5, 3.6, z.son ?? -8); bagla(0, ar.zemin.tex); bagla(2, gurultu.tex); gl.uniform1i(u.uDoku, 0); gl.uniform1i(u.uGur, 2);
    if (z.su && ar.gok) { bagla(3, ar.gok.tex); gl.uniform1i(u.uGok2, 3); } else gl.uniform1i(u.uGok2, 0);
    const s = t.renk?.sis || [0, 0, 0], zr = t.renk?.zemin || [1, 1, 1]; gl.uniform4f(u.uSis, s[0] * R[0], s[1] * R[1], s[2] * R[2], t.renk?.sisM ?? 0.6); gl.uniform4f(u.uRenk, R[0] * zr[0], R[1] * zr[1], R[2] * zr[2], 1);
    gl.uniform1f(u.uOlcek, z.olcek ?? 0.16); gl.uniform1f(u.uT, S.t); gl.uniform1f(u.uLav, z.lav || 0); gl.uniform1f(u.uSu, z.su || 0); gl.uniform1f(u.uCim, z.cim || 0);
    halkalar.fill(0); halkaL.forEach((h, i) => { const y = S.t - h.t0; if (y < 2.4) halkalar.set([h.x, h.z, 0.2 + y * 1.1, h.guc * Math.max(0, 1 - y / 2.4)], i * 4); }); gl.uniform4fv(u.uHalka, halkalar);
    gl.uniform3f(u.uUc, z.son ?? -8, z.gecis ?? 2.4, alfa); isikVer(u);
    gl.bindVertexArray(vao.dort); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  return ek;
}

function dekalCiz() {
  if (!dekaller.size) return;
  const u = kullan(P.dek); gl.bindVertexArray(vao.dort); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniform1i(u.uDoku, 0); gl.uniform1i(u.uGur, 2); bagla(2, gurultu.tex); gl.uniform1f(u.uT, S.t);
  for (const d of dekaller) {
    if (!d.doku?.hazir || d.alfa <= 0 || d.kt !== S.kat) continue;
    const a = d.don + d.vdon * S.t; bagla(0, d.doku.tex);
    gl.uniform4f(u.uKon, d.x, 0, d.z, d.boy); gl.uniform2f(u.uDon, Math.cos(a), Math.sin(a)); gl.uniform4fv(u.uUV, d.uv); gl.uniform4f(u.uRenk, d.renk[0], d.renk[1], d.renk[2], d.alfa);
    gl.uniform1f(u.uEk, d.ek); gl.uniform1f(u.uAc, d.ac); gl.uniform1f(u.uYan, d.yan); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}

export const atlas = {};
export function atlasKur(yollar) { if (S.var) for (const [a, u] of Object.entries(yollar)) atlas[a] = doku(u); return Promise.all(Object.values(atlas).map((d) => d.soz)); }
function parCiz([bas, n]) {
  if (!n || !atlas.parca) return;
  const u = kullan(P.par); gl.uniformMatrix4fv(u.uVP, false, VP);
  ['parca', 'alev', 'patla', 'duman'].forEach((a, i) => { bagla(i, (atlas[a] || atlas.parca).tex); gl.uniform1i(u['uA' + i], i); });
  gl.bindVertexArray(vao.par); gl.bindBuffer(gl.ARRAY_BUFFER, tampon.par); parNit(bas); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
}
function serCiz({ bas, n }) {
  const u = kullan(P.ser); gl.uniformMatrix4fv(u.uVP, false, VP); bagla(0, gurultu.tex); gl.uniform1i(u.uGur, 0); gl.uniform1f(u.uT, S.t);
  gl.bindVertexArray(vao.ser); gl.drawArrays(gl.TRIANGLE_STRIP, bas, n);
}

// ---------- kare ----------
let kaliteSec = null;
function kare(now) {
  if (!doniyor) return;
  raf = requestAnimationFrame(kare);
  if (kayipMi()) { sonT = 0; return; }
  let dt = sonT ? now - sonT : 16; sonT = now;
  if (dt < 0) dt = 0;
  S.fps += (1000 / Math.max(1, dt) - S.fps) * 0.05;
  dt = Math.min(100, dt); S.oran = dt * 0.06;
  if (S.son.darbe[3] > 0) S.son.darbe[3] = Math.max(0, S.son.darbe[3] - dt / 1000 / darbeS);
  const q = window.__sabitKalite ? 0 : kaliteSec(dt); if (q) { S.kalite = q; boyutla(); }
  const g = dt / 1000 * S.hiz * S.atla / Math.max(0.2, k());
  adim(g);
  if (S.atla < 9 && !window.__cizme) ciz();
  S.kare++;
}
// Elle ilerletme: testler ve ekran görüntüleri için
export function adim(g) {
  S.t += g;
  tweenGuncelle();
  const kt = S.kat;
  for (const o of isler) { const y = S.t - o.t0; S.kat = o.kt; if (y > o.sure || o.f(y, g) === false) isler.delete(o); }
  S.kat = kt;
  parcaGuncelle(g);
  titre.guc = Math.max(0, titre.guc - g * 2.1);
  // son konumlar: [x, y, yaş]; yaş 60'lık karelerle sayılır ki iz her ekranda aynı boyda olsun
  for (const a of [S.aktor.p, S.aktor.e]) if (a) { for (const q of a.izL) q[2] += S.oran; a.izL.unshift([a.x + a.dx, a.y + a.dy, 0]); while (a.izL.at(-1)[2] > 8.3) a.izL.pop(); }
}

export function ciz() {
  const h = hedefler(), dk = S.son.darbe[3];
  kameraAyarla(); isikHazirla();
  if (dk > 0.5) { // darbe karesinin ilk yarısı: yalnız siluetler
    cizHedef(h.ana); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    for (const a of [S.aktor.e, S.aktor.p]) if (a && (a.kt || 0) === S.kat) aktorCiz(a);
    return sonIslem(h);
  }
  const losE = S.los; if (dk > 0) S.los = 1;
  cizSahne(h); S.los = losE;
}
function cizSahne(h) {
  const pr = parcaYaz(), sl = seritYaz();
  cizHedef(h.ana);
  gl.clearColor(0.02, 0.04, 0.05, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const A = S.arka, tamArka = A && A.oran >= 1;
  let ek = { alfa: 1 };
  if (!tamArka) {
    if (S.eskiArena) arenaCiz(S.eskiArena, 1);
    if (S.arena) ek = arenaCiz(S.arena, S.eskiArena ? S.arenaGecis : 1);
  }
  if (A) arkaCiz(A);
  if (!tamArka || A.zemin) dekalCiz();
  const akt = [S.aktor.e, S.aktor.p].filter((a) => a && (a.kt || 0) === S.kat);
  const su = S.arena?.t.zemin?.su && !A;
  if (su) for (const a of akt) aktorCiz(a, 0.82); else if (!A) akt.forEach(golgeCiz);
  // arkadan öne sıralı çizim
  const l = [];
  if (S.arena && !tamArka) for (const q of S.arena.katman) if (q.z >= -7) l.push([q.z, () => levCiz(q, q.d, ek)]);
  for (const q of levhalar) if (q.kt === S.kat && (!q.gokte || tamArka)) l.push([q.zSira ?? q.z, () => levCiz(q, q.doku, {})]);
  for (const a of akt) l.push([a.z + a.dz - 0.02, () => haleCiz(a)], [a.z + a.dz, () => aktorCiz(a)]);
  for (const q of sl) l.push([q.z, () => serCiz(q)]);
  const ze = S.aktor.e?.z ?? -2.8, zp = S.aktor.p?.z ?? 0;
  l.push([ze - 0.001, () => parCiz(pr[0])], [zp - 0.001, () => parCiz(pr[1])], [Math.max(zp + 1.2, 1.2), () => parCiz(pr[2])]);
  l.sort((a, b) => a[0] - b[0]);
  for (const q of l) q[1]();
  sonIslem(h);
}
function arkaCiz(A) {
  const u = kullan(P.arka); bagla(0, gurultu.tex); gl.uniform1i(u.uGur, 0); gl.uniform1f(u.uT, S.t * (A.hiz ?? 1)); gl.uniform1f(u.uOran, A.oran ?? 1); gl.uniform1f(u.uAsp, W / H); gl.uniform1i(u.uTip, A.tip);
  gl.uniform3fv(u.uR1, A.r1); gl.uniform3fv(u.uR2, A.r2); gl.uniform3fv(u.uR3, A.r3 || [0.02, 0.02, 0.04]); gl.uniform2f(u.uMrk, A.mx ?? 0.5, A.my ?? 0.55);
  gl.bindVertexArray(vao.dort); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}

const dV = new Float32Array(16), dG = new Float32Array(4);
function tamEkran() { gl.bindVertexArray(vao.dort); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
function sonIslem(h) {
  gl.disable(gl.BLEND);
  const kuc = (a, b, e) => { const u = kullan(P.kuc); cizHedef(b); bagla(0, a.tex); gl.uniform1i(u.uD, 0); gl.uniform2f(u.uP, 1 / a.w * 1.5, 1 / a.h * 1.5); gl.uniform1f(u.uEsik, e); tamEkran(); };
  const bul = (a, x) => { const u = kullan(P.bul); gl.uniform1i(u.uD, 0); cizHedef(x); bagla(0, a.tex); gl.uniform2f(u.uP, 1 / a.w, 0); tamEkran(); cizHedef(a); bagla(0, x.tex); gl.uniform2f(u.uP, 0, 1 / a.h); tamEkran(); };
  const o = S.son, yar = gl.getParameter ? S.arena?.t.renk?.esik ?? 0.78 : 0.78;
  kuc(h.ana, h.b1, yar); bul(h.b1, h.b1x); kuc(h.b1, h.b2, 0); bul(h.b2, h.b2x); bul(h.b2, h.b2x); kuc(h.b2, h.b3, 0); bul(h.b3, h.b3x); bul(h.b3, h.b3x);
  cizHedef(null);
  const u = kullan(P.son), r = S.arena?.t.renk || {};
  [h.ana, h.b1, h.b2, h.b3].forEach((d, i) => bagla(i, d.tex)); bagla(4, gurultu.tex);
  gl.uniform1i(u.uS, 0); gl.uniform1i(u.uB1, 1); gl.uniform1i(u.uB2, 2); gl.uniform1i(u.uB3, 3); gl.uniform1i(u.uGur, 4);
  gl.uniform2f(u.uBoy, cv.width, cv.height); gl.uniform1f(u.uT, S.t);
  dV.fill(0); dG.fill(0.1);
  for (let i = dalgalar.length - 1; i >= 0; i--) {
    const d = dalgalar[i], y = (S.t - d.t0) / d.omur;
    if (y >= 1) { dalgalar.splice(i, 1); continue; }
    const [X, Y] = ekran(d.x, d.y, d.z); dV.set([X / W, 1 - Y / H, 0.02 + d.boy * E.o(y), d.guc * (1 - y)], i * 4); dG[i] = d.en;
  }
  gl.uniform4fv(u.uDal, dV); gl.uniform1fv(u.uDalG, dG);
  gl.uniform1f(u.uIsi, o.isi + (S.arka ? 0 : r.isi || 0)); gl.uniform1f(u.uKroma, S.sade ? 0 : o.kroma); gl.uniform1f(u.uRadyal, S.sade ? 0 : o.radyal); gl.uniform2f(u.uMrk, o.hx, o.hy);
  gl.uniform1f(u.uParlak, o.darbe[3] > 0 ? (o.darbe[3] > 0.5 ? 0 : o.parlak * 0.35) : o.parlak); gl.uniform1f(u.uVin, o.vin); gl.uniform1f(u.uBant, o.bant); gl.uniform1f(u.uKarart, o.karart); gl.uniform1f(u.uGren, o.gren); gl.uniform1f(u.uCizgi, S.sade ? 0 : o.cizgi); gl.uniform1f(u.uCizgiYon, o.cizgiYon);
  const hz = o.huzme + (S.arka ? 0 : r.huzme || 0), hp = r.huzmeP; gl.uniform1f(u.uHuzme, hz); if (hp && !S.arka) { const [X, Y] = ekran(hp[0], hp[1], hp[2]); gl.uniform2f(u.uHz, X / W, 1 - Y / H); } else gl.uniform2f(u.uHz, o.hx, o.hy);
  gl.uniform1f(u.uDoy, o.doy * (r.doy ?? 1)); gl.uniform1f(u.uKont, o.kont * (r.kont ?? 1)); const kl = r.kal || [0, 0, 0], kz = r.kaz || [1, 1, 1];
  gl.uniform3f(u.uKal, o.kal[0] + kl[0], o.kal[1] + kl[1], o.kal[2] + kl[2]); gl.uniform3f(u.uKaz, o.kaz[0] * kz[0], o.kaz[1] * kz[1], o.kaz[2] * kz[2]); gl.uniform4fv(u.uFlas, o.flas); gl.uniform4fv(u.uDarbe, o.darbe); gl.uniform2f(u.uDarbeM, o.dx, o.dy);
  tamEkran();
  gl.enable(gl.BLEND);
}
// Son işlem değerlerini olağan hale döndürür
const OLAGAN = { parlak: 0.9, vin: 0.55, kroma: 0, radyal: 0, isi: 0, bant: 0, karart: 0, cizgi: 0, doy: 1, kont: 1, kal: [0, 0, 0], kaz: [1, 1, 1], huzme: 0 };
export const sonSifirla = (ms = 400) => tw(S.son, OLAGAN, ms, 'io');
// Güvenlik ağı: sıra oyuncudayken ekranda hiçbir efektin izi (bulanıklık, karartma, yavaş çekim) kalmamalı. Kalmışsa toparlar ve true döner
export function durult() {
  const fark = (o, n) => Object.entries(n).some(([a, b]) => [b].flat().some((v, i) => !(Math.abs([o[a]].flat()[i] - v) < 0.004)));
  const son = fark(S.son, OLAGAN), los = fark(S, { los: 0 }), kam = fark(S.kam, DURUS);
  if (son) sonSifirla(350); if (los) tw(S, { los: 0 }, 350); if (kam) kamSifirla(350); if (S.hiz !== 1) S.hiz = 1;
  return son || los || kam;
}
export const boyut = () => ({ W, H, F, alan });
