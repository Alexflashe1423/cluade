import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { W, H, jpInit } from '../v3/lib.js';
import { SHOTS } from './shots.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4 });
const composer = new EffectComposer(renderer, rt);
const renderPass = new RenderPass(new THREE.Scene(), new THREE.PerspectiveCamera());
composer.addPass(renderPass);
const SANITIZE = new ShaderPass({ uniforms: { tDiffuse: { value: null } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 v = c.rgb; if (!(v.r == v.r) || !(v.g == v.g) || !(v.b == v.b)) v = vec3(0.0); gl_FragColor = vec4(clamp(v, 0.0, 10.0), 1.0); }' });
composer.addPass(SANITIZE);   // HDR specular spikes (sun on water) can overflow half-float -> NaN; bloom would smear it everywhere
const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.18, 0.55, 0.9);
composer.addPass(bloom);
// soft "game cinematic" grade: gentle warmth, mild saturation, light vignette — no harsh contrast or dithering
const GRADE = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, warm: { value: new THREE.Vector3(1.02, 1.0, 0.97) }, sat: { value: 1.06 }, vign: { value: 0.18 }, lift: { value: 0.0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform vec3 warm; uniform float sat, vign, lift; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); vec3 col = c.rgb * warm;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722)); col = mix(vec3(l), col, sat);
      col += lift * (1.0 - col);
      vec2 d = vUv - 0.5; col *= 1.0 - vign * dot(d, d) * 2.2;
      gl_FragColor = vec4(col, c.a); }`,
});
composer.addPass(GRADE);
composer.addPass(new OutputPass());

let CUR = null;
const ready = Promise.all([jpInit()]);
window.setupShot = async (i) => {
  await ready;
  if (CUR && CUR.dispose) CUR.dispose();
  CUR = await SHOTS[i](renderer);
  renderPass.scene = CUR.scene; renderPass.camera = CUR.cam;
  const g = CUR.grade || {};
  renderer.toneMappingExposure = g.exposure ?? 1.0;
  bloom.strength = g.bloom ?? 0.18; bloom.threshold = g.thresh ?? 0.9; bloom.enabled = !window.NOBLOOM;
  GRADE.uniforms.warm.value.set(...(g.warm || [1.02, 1.0, 0.97])); GRADE.uniforms.sat.value = g.sat ?? 1.06; GRADE.uniforms.vign.value = g.vign ?? 0.18;
  return CUR.dur;
};
window.renderAt = (t) => {
  CUR.update(t);
  composer.render();
  return renderer.domElement.toDataURL('image/png');
};
window.APP_READY = true;
