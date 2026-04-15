import type {
  AudioReactiveSignalMap,
  CurveType,
  MidiReactiveSignalMap,
  ReactiveSignal,
  ScenePreset,
  VisualState,
} from '../../types'

const PARAM_DEFS: Record<
  keyof VisualState['params'],
  { min: number; max: number; defaultValue: number; bipolar?: boolean }
> = {
  glitchAmount: { min: 0, max: 1.4, defaultValue: 0.48 },
  glitchJitter: { min: 0, max: 1.2, defaultValue: 0.28 },
  noiseAmount: { min: 0, max: 1.2, defaultValue: 0.56 },
  grainAmount: { min: 0, max: 1, defaultValue: 0.4 },
  oscillatorSpeed: { min: 0.02, max: 1.4, defaultValue: 0.24 },
  oscillatorDensity: { min: 0.1, max: 1.4, defaultValue: 0.52 },
  displacementAmount: { min: 0, max: 1.2, defaultValue: 0.38 },
  hueShift: { min: -1, max: 1, defaultValue: 0.08, bipolar: true },
  saturation: { min: 0.3, max: 1.5, defaultValue: 0.82 },
  temperature: { min: 0, max: 1.2, defaultValue: 0.38 },
  colorWarp: { min: 0, max: 1.2, defaultValue: 0.22 },
  feedbackAmount: { min: 0, max: 1.1, defaultValue: 0.44 },
  bloomAmount: { min: 0, max: 1.4, defaultValue: 0.34 },
  scanlines: { min: 0, max: 1.2, defaultValue: 0.5 },
  posterize: { min: 0, max: 0.8, defaultValue: 0.18 },
  contrast: { min: 0.7, max: 1.8, defaultValue: 1.12 },
  exposure: { min: 0.65, max: 1.6, defaultValue: 1 },
  safeClamp: { min: 0.5, max: 1, defaultValue: 0.84 },
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function applyCurve(value: number, curve: CurveType) {
  if (curve === 'smooth') {
    return value * value * (3 - 2 * value)
  }
  if (curve === 'punch') {
    return Math.pow(value, 0.6)
  }
  return value
}

function getSignalValue(
  signalId: string,
  audioSignals: AudioReactiveSignalMap,
  midiSignals: MidiReactiveSignalMap,
) {
  const bank = {
    ...audioSignals,
    ...midiSignals,
  } as Record<string, ReactiveSignal>
  return bank[signalId]?.normalizedValue ?? 0
}

export function resolveVisualState(
  preset: ScenePreset,
  audioSignals: AudioReactiveSignalMap,
  midiSignals: MidiReactiveSignalMap,
  safeMode: boolean,
): VisualState {
  const params: VisualState['params'] = {
    glitchAmount: preset.patch.nodes.find((node) => node.id === 'glitch')?.params.amount ?? PARAM_DEFS.glitchAmount.defaultValue,
    glitchJitter: preset.patch.nodes.find((node) => node.id === 'glitch')?.params.jitter ?? PARAM_DEFS.glitchJitter.defaultValue,
    noiseAmount: preset.patch.nodes.find((node) => node.id === 'noise-field')?.params.density ?? PARAM_DEFS.noiseAmount.defaultValue,
    grainAmount: preset.patch.nodes.find((node) => node.id === 'noise-field')?.params.grain ?? PARAM_DEFS.grainAmount.defaultValue,
    oscillatorSpeed: preset.patch.nodes.find((node) => node.id === 'oscillator')?.params.speed ?? PARAM_DEFS.oscillatorSpeed.defaultValue,
    oscillatorDensity: preset.patch.nodes.find((node) => node.id === 'oscillator')?.params.density ?? PARAM_DEFS.oscillatorDensity.defaultValue,
    displacementAmount: preset.patch.nodes.find((node) => node.id === 'displacement')?.params.amount ?? PARAM_DEFS.displacementAmount.defaultValue,
    hueShift: preset.patch.nodes.find((node) => node.id === 'color-mood')?.params.hueShift ?? PARAM_DEFS.hueShift.defaultValue,
    saturation: preset.patch.nodes.find((node) => node.id === 'color-mood')?.params.saturation ?? PARAM_DEFS.saturation.defaultValue,
    temperature: preset.patch.nodes.find((node) => node.id === 'color-mood')?.params.temperature ?? PARAM_DEFS.temperature.defaultValue,
    colorWarp: 0.22,
    feedbackAmount: preset.patch.nodes.find((node) => node.id === 'feedback')?.params.amount ?? PARAM_DEFS.feedbackAmount.defaultValue,
    bloomAmount: preset.patch.nodes.find((node) => node.id === 'post-fx')?.params.bloom ?? PARAM_DEFS.bloomAmount.defaultValue,
    scanlines: preset.patch.nodes.find((node) => node.id === 'post-fx')?.params.scanlines ?? PARAM_DEFS.scanlines.defaultValue,
    posterize: preset.patch.nodes.find((node) => node.id === 'post-fx')?.params.posterize ?? PARAM_DEFS.posterize.defaultValue,
    contrast: preset.patch.nodes.find((node) => node.id === 'post-fx')?.params.contrast ?? PARAM_DEFS.contrast.defaultValue,
    exposure: preset.patch.nodes.find((node) => node.id === 'output')?.params.exposure ?? PARAM_DEFS.exposure.defaultValue,
    safeClamp: preset.patch.nodes.find((node) => node.id === 'output')?.params.safeClamp ?? PARAM_DEFS.safeClamp.defaultValue,
  }

  for (const connection of preset.patch.connections) {
    if (!connection.enabled) {
      continue
    }

    const def = PARAM_DEFS[connection.targetParam]
    const curved = applyCurve(
      getSignalValue(connection.sourceSignal, audioSignals, midiSignals),
      connection.curve,
    )
    const range = def.max - def.min

    if (def.bipolar) {
      params[connection.targetParam] = clamp(
        params[connection.targetParam] + (curved * 2 - 1) * range * 0.22 * connection.gain,
        def.min,
        def.max,
      )
      continue
    }

    params[connection.targetParam] = clamp(
      params[connection.targetParam] + curved * range * 0.35 * connection.gain,
      def.min,
      def.max,
    )
  }

  for (const macro of preset.macros) {
    for (const target of macro.targets) {
      const def = PARAM_DEFS[target.paramId]
      params[target.paramId] = clamp(
        params[target.paramId] + macro.value * (def.max - def.min) * 0.24 * target.intensity,
        def.min,
        def.max,
      )
    }
  }

  if (safeMode) {
    params.glitchAmount *= 0.72
    params.feedbackAmount *= 0.72
    params.bloomAmount *= 0.78
    params.displacementAmount *= 0.76
    params.exposure = Math.min(params.exposure, 1.05)
  }

  return {
    sceneId: preset.scene.id,
    params,
    signals: {
      rms: audioSignals.rms.normalizedValue,
      peak: audioSignals.peak.normalizedValue,
      low: audioSignals.low.normalizedValue,
      mid: audioSignals.mid.normalizedValue,
      high: audioSignals.high.normalizedValue,
      onset: audioSignals.onset.normalizedValue,
      macro1: midiSignals.macro1.normalizedValue,
      macro2: midiSignals.macro2.normalizedValue,
      macro3: midiSignals.macro3.normalizedValue,
    },
  }
}
