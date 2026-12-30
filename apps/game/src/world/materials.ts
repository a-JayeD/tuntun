import * as THREE from "three";

export type Quality = "low" | "medium" | "high";
/** Shared by every solid surface: one uniform change relights the rim of the whole world. */
export const uniforms = { uRim: { value: new THREE.Color("#7fa6c4") }, uRimPower: { value: 0.35 }, uTime: { value: 0 }, uGrain: { value: 1 }, uWet: { value: 0 } };

const NOISE = /* glsl */ `
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vnoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

/** Painted-model look: vertex colour, a little brushwork in object space, and a soft rim that separates things from the dark. */
function paint(mat: THREE.MeshLambertMaterial, grain: boolean) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vObj;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec3 vObj;uniform vec3 uRim;uniform float uRimPower;uniform float uGrain;${grain ? NOISE : ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n${grain ? "float g = vnoise(vObj*vec3(2.2,5.,2.2))*.6 + vnoise(vObj*vec3(9.,17.,9.))*.4; diffuseColor.rgb *= 1. + (g-.5)*.34*uGrain;" : ""}`)
      .replace("#include <opaque_fragment>", `float rim = pow(1. - saturate(dot(normalize(vViewPosition), normal)), 3.);\noutgoingLight += uRim * rim * uRimPower * (diffuseColor.rgb*.7+.3);\n#include <opaque_fragment>`);
  };
  mat.customProgramCacheKey = () => `paint${grain}`;
  return mat;
}
export interface Mats { solid: THREE.Material; flat: THREE.Material; glow: THREE.Material; glass: THREE.Material; wall: THREE.Material; skin: THREE.Material }
let cache: { q: Quality; m: Mats } | null = null;
export function materials(q: Quality): Mats {
  if (cache?.q === q) return cache.m;
  const grain = q !== "low";
  const m: Mats = {
    solid: paint(new THREE.MeshLambertMaterial({ vertexColors: true }), grain),
    flat: paint(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }), grain),
    // Seen from inside only, so the camera can look into a room through its nearest walls.
    wall: paint(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.FrontSide }), grain),
    skin: paint(new THREE.MeshLambertMaterial({ vertexColors: true }), false),
    glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
    glass: new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }),
  };
  cache = { q, m };
  return m;
}

/** A soft round glow, drawn once and shared by every lamp, spark and eye. */
let dot: THREE.DataTexture | null = null;
export function dotTexture() {
  if (dot) return dot;
  const n = 64, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const d = Math.min(1, Math.hypot(x - 31.5, y - 31.5) / 31.5), v = (1 - d) ** 2.4 * 255, i = (y * n + x) * 4;
    data[i] = data[i + 1] = data[i + 2] = 255; data[i + 3] = v;
  }
  dot = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  dot.magFilter = THREE.LinearFilter; dot.minFilter = THREE.LinearFilter; dot.needsUpdate = true;
  return dot;
}
export function glow(color: THREE.ColorRepresentation, size: number, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTexture(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(size);
  return s;
}
export function blob(radius: number, opacity = 0.42) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: dotTexture(), color: "#04070c", transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.renderOrder = 1;
  return m;
}
/** A cone of light in misty air. */
export function beam(color: THREE.ColorRepresentation, length: number, r0: number, r1: number, strength = 0.35) {
  const g = new THREE.CylinderGeometry(r1, r0, length, 24, 1, true);
  g.translate(0, length / 2, 0);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    uniforms: { c: { value: new THREE.Color(color) }, k: { value: strength }, uTime: uniforms.uTime },
    vertexShader: "varying vec2 vUv;varying vec3 vN;varying vec3 vV;void main(){vUv=uv;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}",
    fragmentShader: "varying vec2 vUv;varying vec3 vN;varying vec3 vV;uniform vec3 c;uniform float k;uniform float uTime;void main(){float e=pow(abs(dot(vN,vV)),1.6);float a=k*e*pow(1.-vUv.y,1.3)*(.86+.14*sin(vUv.y*24.-uTime*1.4));gl_FragColor=vec4(c*a,a);}",
  });
  return new THREE.Mesh(g, m);
}
