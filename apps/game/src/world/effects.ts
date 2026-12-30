import * as THREE from "three";
import { dotTexture, uniforms } from "./materials";

/* ---------------------------------------------------------------- Water */
export function water(w: number, d: number, o: { deep: string; shallow: string; foam?: string; amp?: number; opacity?: number; seg?: number; glint?: string }) {
  const seg = o.seg ?? 40;
  const mat = new THREE.ShaderMaterial({
    transparent: (o.opacity ?? 1) < 1, fog: true, side: THREE.DoubleSide,
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: uniforms.uTime, uDeep: { value: new THREE.Color(o.deep) }, uShallow: { value: new THREE.Color(o.shallow) }, uFoam: { value: new THREE.Color(o.foam ?? "#dff1ee") }, uGlint: { value: new THREE.Color(o.glint ?? "#ffd9a0") }, uAmp: { value: o.amp ?? 0.12 }, uAmp2: { value: o.amp ?? 0.12 }, uOp: { value: o.opacity ?? 1 } },
    vertexShader: `#include <fog_pars_vertex>
uniform float uTime;uniform float uAmp;varying vec3 vW;varying float vH;
float wv(vec2 p){return sin(p.x*.55+uTime*.9)*.5+sin(p.y*.8-uTime*.7+p.x*.3)*.35+sin((p.x+p.y)*1.7+uTime*1.6)*.15;}
void main(){vec3 p=position;vec4 w=modelMatrix*vec4(p,1.);vH=wv(w.xz);w.y+=vH*uAmp;vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `#include <common>
#include <fog_pars_fragment>
uniform vec3 uDeep,uShallow,uFoam,uGlint;uniform float uTime,uOp,uAmp2;varying vec3 vW;varying float vH;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vW.xz;float a=n2(p*1.3+vec2(uTime*.25,-uTime*.18)),b=n2(p*2.9-vec2(uTime*.35,uTime*.2));
float cell=smoothstep(.5,.56,a*.6+b*.45)-smoothstep(.58,.68,a*.6+b*.45);
vec3 c=mix(uDeep,uShallow,smoothstep(-.8,.9,vH+a*.6-.3));float far=smoothstep(60.,8.,distance(cameraPosition,vW));c+=uFoam*cell*(.045+min(uAmp2,.2)*.4)*far;
c=mix(c,uFoam,smoothstep(.86,1.05,vH*.5+.45+b*.22)*.22*far);
vec3 v=normalize(cameraPosition-vW);float fres=pow(1.-max(v.y,0.),4.);c+=mix(uShallow,uGlint,.25)*fres*.2;c+=uGlint*smoothstep(.93,1.,n2(p*vec2(6.,14.)+uTime*.9))*.3*far;
gl_FragColor=vec4(c,uOp);
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d, seg, Math.max(4, Math.round((seg * d) / w))).rotateX(-Math.PI / 2), mat);
  m.renderOrder = (o.opacity ?? 1) < 1 ? 2 : 0;
  return m;
}

/* ---------------------------------------------------------------- Sky */
export function sky(top: string, mid: string, low: string, o: { stars?: number; moon?: [number, number]; clouds?: number } = {}) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(top) }, b: { value: new THREE.Color(mid) }, c: { value: new THREE.Color(low) }, uStars: { value: o.stars ?? 0 }, uClouds: { value: o.clouds ?? 0 }, uMoon: { value: new THREE.Vector3(...(o.moon ? [Math.sin(o.moon[0]) * Math.cos(o.moon[1]), Math.sin(o.moon[1]), -Math.cos(o.moon[0]) * Math.cos(o.moon[1])] : [0, -2, 0]) as [number, number, number]) }, uFlash: { value: 0 }, uTime: uniforms.uTime },
    vertexShader: "varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}",
    fragmentShader: `varying vec3 d;uniform vec3 a,b,c,uMoon;uniform float uStars,uClouds,uFlash,uTime;
float h(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
void main(){vec3 v=normalize(d);float y=v.y;vec3 col=mix(c,b,smoothstep(-.05,.22,y));col=mix(col,a,smoothstep(.18,.75,y));
vec3 s=floor(v*90.);vec3 sf=fract(v*90.)-.5;float st=step(.9955,h(s))*smoothstep(.05,.3,y)*smoothstep(.3,.02,length(sf-(vec3(h(s+1.),h(s+2.),h(s+3.))-.5)*.4))*(.5+h(s+5.));col+=st*uStars*(.6+.4*sin(uTime*2.+h(s+7.)*40.));
float m=dot(v,normalize(uMoon));col+=vec3(1.,.95,.82)*(smoothstep(.9985,.9992,m)*.9+pow(max(m,0.),220.)*.35+pow(max(m,0.),18.)*.10);
float cl=n(vec3(v.xz/(abs(y)+.25)*2.2+uTime*.02,uTime*.02))*.6+n(vec3(v.xz/(abs(y)+.25)*5.+uTime*.03,3.))*.4;float k=smoothstep(.45,.8,cl)*uClouds*smoothstep(-.02,.25,y);
col=mix(col,mix(b,c,.4)*1.15,k*.7);col+=uFlash*vec3(.55,.62,.75)*(.4+k);
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(60, 32, 20), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  return m;
}

/* ---------------------------------------------------------------- Particles */
export type Weather = "rain" | "dust" | "embers" | "fireflies" | "snow" | "spray" | "motes" | "bubbles" | "leaves";
const W: Record<Weather, { color: string; size: number; n: number; v: [number, number, number]; wob: number; op: number; add: boolean; streak?: number }> = {
  rain: { color: "#a9c4d6", size: 0.05, n: 900, v: [-2.4, -15, 0.8], wob: 0, op: 0.5, add: false, streak: 0.55 },
  dust: { color: "#ffe3b0", size: 0.035, n: 160, v: [0.05, -0.02, 0.03], wob: 0.35, op: 0.5, add: true },
  motes: { color: "#bfe4e8", size: 0.045, n: 140, v: [0.03, 0.07, 0.02], wob: 0.5, op: 0.55, add: true },
  embers: { color: "#ff9a3d", size: 0.05, n: 60, v: [0.15, 0.9, 0], wob: 0.5, op: 0.9, add: true },
  fireflies: { color: "#d8ff8a", size: 0.09, n: 46, v: [0.05, 0.02, 0.05], wob: 1.3, op: 0.9, add: true },
  snow: { color: "#ffffff", size: 0.06, n: 400, v: [0.4, -1.1, 0.1], wob: 0.6, op: 0.8, add: false },
  spray: { color: "#dcefef", size: 0.08, n: 180, v: [-1.8, 0.8, 1], wob: 0.4, op: 0.35, add: false },
  bubbles: { color: "#bdeeee", size: 0.05, n: 80, v: [0, 0.5, 0], wob: 0.3, op: 0.5, add: true },
  leaves: { color: "#b7a05a", size: 0.09, n: 60, v: [-0.8, -0.6, 0.2], wob: 0.9, op: 0.9, add: false },
};
/** Weather inside a box, animated entirely on the GPU. */
export function weather(kind: Weather, size: [number, number, number], density = 1, at: [number, number, number] = [0, 0, 0]) {
  const p = W[kind], n = Math.round(p.n * density), line = !!p.streak;
  const pos = new Float32Array(n * 3 * (line ? 2 : 1)), rnd = new Float32Array(n * (line ? 2 : 1)), end = new Float32Array(n * (line ? 2 : 1));
  for (let i = 0; i < n; i++) {
    const x = Math.random() * size[0], y = Math.random() * size[1], z = Math.random() * size[2], r = Math.random();
    for (let e = 0; e < (line ? 2 : 1); e++) { const k = line ? i * 2 + e : i; pos.set([x, y, z], k * 3); rnd[k] = r; end[k] = e; }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("r", new THREE.BufferAttribute(rnd, 1)); g.setAttribute("e", new THREE.BufferAttribute(end, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: p.add ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uTime: uniforms.uTime, uV: { value: new THREE.Vector3(...p.v) }, uS: { value: new THREE.Vector3(...size) }, uW: { value: p.wob }, uC: { value: new THREE.Color(p.color) }, uO: { value: p.op }, uP: { value: p.size }, uL: { value: p.streak ?? 0 }, map: { value: dotTexture() }, uH: { value: 800 } },
    vertexShader: `attribute float r;attribute float e;uniform float uTime,uW,uP,uL,uH;uniform vec3 uV,uS;varying float a;
void main(){float t=uTime*(.7+r*.6)+r*50.;vec3 p=mod(position+uV*t,uS);p+=uW*vec3(sin(t*.9+r*30.),sin(t*.7+r*17.)*.6,cos(t*.8+r*23.));p-=vec3(uS.x*.5,0.,uS.z*.5);
p+=normalize(uV)*uL*e;vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;gl_PointSize=uP*uH/max(.5,-m.z);
float edge=min(min(p.y,uS.y-p.y)*2.,1.);a=clamp(edge,0.,1.)*(.55+.45*sin(t*2.1+r*40.))*(1.-e*.9);}`,
    fragmentShader: line ? "uniform vec3 uC;uniform float uO;varying float a;void main(){gl_FragColor=vec4(uC,uO*a);}" : "uniform vec3 uC;uniform float uO;uniform sampler2D map;varying float a;void main(){float m=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(uC,uO*a*m);}",
  });
  const o = line ? new THREE.LineSegments(g, mat) : new THREE.Points(g, mat);
  o.frustumCulled = false; o.renderOrder = 5; o.position.set(...at);
  return o;
}

/** One-shot puffs: steam, splashes, feathers, sparks, stars. */
export class Bursts {
  readonly points: THREE.Points;
  private n = 260; private next = 0;
  private pos = new Float32Array(this.n * 3); private vel = new Float32Array(this.n * 3); private life = new Float32Array(this.n); private max = new Float32Array(this.n); private col = new Float32Array(this.n * 3); private siz = new Float32Array(this.n); private grav = new Float32Array(this.n);
  constructor() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(this.pos, 3)); g.setAttribute("c", new THREE.BufferAttribute(this.col, 3)); g.setAttribute("s", new THREE.BufferAttribute(this.siz, 1)); g.setAttribute("l", new THREE.BufferAttribute(this.life, 1));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { map: { value: dotTexture() }, uH: { value: 800 } },
      vertexShader: "attribute vec3 c;attribute float s;attribute float l;varying vec4 v;uniform float uH;void main(){vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=s*uH/max(.5,-m.z);v=vec4(c,clamp(l*2.,0.,1.));}",
      fragmentShader: "uniform sampler2D map;varying vec4 v;void main(){float a=texture2D(map,gl_PointCoord).a;gl_FragColor=vec4(v.rgb*1.3,smoothstep(0.,.5,a)*v.a);}",
    }));
    this.points.frustumCulled = false; this.points.renderOrder = 6;
  }
  spawn(kind: string, x: number, y: number, z: number, count = 26) {
    const k = ({ sparks: ["#ffd27a", 4, 0.09, 9, 0.6], steam: ["#dfe9ea", 1.2, 0.5, -0.8, 1.4], splash: ["#bfe3e6", 3.4, 0.12, 9, 0.8], feathers: ["#f0c55e", 1.6, 0.12, 1.2, 1.5], crumbs: ["#d9a766", 2.4, 0.08, 8, 0.8], stars: ["#ffe7a3", 2.6, 0.14, -0.4, 1.4], petals: ["#e9a0b4", 1.5, 0.12, 0.8, 1.7] } as Record<string, [string, number, number, number, number]>)[kind] ?? ["#ffffff", 2, 0.1, 4, 0.8];
    const c = new THREE.Color(k[0]);
    for (let i = 0; i < count; i++) {
      const j = this.next = (this.next + 1) % this.n, a = Math.random() * Math.PI * 2, u = Math.random();
      this.pos.set([x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3], j * 3);
      this.vel.set([Math.cos(a) * k[1] * u * 0.6, k[1] * (0.5 + Math.random() * 0.7), Math.sin(a) * k[1] * u * 0.6], j * 3);
      const sh = 0.8 + Math.random() * 0.4; this.col.set([c.r * sh, c.g * sh, c.b * sh], j * 3);
      this.max[j] = this.life[j] = k[4] * (0.6 + Math.random() * 0.6); this.siz[j] = k[2] * (0.6 + Math.random() * 0.8); this.grav[j] = k[3];
    }
  }
  update(dt: number) {
    let live = false;
    for (let j = 0; j < this.n; j++) {
      if (this.life[j] <= 0) continue;
      live = true;
      this.life[j] -= dt; this.vel[j * 3 + 1] -= this.grav[j] * dt;
      for (let a = 0; a < 3; a++) this.pos[j * 3 + a] += this.vel[j * 3 + a] * dt;
      if (this.life[j] <= 0) this.siz[j] = 0;
    }
    this.points.visible = live;
    if (live) for (const n of ["position", "c", "s", "l"]) this.points.geometry.getAttribute(n).needsUpdate = true;
  }
}
