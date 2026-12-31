import * as THREE from "three";
import type { Quality } from "./materials";

/** Somebody who moves by themselves: blurred by how *they* moved, not by how the room did. */
export interface Runner { now: THREE.Vector3; was: THREE.Vector3; r: number; h: number }
const MOST = 4;
/**
 * Motion blur, the way a film camera has it. The picture is drawn once with its depth; then every dot is smeared along
 * the way it travelled since the last frame. The world smears when the camera moves; people smear when they run.
 */
export class Film {
  private rt: THREE.WebGLRenderTarget; private quad: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private scene = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private was = new THREE.Matrix4(); private vp = new THREE.Matrix4(); private fresh = true; private size = new THREE.Vector2();
  /** 0 is none, 1 is a shutter that stays open for the whole frame. */
  amount = 0.62;
  constructor(readonly gl: THREE.WebGLRenderer, q: Quality) {
    const depth = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); depth.minFilter = depth.magFilter = THREE.NearestFilter;
    this.rt = new THREE.WebGLRenderTarget(4, 4, { depthTexture: depth, samples: q === "high" ? 4 : 2, colorSpace: THREE.SRGBColorSpace });
    this.rt.texture.internalFormat = "RGBA8";
    // Colours go into the picture exactly as they would onto the screen, so nothing looks different when nothing moves.
    (this.rt as unknown as { isXRRenderTarget: boolean }).isXRRenderTarget = true;
    const n = q === "high" ? 11 : 7;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { tex: { value: this.rt.texture }, deep: { value: depth }, inv: { value: new THREE.Matrix4() }, was: { value: this.was }, k: { value: 0 }, px: { value: new THREE.Vector2(1, 1) }, now3: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, was3: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) } },
      vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `precision highp float;varying vec2 v;uniform sampler2D tex;uniform highp sampler2D deep;uniform mat4 inv,was;uniform float k;uniform vec2 px;uniform vec4 now3[${MOST}],was3[${MOST}];
vec2 travel(vec2 p,out float held){float d=texture2D(deep,p).r;vec4 w=inv*vec4(vec3(p,d)*2.-1.,1.);w/=w.w;held=0.;
for(int i=0;i<${MOST};i++){vec3 o=w.xyz-now3[i].xyz;float r=now3[i].w;if(r>0.&&o.x*o.x+o.z*o.z<r*r&&o.y>.05&&o.y<was3[i].w){w.xyz-=now3[i].xyz-was3[i].xyz;held=1.;break;}}
vec4 q=was*vec4(w.xyz,1.);return p-(q.xy/q.w*.5+.5);}
void main(){vec4 c=texture2D(tex,v);float held;vec2 m=travel(v,held)*k;float l=length(m/px);if(l<.75){gl_FragColor=vec4(c.rgb,1.);return;}
m*=min(1.,26./l);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;vec3 s=c.rgb;float n=1.;
for(int i=0;i<${n - 1};i++){float t=(float(i)+.5+j)/${(n - 1).toFixed(1)}-.5;vec2 p=clamp(v+m*t,vec2(.001),vec2(.999));float o;travel(p,o);
/* Somebody standing out against a moving background keeps a clean edge. */
float w=o==held?1.:.12;s+=texture2D(tex,p).rgb*w;n+=w;}
gl_FragColor=vec4(s/n,1.);}`,
    }));
    this.quad.frustumCulled = false; this.scene.add(this.quad);
  }
  /** The next picture has nothing to do with the last one: a cut, or a new room. */
  cut() { this.fresh = true; }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, who: Runner[], dt: number) {
    const gl = this.gl, u = this.quad.material.uniforms; gl.getDrawingBufferSize(this.size); if (this.rt.width !== this.size.x || this.rt.height !== this.size.y) { this.rt.setSize(this.size.x, this.size.y); u.px.value.set(1 / this.size.x, 1 / this.size.y); this.fresh = true; }
    cam.updateMatrixWorld(); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); if (this.fresh) this.was.copy(this.vp);
    // The same smear for the same speed, whether the machine draws thirty or a hundred frames a second.
    u.k.value = this.fresh ? 0 : this.amount * Math.min(1.6, 1 / 60 / Math.max(0.004, dt)) * 1.5; u.inv.value.copy(this.vp).invert();
    for (let i = 0; i < MOST; i++) { const w = who[i]; if (w) { u.now3.value[i].set(w.now.x, w.now.y, w.now.z, w.r); u.was3.value[i].set(w.was.x, w.was.y, w.was.z, w.h); } else u.now3.value[i].set(0, 0, 0, 0); }
    gl.setRenderTarget(this.rt); gl.render(scene, cam); gl.setRenderTarget(null); const calls = gl.info.render.calls; gl.render(this.scene, this.cam); void calls;
    this.was.copy(this.vp); this.fresh = false;
  }
  free() { this.rt.depthTexture?.dispose(); this.rt.dispose(); this.quad.geometry.dispose(); this.quad.material.dispose(); }
}
