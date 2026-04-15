import * as THREE from 'three'
import { useAppStore } from '../../store/useAppStore'
import { resolveVisualState } from './reactive-mapper'

const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`

const fragmentShader = `
precision highp float;

varying vec2 vUv;

uniform vec2 uResolution;
uniform float uTime;
uniform float uSceneMode;
uniform vec4 uPrimary;
uniform vec4 uSecondary;

uniform float uGlitchAmount;
uniform float uGlitchJitter;
uniform float uNoiseAmount;
uniform float uGrainAmount;
uniform float uOscillatorSpeed;
uniform float uOscillatorDensity;
uniform float uDisplacementAmount;
uniform float uHueShift;
uniform float uSaturation;
uniform float uTemperature;
uniform float uColorWarp;
uniform float uFeedbackAmount;
uniform float uBloomAmount;
uniform float uScanlines;
uniform float uPosterize;
uniform float uContrast;
uniform float uExposure;
uniform float uSafeClamp;
uniform vec4 uSignalA;
uniform vec4 uSignalB;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

float fbm(vec2 p) {
  float total = 0.0;
  float amplitude = 0.5;
  for (int i = 0; i < 5; i++) {
    total += noise(p) * amplitude;
    p *= 2.02;
    amplitude *= 0.52;
  }
  return total;
}

mat3 hueRotate(float angle) {
  float s = sin(angle);
  float c = cos(angle);
  return mat3(
    0.299 + 0.701 * c + 0.168 * s, 0.587 - 0.587 * c + 0.330 * s, 0.114 - 0.114 * c - 0.497 * s,
    0.299 - 0.299 * c - 0.328 * s, 0.587 + 0.413 * c + 0.035 * s, 0.114 - 0.114 * c + 0.292 * s,
    0.299 - 0.300 * c + 1.250 * s, 0.587 - 0.588 * c - 1.050 * s, 0.114 + 0.886 * c - 0.203 * s
  );
}

vec3 palette(float t) {
  vec3 a = uPrimary.xyz;
  vec3 b = uSecondary.xyz;
  vec3 c = vec3(0.95, 0.72, 0.58);
  vec3 d = vec3(0.1, 0.2, 0.4);
  return a + b * cos(6.28318 * (c * t + d));
}

void main() {
  vec2 uv = vUv;
  vec2 centered = uv * 2.0 - 1.0;
  float time = uTime;

  float rms = uSignalA.x;
  float peak = uSignalA.y;
  float low = uSignalA.z;
  float mid = uSignalA.w;
  float high = uSignalB.x;
  float onset = uSignalB.y;
  float macro1 = uSignalB.z;
  float macro2 = uSignalB.w;

  float displacement = fbm(centered * (2.8 + uNoiseAmount * 2.0) + vec2(time * 0.18, -time * 0.12));
  displacement += sin((centered.y + time * (0.4 + uOscillatorSpeed)) * (8.0 + 18.0 * uOscillatorDensity)) * 0.5 + 0.5;
  uv += (displacement - 0.5) * (0.12 + uDisplacementAmount * 0.22);

  float glitchMask = step(0.72 - uGlitchAmount * 0.3, noise(vec2(uv.y * 24.0, floor(time * 14.0))));
  uv.x += glitchMask * (noise(vec2(time * 12.0, uv.y * 6.0)) - 0.5) * (0.14 + uGlitchJitter * 0.18);

  float field = fbm(uv * (3.2 + uNoiseAmount * 2.4) + vec2(time * 0.1, time * -0.08));
  float bands = sin((uv.y + field * 0.25) * (22.0 + uScanlines * 120.0) + time * 1.4) * 0.5 + 0.5;
  float pulse = sin(time * (1.0 + uOscillatorSpeed * 4.0) + uv.x * (8.0 + uOscillatorDensity * 18.0));
  float wave = pulse * 0.5 + 0.5;

  float sceneBlendA = smoothstep(0.0, 1.0, 1.0 - abs(uSceneMode - 0.0));
  float sceneBlendB = smoothstep(0.0, 1.0, 1.0 - abs(uSceneMode - 1.0));
  float sceneBlendC = smoothstep(0.0, 1.0, 1.0 - abs(uSceneMode - 2.0));

  float layerGlitch = field * (0.7 + high * 1.2) + glitchMask * (0.4 + uGlitchAmount * 0.9);
  float layerCrt = bands * (0.4 + mid * 0.9) + abs(sin(uv.x * 18.0 + time * 0.45)) * 0.26;
  float layerBloom = wave * (0.45 + rms * 1.1) + field * (0.28 + uBloomAmount * 0.6);

  float composite = layerGlitch * sceneBlendA + layerCrt * sceneBlendB + layerBloom * sceneBlendC;
  composite += onset * 0.22 + peak * 0.12;

  vec3 color = palette(composite + uColorWarp * 0.2 + macro1 * 0.1);
  color *= 0.5 + composite * uExposure;

  vec2 chroma = vec2(0.005 + uColorWarp * 0.024, 0.0);
  float channelOffset = noise(uv * 32.0 + time) * uGlitchAmount * 0.04;
  color.r += fbm((uv + chroma + channelOffset) * 5.0 + time * 0.1) * 0.18;
  color.b += fbm((uv - chroma - channelOffset) * 4.0 - time * 0.08) * 0.18;

  float bloom = smoothstep(0.46, 1.0, composite) * (0.25 + uBloomAmount * 0.8);
  color += bloom * vec3(1.0, 0.74 + uTemperature * 0.2, 0.55);
  color = hueRotate(uHueShift * 3.14159) * color;

  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color = mix(vec3(luma), color, uSaturation);
  color *= mix(vec3(0.9, 0.95, 1.0), vec3(1.18, 0.94, 0.82), uTemperature);

  float grain = (hash(gl_FragCoord.xy + vec2(time * 60.0, time * 15.0)) - 0.5) * (0.06 + uGrainAmount * 0.22);
  color += grain;

  if (uPosterize > 0.001) {
    float levels = mix(24.0, 5.0, clamp(uPosterize, 0.0, 1.0));
    color = floor(color * levels) / levels;
  }

  color = (color - 0.5) * uContrast + 0.5;
  color = clamp(color, 0.0, uSafeClamp + macro2 * 0.08);

  float vignette = smoothstep(1.26, 0.18, dot(centered, centered));
  color *= vignette;

  gl_FragColor = vec4(color, 1.0);
}
`

const palettes = {
  'glitch-field': {
    primary: new THREE.Vector4(0.12, 0.58, 0.64, 1),
    secondary: new THREE.Vector4(0.68, 0.23, 0.12, 1),
  },
  'broken-crt': {
    primary: new THREE.Vector4(0.08, 0.82, 0.38, 1),
    secondary: new THREE.Vector4(0.12, 0.22, 0.12, 1),
  },
  'analog-bloom-noise': {
    primary: new THREE.Vector4(0.81, 0.42, 0.18, 1),
    secondary: new THREE.Vector4(0.14, 0.16, 0.48, 1),
  },
} as const

export class VisualEngine {
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.OrthographicCamera
  private material: THREE.ShaderMaterial
  private mesh: THREE.Mesh
  private animationFrame = 0
  private startTime = performance.now()
  private frameCounter = 0
  private lastFpsTick = performance.now()
  private currentSceneMode = 0
  private resizeObserver: ResizeObserver

  constructor(container: HTMLDivElement, onFps: (fps: number) => void) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(container.clientWidth, container.clientHeight)

    this.scene = new THREE.Scene()
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uResolution: { value: new THREE.Vector2(container.clientWidth, container.clientHeight) },
        uTime: { value: 0 },
        uSceneMode: { value: 0 },
        uPrimary: { value: palettes['glitch-field'].primary.clone() },
        uSecondary: { value: palettes['glitch-field'].secondary.clone() },
        uGlitchAmount: { value: 0.48 },
        uGlitchJitter: { value: 0.28 },
        uNoiseAmount: { value: 0.56 },
        uGrainAmount: { value: 0.4 },
        uOscillatorSpeed: { value: 0.24 },
        uOscillatorDensity: { value: 0.52 },
        uDisplacementAmount: { value: 0.38 },
        uHueShift: { value: 0.08 },
        uSaturation: { value: 0.82 },
        uTemperature: { value: 0.38 },
        uColorWarp: { value: 0.22 },
        uFeedbackAmount: { value: 0.44 },
        uBloomAmount: { value: 0.34 },
        uScanlines: { value: 0.5 },
        uPosterize: { value: 0.18 },
        uContrast: { value: 1.12 },
        uExposure: { value: 1.0 },
        uSafeClamp: { value: 0.84 },
        uSignalA: { value: new THREE.Vector4() },
        uSignalB: { value: new THREE.Vector4() },
      },
    })

    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.material)
    this.scene.add(this.mesh)
    container.appendChild(this.renderer.domElement)

    this.resizeObserver = new ResizeObserver(() => {
      const width = container.clientWidth
      const height = container.clientHeight
      this.renderer.setSize(width, height)
      this.material.uniforms.uResolution.value.set(width, height)
    })
    this.resizeObserver.observe(container)

    const tick = () => {
      const state = useAppStore.getState()
      const visualState = resolveVisualState(
        state.currentPreset,
        state.signals.audio,
        state.signals.midi,
        state.safeMode,
      )

      const elapsed = (performance.now() - this.startTime) * 0.001
      this.material.uniforms.uTime.value = elapsed
      this.material.uniforms.uSceneMode.value = this.currentSceneMode
      this.material.uniforms.uGlitchAmount.value = visualState.params.glitchAmount
      this.material.uniforms.uGlitchJitter.value = visualState.params.glitchJitter
      this.material.uniforms.uNoiseAmount.value = visualState.params.noiseAmount
      this.material.uniforms.uGrainAmount.value = visualState.params.grainAmount
      this.material.uniforms.uOscillatorSpeed.value = visualState.params.oscillatorSpeed
      this.material.uniforms.uOscillatorDensity.value = visualState.params.oscillatorDensity
      this.material.uniforms.uDisplacementAmount.value = visualState.params.displacementAmount
      this.material.uniforms.uHueShift.value = visualState.params.hueShift
      this.material.uniforms.uSaturation.value = visualState.params.saturation
      this.material.uniforms.uTemperature.value = visualState.params.temperature
      this.material.uniforms.uColorWarp.value = visualState.params.colorWarp
      this.material.uniforms.uFeedbackAmount.value = visualState.params.feedbackAmount
      this.material.uniforms.uBloomAmount.value = visualState.params.bloomAmount
      this.material.uniforms.uScanlines.value = visualState.params.scanlines
      this.material.uniforms.uPosterize.value = visualState.params.posterize
      this.material.uniforms.uContrast.value = visualState.params.contrast
      this.material.uniforms.uExposure.value = visualState.params.exposure
      this.material.uniforms.uSafeClamp.value = visualState.params.safeClamp
      this.material.uniforms.uSignalA.value.set(
        visualState.signals.rms,
        visualState.signals.peak,
        visualState.signals.low,
        visualState.signals.mid,
      )
      this.material.uniforms.uSignalB.value.set(
        visualState.signals.high,
        visualState.signals.onset,
        visualState.signals.macro1,
        visualState.signals.macro2,
      )

      this.renderer.render(this.scene, this.camera)

      this.frameCounter += 1
      const now = performance.now()
      if (now - this.lastFpsTick >= 1000) {
        onFps(Math.round((this.frameCounter * 1000) / (now - this.lastFpsTick)))
        this.frameCounter = 0
        this.lastFpsTick = now
      }

      this.animationFrame = requestAnimationFrame(tick)
    }

    tick()
  }

  setScene(sceneId: 'glitch-field' | 'broken-crt' | 'analog-bloom-noise') {
    this.currentSceneMode =
      sceneId === 'glitch-field' ? 0 : sceneId === 'broken-crt' ? 1 : 2
    this.material.uniforms.uPrimary.value.copy(palettes[sceneId].primary)
    this.material.uniforms.uSecondary.value.copy(palettes[sceneId].secondary)
  }

  dispose() {
    cancelAnimationFrame(this.animationFrame)
    this.resizeObserver.disconnect()
    this.mesh.geometry.dispose()
    this.material.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
