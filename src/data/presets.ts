import type { PatchNode, ScenePreset } from '../types'

const sharedNodes: PatchNode[] = [
  {
    id: 'audio-input',
    type: 'audio-input',
    label: 'Audio Input',
    description: 'Capta nivel y dinamica desde microfono o linea.',
    category: 'input',
    position: { x: 36, y: 210 },
    params: { inputGain: 1, smoothing: 0.82 },
  },
  {
    id: 'spectral-bands',
    type: 'spectral-bands',
    label: 'Beat / Bands',
    description: 'Graves, medios, agudos y onset listos para mapear.',
    category: 'analysis',
    position: { x: 224, y: 210 },
    params: { lowWeight: 1, midWeight: 1, highWeight: 1 },
  },
  {
    id: 'midi-input',
    type: 'midi-input',
    label: 'MIDI CC / Note',
    description: 'Entrada expresiva para macros y gestos manuales.',
    category: 'input',
    position: { x: 224, y: 72 },
    params: { macro1Cc: 1, macro2Cc: 2, macro3Cc: 3 },
  },
  {
    id: 'feedback',
    type: 'feedback',
    label: 'Feedback',
    description: 'Crea memoria, ghosting y arrastre temporal.',
    category: 'visual',
    position: { x: 434, y: 112 },
    params: { amount: 0.44 },
  },
  {
    id: 'glitch',
    type: 'glitch',
    label: 'Glitch',
    description: 'Jitter, slicing y errores de sincronizacion.',
    category: 'visual',
    position: { x: 434, y: 286 },
    params: { amount: 0.48, jitter: 0.28 },
  },
  {
    id: 'noise-field',
    type: 'noise-field',
    label: 'Noise Field',
    description: 'Textura procedural, grano y turbulencia.',
    category: 'visual',
    position: { x: 632, y: 72 },
    params: { density: 0.56, grain: 0.4 },
  },
  {
    id: 'oscillator',
    type: 'oscillator',
    label: 'Oscillator',
    description: 'Ritmos internos, vibracion y pulsos de escena.',
    category: 'visual',
    position: { x: 632, y: 242 },
    params: { speed: 0.24, density: 0.52 },
  },
  {
    id: 'displacement',
    type: 'displacement',
    label: 'Displacement',
    description: 'Deforma la superficie con energia y ruido.',
    category: 'visual',
    position: { x: 812, y: 146 },
    params: { amount: 0.38 },
  },
  {
    id: 'color-mood',
    type: 'color-mood',
    label: 'Color Mood',
    description: 'Temperatura, saturacion y desplazamiento cromatico.',
    category: 'look',
    position: { x: 812, y: 316 },
    params: { hueShift: 0.08, saturation: 0.82, temperature: 0.38 },
  },
  {
    id: 'post-fx',
    type: 'post-fx',
    label: 'Post FX',
    description: 'Bloom sucio, scanlines y posterizacion.',
    category: 'look',
    position: { x: 812, y: 16 },
    params: { bloom: 0.34, scanlines: 0.5, posterize: 0.18, contrast: 1.12 },
  },
  {
    id: 'output',
    type: 'output',
    label: 'Output',
    description: 'Control final de exposicion y limite seguro.',
    category: 'output',
    position: { x: 812, y: 470 },
    params: { exposure: 1, safeClamp: 0.84 },
  },
]

function createBasePatch(sceneId: ScenePreset['scene']['id'], name: string): ScenePreset {
  return {
    schemaVersion: 1,
    id: sceneId,
    name,
    description: '',
    scene: {
      id: sceneId,
      label:
        sceneId === 'glitch-field'
          ? 'Glitch Field'
          : sceneId === 'broken-crt'
            ? 'Broken CRT'
            : 'Analog Bloom Noise',
    },
    patch: {
      schemaVersion: 1,
      metadata: {
        title: name,
        notes: 'Preset de directo orientado a audio reactivo y control macro.',
      },
      nodes: structuredClone(sharedNodes),
      connections: [],
    },
    macros: [
      {
        id: 'macro-chaos',
        label: 'Chaos',
        value: 0.56,
        targets: [
          { paramId: 'glitchAmount', intensity: 0.8 },
          { paramId: 'noiseAmount', intensity: 0.7 },
          { paramId: 'displacementAmount', intensity: 0.48 },
        ],
      },
      {
        id: 'macro-bloom',
        label: 'Bloom',
        value: 0.44,
        targets: [
          { paramId: 'bloomAmount', intensity: 0.7 },
          { paramId: 'colorWarp', intensity: 0.32 },
        ],
      },
      {
        id: 'macro-drift',
        label: 'Drift',
        value: 0.38,
        targets: [
          { paramId: 'feedbackAmount', intensity: 0.7 },
          { paramId: 'oscillatorSpeed', intensity: 0.45 },
          { paramId: 'hueShift', intensity: 0.18 },
        ],
      },
    ],
    snapshots: [
      'warm-corrosion',
      'fractured-spectrum',
      'dust-echo',
    ],
    ui: {
      selectedNodeId: 'glitch',
    },
  }
}

export const builtinPresets: ScenePreset[] = [
  (() => {
    const preset = createBasePatch('glitch-field', 'Glitch Field')
    preset.description =
      'Campo de ruido roto con cortes, warping y estallidos de energia.'
    preset.patch.connections = [
      {
        id: 'c1',
        sourceNodeId: 'spectral-bands',
        sourceSignal: 'low',
        targetNodeId: 'displacement',
        targetParam: 'displacementAmount',
        gain: 1.15,
        curve: 'smooth',
        enabled: true,
      },
      {
        id: 'c2',
        sourceNodeId: 'spectral-bands',
        sourceSignal: 'high',
        targetNodeId: 'glitch',
        targetParam: 'glitchAmount',
        gain: 1.28,
        curve: 'punch',
        enabled: true,
      },
      {
        id: 'c3',
        sourceNodeId: 'audio-input',
        sourceSignal: 'peak',
        targetNodeId: 'feedback',
        targetParam: 'feedbackAmount',
        gain: 0.82,
        curve: 'linear',
        enabled: true,
      },
      {
        id: 'c4',
        sourceNodeId: 'midi-input',
        sourceSignal: 'macro1',
        targetNodeId: 'color-mood',
        targetParam: 'hueShift',
        gain: 0.9,
        curve: 'linear',
        enabled: true,
      },
      {
        id: 'c5',
        sourceNodeId: 'midi-input',
        sourceSignal: 'macro2',
        targetNodeId: 'oscillator',
        targetParam: 'oscillatorSpeed',
        gain: 1.1,
        curve: 'smooth',
        enabled: true,
      },
      {
        id: 'c6',
        sourceNodeId: 'spectral-bands',
        sourceSignal: 'onset',
        targetNodeId: 'post-fx',
        targetParam: 'posterize',
        gain: 0.65,
        curve: 'punch',
        enabled: true,
      },
    ]
    return preset
  })(),
  (() => {
    const preset = createBasePatch('broken-crt', 'Broken CRT')
    preset.description =
      'Tubos, scanlines, sangrado cromatico e interferencia como monitor dañado.'
    preset.patch.connections = [
      {
        id: 'c1',
        sourceNodeId: 'spectral-bands',
        sourceSignal: 'mid',
        targetNodeId: 'post-fx',
        targetParam: 'scanlines',
        gain: 0.94,
        curve: 'smooth',
        enabled: true,
      },
      {
        id: 'c2',
        sourceNodeId: 'spectral-bands',
        sourceSignal: 'high',
        targetNodeId: 'glitch',
        targetParam: 'glitchJitter',
        gain: 0.88,
        curve: 'punch',
        enabled: true,
      },
      {
        id: 'c3',
        sourceNodeId: 'audio-input',
        sourceSignal: 'rms',
        targetNodeId: 'feedback',
        targetParam: 'feedbackAmount',
        gain: 0.72,
        curve: 'smooth',
        enabled: true,
      },
      {
        id: 'c4',
        sourceNodeId: 'midi-input',
        sourceSignal: 'macro1',
        targetNodeId: 'post-fx',
        targetParam: 'contrast',
        gain: 0.76,
        curve: 'linear',
        enabled: true,
      },
      {
        id: 'c5',
        sourceNodeId: 'midi-input',
        sourceSignal: 'macro3',
        targetNodeId: 'color-mood',
        targetParam: 'colorWarp',
        gain: 1.18,
        curve: 'linear',
        enabled: true,
      },
      {
        id: 'c6',
        sourceNodeId: 'spectral-bands',
        sourceSignal: 'low',
        targetNodeId: 'displacement',
        targetParam: 'displacementAmount',
        gain: 0.84,
        curve: 'smooth',
        enabled: true,
      },
    ]
    return preset
  })(),
  (() => {
    const preset = createBasePatch('analog-bloom-noise', 'Analog Bloom Noise')
    preset.description =
      'Neblina luminosa, pulso organico, grano y texturas sinteticas suaves.'
    preset.patch.connections = [
      {
        id: 'c1',
        sourceNodeId: 'spectral-bands',
        sourceSignal: 'mid',
        targetNodeId: 'post-fx',
        targetParam: 'bloomAmount',
        gain: 1.12,
        curve: 'smooth',
        enabled: true,
      },
      {
        id: 'c2',
        sourceNodeId: 'spectral-bands',
        sourceSignal: 'low',
        targetNodeId: 'noise-field',
        targetParam: 'noiseAmount',
        gain: 0.74,
        curve: 'linear',
        enabled: true,
      },
      {
        id: 'c3',
        sourceNodeId: 'audio-input',
        sourceSignal: 'rms',
        targetNodeId: 'oscillator',
        targetParam: 'oscillatorDensity',
        gain: 0.92,
        curve: 'smooth',
        enabled: true,
      },
      {
        id: 'c4',
        sourceNodeId: 'midi-input',
        sourceSignal: 'macro2',
        targetNodeId: 'color-mood',
        targetParam: 'temperature',
        gain: 1.04,
        curve: 'linear',
        enabled: true,
      },
      {
        id: 'c5',
        sourceNodeId: 'midi-input',
        sourceSignal: 'macro1',
        targetNodeId: 'feedback',
        targetParam: 'feedbackAmount',
        gain: 0.58,
        curve: 'smooth',
        enabled: true,
      },
      {
        id: 'c6',
        sourceNodeId: 'spectral-bands',
        sourceSignal: 'onset',
        targetNodeId: 'glitch',
        targetParam: 'glitchAmount',
        gain: 0.32,
        curve: 'punch',
        enabled: true,
      },
    ]
    return preset
  })(),
]
