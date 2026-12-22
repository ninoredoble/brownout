import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Mesh, MeshLambertMaterial, ShaderMaterial } from 'three';
import type { Kit } from './kit.ts';

/** Shared by every shader that cares about who has power. */
export const uniforms = {
  uPower: { value: new Float32Array([1, 1, 1, 1, 1, 1, 1, 1, 1]) },
  uNight: { value: 0 },
  uTime: { value: 0 },
  /** 1 lights every window, for the opening. */
  uAll: { value: 0 },
  uWater: { value: new Color() },
};

/** Whether one window is lit: it needs power, dusk, and someone at home. */
const WINDOW_LIT = /* glsl */ `
  float windowLit(float delay, float power, float night, float all) {
    float home = max(all, step(0.14, fract(delay * 97.13)));
    return step(delay, power * 0.999) * smoothstep(0.12, 0.5, night + delay * 0.14) * home;
  }`;

/** The one paint everything on the island wears. */
export function townMaterial() {
  const m = new MeshLambertMaterial({ vertexColors: true, flatShading: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aMeta;\nvarying vec3 vMeta;\nvarying vec3 vAt;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMeta = aMeta;\nvAt = position;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform float uPower[9];\nuniform float uNight;\nuniform float uTime;\nuniform float uAll;\nuniform vec3 uWater;\nvarying vec3 vMeta;\nvarying vec3 vAt;' + WINDOW_LIT,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `#include <emissivemap_fragment>
        {
          int place = int(vMeta.x + 0.5);
          int kind = int(vMeta.z + 0.5);
          float power = uPower[place];
          float on = step(vMeta.y, power * 0.999);
          bool owned = place < 8;
          float dusk = smoothstep(0.08, 0.5, uNight);
          // A neighbourhood without power goes cold and flat after dark.
          if (owned) {
            float dead = dusk * (1.0 - power);
            float grey = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
            diffuseColor.rgb = mix(diffuseColor.rgb, grey * vec3(0.2, 0.27, 0.5), dead * 0.95);
          }
          if (kind == 0) {
            // Only the foot of a wall catches the light spilling from next door.
            float low = 1.0 - smoothstep(0.0, 0.5, vAt.y);
            if (owned) totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.5, 0.14) * uNight * power * (0.03 + 0.34 * low);
          } else if (kind == 1) {
            float lit = windowLit(vMeta.y, power, uNight, uAll);
            float shade = fract(vMeta.y * 31.7);
            vec3 warm = mix(vec3(1.0, 0.46, 0.06), vec3(1.0, 0.76, 0.3), shade);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.018, 0.028, 0.07), max(dusk, lit));
            totalEmissiveRadiance += warm * lit * (1.9 + 1.6 * fract(vMeta.y * 53.9));
          } else if (kind == 5) {
            // River and reservoir take the colour of the sea at that hour.
            diffuseColor.rgb *= 0.12;
            totalEmissiveRadiance += uWater * (0.9 - 0.4 * uNight);
          } else if (kind == 2) {
            float beat = 0.72 + 0.28 * sin(uTime * 5.0 + vAt.x * 6.0 + vMeta.y * 20.0);
            vec3 paint = diffuseColor.rgb;
            diffuseColor.rgb *= mix(0.25, 1.0, on) * (1.0 - 0.7 * uNight);
            totalEmissiveRadiance += paint * on * beat * (0.25 + 1.9 * uNight);
          } else if (kind == 3) {
            diffuseColor.rgb *= mix(0.3, 1.0, on);
            totalEmissiveRadiance += vec3(1.0, 0.72, 0.25) * on * uNight * 3.0;
          } else {
            totalEmissiveRadiance += vec3(1.0, 0.76, 0.36) * on * uNight * 2.4;
          }
        }`,
      );
  };
  return m;
}

/** Soft pools of light on the ground, one quad each. */
export function glowMaterial() {
  return new ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 aMeta;
      varying vec2 vUv;
      varying vec3 vMeta;
      void main() {
        vUv = uv; vMeta = aMeta;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uPower[9];
      uniform float uNight;
      uniform float uAll;
      varying vec2 vUv;
      varying vec3 vMeta;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - d), 1.6) * uNight * uPower[int(vMeta.x + 0.5)] * vMeta.z;
        gl_FragColor = vec4(1.0, 0.5, 0.1, a * (0.82 + 0.18 * uAll));
        #include <colorspace_fragment>
      }`,
  });
}

const REACH: Record<number, number> = { 1: 0.17, 2: 0.24, 3: 0.16, 4: 0.3 };

/** A cheap bloom: one soft camera-facing disc per light. */
export function halos(lights: Kit['lights']) {
  const pos: number[] = [];
  const corner: number[] = [];
  const meta: number[] = [];
  const colour: number[] = [];
  const c = new Color();
  for (const l of lights) {
    c.set(l.kind === 2 ? l.colour : '#ff9a2e');
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [-1, 1], [1, -1], [1, 1]]) {
      pos.push(l.x, l.y, l.z);
      corner.push(u, v);
      meta.push(l.place, l.delay, l.kind);
      colour.push(c.r, c.g, c.b);
    }
  }
  const geo = new BufferGeometry();
  geo.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute('aCorner', new BufferAttribute(new Float32Array(corner), 2));
  geo.setAttribute('aMeta', new BufferAttribute(new Float32Array(meta), 3));
  geo.setAttribute('aColour', new BufferAttribute(new Float32Array(colour), 3));
  const size = Object.entries(REACH).map(([k, r]) => `if (kind == ${k}) size = ${r.toFixed(2)};`).join(' ');
  const mesh = new Mesh(
    geo,
    new ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec2 aCorner; attribute vec3 aMeta; attribute vec3 aColour;
        uniform float uPower[9]; uniform float uNight; uniform float uAll;
        varying vec2 vCorner; varying vec3 vColour; varying float vOn;
        ${WINDOW_LIT}
        void main() {
          int kind = int(aMeta.z + 0.5);
          float power = uPower[int(aMeta.x + 0.5)];
          float size = 0.1; ${size}
          vOn = kind == 1 ? windowLit(aMeta.y, power, uNight, uAll) : step(aMeta.y, power * 0.999);
          vOn *= uNight * uNight * (1.0 + 0.45 * uAll);
          vCorner = aCorner; vColour = aColour;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          mv.xy += aCorner * size * step(0.001, vOn);
          mv.z += 0.12;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vCorner; varying vec3 vColour; varying float vOn;
        void main() {
          float a = pow(max(0.0, 1.0 - length(vCorner)), 2.0) * vOn * 0.62;
          gl_FragColor = vec4(vColour, a);
          #include <colorspace_fragment>
        }`,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}
