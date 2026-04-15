import { paramLabels, signalLabels } from '../types'
import type { AppState } from './useAppStore'

export function selectCurrentPreset(state: AppState) {
  return state.currentPreset
}

export function selectInspectorData(state: AppState) {
  const node = state.currentPreset.patch.nodes.find(
    (item) => item.id === state.currentPreset.ui.selectedNodeId,
  ) ?? state.currentPreset.patch.nodes[0]

  return {
    node,
    params: Object.entries(node.params).map(([key, value]) => ({
      key,
      label: paramLabels[key] ?? key,
      value,
      min: key.includes('contrast') ? 0.7 : 0,
      max: key.includes('contrast')
        ? 1.8
        : key.includes('speed')
          ? 1.4
          : key.includes('hue')
            ? 1
            : 1.4,
      step: 0.01,
      displayValue: value.toFixed(2),
    })),
    connections: state.currentPreset.patch.connections
      .filter((connection) => connection.targetNodeId === node.id)
      .map((connection) => ({
        ...connection,
        sourceLabel: signalLabels[connection.sourceSignal] ?? connection.sourceSignal,
        targetLabel: paramLabels[connection.targetParam] ?? connection.targetParam,
        curveLabel:
          connection.curve === 'punch'
            ? 'Punch curve'
            : connection.curve === 'smooth'
              ? 'Smooth curve'
              : 'Linear curve',
      })),
  }
}

export function selectStatusSummary(state: AppState) {
  return {
    safeMode: state.safeMode,
    audioState: state.status.audio.state,
    audioLabel:
      state.status.audio.state === 'active'
        ? 'Online'
        : state.status.audio.state === 'error'
          ? 'Error'
          : 'Esperando',
    audioDetail: state.status.audio.detail,
    midiState: state.status.midi.state,
    midiLabel:
      state.status.midi.state === 'active'
        ? 'Online'
        : state.status.midi.state === 'unsupported'
          ? 'No disponible'
          : 'Esperando',
    midiDetail: state.status.midi.detail,
    fpsLabel: `${state.performance.fps} FPS`,
    latencyLabel: `${state.performance.audioLatencyMs} ms audio`,
  }
}
