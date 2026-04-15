export type CurveType = 'linear' | 'smooth' | 'punch'

export type NodeType =
  | 'audio-input'
  | 'spectral-bands'
  | 'midi-input'
  | 'feedback'
  | 'glitch'
  | 'noise-field'
  | 'oscillator'
  | 'displacement'
  | 'color-mood'
  | 'post-fx'
  | 'output'

export type SignalId =
  | 'rms'
  | 'peak'
  | 'low'
  | 'mid'
  | 'high'
  | 'onset'
  | 'macro1'
  | 'macro2'
  | 'macro3'

export type VisualParamId =
  | 'glitchAmount'
  | 'glitchJitter'
  | 'noiseAmount'
  | 'grainAmount'
  | 'oscillatorSpeed'
  | 'oscillatorDensity'
  | 'displacementAmount'
  | 'hueShift'
  | 'saturation'
  | 'temperature'
  | 'colorWarp'
  | 'feedbackAmount'
  | 'bloomAmount'
  | 'scanlines'
  | 'posterize'
  | 'contrast'
  | 'exposure'
  | 'safeClamp'

export type ReactiveSignal = {
  id: string
  sourceType: 'audio' | 'midi' | 'derived'
  label: string
  value: number
  normalizedValue: number
  smoothing: number
  gain: number
  clampMin: number
  clampMax: number
  lastUpdated: number
}

export type AudioReactiveSignalMap = Record<
  'rms' | 'peak' | 'low' | 'mid' | 'high' | 'onset',
  ReactiveSignal
>

export type MidiReactiveSignalMap = Record<'macro1' | 'macro2' | 'macro3', ReactiveSignal>

export type PatchNode = {
  id: string
  type: NodeType
  label: string
  description: string
  category: string
  position: { x: number; y: number }
  params: Record<string, number>
}

export type PatchConnection = {
  id: string
  sourceNodeId: string
  sourceSignal: SignalId
  targetNodeId: string
  targetParam: VisualParamId
  gain: number
  curve: CurveType
  enabled: boolean
}

export type Patch = {
  schemaVersion: number
  metadata: {
    title: string
    notes: string
  }
  nodes: PatchNode[]
  connections: PatchConnection[]
}

export type MacroControl = {
  id: string
  label: string
  value: number
  targets: Array<{
    paramId: VisualParamId
    intensity: number
  }>
}

export type ScenePreset = {
  schemaVersion: number
  id: 'glitch-field' | 'broken-crt' | 'analog-bloom-noise'
  name: string
  description: string
  scene: {
    id: 'glitch-field' | 'broken-crt' | 'analog-bloom-noise'
    label: string
  }
  patch: Patch
  macros: MacroControl[]
  snapshots: string[]
  ui: {
    selectedNodeId: string
  }
}

export type VisualState = {
  sceneId: ScenePreset['scene']['id']
  params: Record<VisualParamId, number>
  signals: Record<SignalId, number>
}

export type AudioStatus = {
  state: 'waiting' | 'active' | 'error'
  detail: string
}

export type MidiStatus = {
  state: 'waiting' | 'active' | 'unsupported'
  detail: string
}

export type UpdateStatus =
  | {
      state: 'idle'
      detail: string
    }
  | {
      state: 'checking'
      detail: string
    }
  | {
      state: 'available'
      detail: string
      version: string
      currentVersion?: string
      body?: string
      date?: string
    }
  | {
      state: 'downloading'
      detail: string
      version: string
      downloaded: number
      contentLength?: number
    }
  | {
      state: 'ready'
      detail: string
      version: string
    }
  | {
      state: 'latest'
      detail: string
    }
  | {
      state: 'error'
      detail: string
    }

export const signalLabels: Record<SignalId, string> = {
  rms: 'RMS',
  peak: 'Peak',
  low: 'Low band',
  mid: 'Mid band',
  high: 'High band',
  onset: 'Onset',
  macro1: 'MIDI Macro 1',
  macro2: 'MIDI Macro 2',
  macro3: 'MIDI Macro 3',
}

export const paramLabels: Record<string, string> = {
  amount: 'Amount',
  jitter: 'Jitter',
  density: 'Density',
  grain: 'Grain',
  speed: 'Speed',
  hueShift: 'Hue shift',
  saturation: 'Saturation',
  temperature: 'Temperature',
  bloom: 'Bloom',
  scanlines: 'Scanlines',
  posterize: 'Posterize',
  contrast: 'Contrast',
  exposure: 'Exposure',
  safeClamp: 'Safe clamp',
  inputGain: 'Input gain',
  smoothing: 'Smoothing',
  lowWeight: 'Low weight',
  midWeight: 'Mid weight',
  highWeight: 'High weight',
  macro1Cc: 'CC macro 1',
  macro2Cc: 'CC macro 2',
  macro3Cc: 'CC macro 3',
  glitchAmount: 'Glitch amount',
  glitchJitter: 'Glitch jitter',
  noiseAmount: 'Noise amount',
  grainAmount: 'Grain amount',
  oscillatorSpeed: 'Oscillator speed',
  oscillatorDensity: 'Oscillator density',
  displacementAmount: 'Displacement',
  colorWarp: 'Color warp',
  feedbackAmount: 'Feedback',
  bloomAmount: 'Bloom amount',
}
