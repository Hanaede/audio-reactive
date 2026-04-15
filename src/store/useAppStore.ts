import { create } from 'zustand'
import { builtinPresets } from '../data/presets'
import { migrateScenePreset } from '../lib/runtime/preset-schema'
import type {
  AudioReactiveSignalMap,
  AudioStatus,
  MidiReactiveSignalMap,
  MidiStatus,
  ScenePreset,
  UpdateStatus,
} from '../types'

const STORAGE_KEY = 'audio-reactive::current-preset'
const UPDATE_FEED_KEY = 'audio-reactive::update-feed'
const DEFAULT_UPDATE_FEED =
  'https://github.com/Hanaede/audio-reactive/releases/latest/download/latest.json'

function createAudioSignals(): AudioReactiveSignalMap {
  return {
    rms: createSignal('audio:rms', 'audio', 'RMS'),
    peak: createSignal('audio:peak', 'audio', 'Peak'),
    low: createSignal('audio:low', 'audio', 'Low'),
    mid: createSignal('audio:mid', 'audio', 'Mid'),
    high: createSignal('audio:high', 'audio', 'High'),
    onset: createSignal('audio:onset', 'derived', 'Onset'),
  }
}

function createMidiSignals(): MidiReactiveSignalMap {
  return {
    macro1: createSignal('midi:macro1', 'midi', 'Macro 1'),
    macro2: createSignal('midi:macro2', 'midi', 'Macro 2'),
    macro3: createSignal('midi:macro3', 'midi', 'Macro 3'),
  }
}

function createSignal(
  id: string,
  sourceType: 'audio' | 'midi' | 'derived',
  label: string,
) {
  return {
    id,
    sourceType,
    label,
    value: 0,
    normalizedValue: 0,
    smoothing: 0,
    gain: 1,
    clampMin: 0,
    clampMax: 1,
    lastUpdated: 0,
  }
}

function persistPreset(preset: ScenePreset) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(preset))
}

export type AppState = {
  builtinPresets: ScenePreset[]
  currentPreset: ScenePreset
  safeMode: boolean
  signals: {
    audio: AudioReactiveSignalMap
    midi: MidiReactiveSignalMap
  }
  status: {
    audio: AudioStatus
    midi: MidiStatus
  }
  performance: {
    fps: number
    audioLatencyMs: number
  }
  updates: UpdateStatus
  updateFeedUrl: string
  hydrateSavedPreset: () => void
  selectPreset: (presetId: string) => void
  replaceCurrentPreset: (preset: ScenePreset) => void
  resetCurrentPreset: () => void
  selectNode: (nodeId: string) => void
  updateNodeParam: (nodeId: string, key: string, value: number) => void
  updateConnection: (connectionId: string, patch: Partial<ScenePreset['patch']['connections'][number]>) => void
  updateMacro: (macroId: string, value: number) => void
  setAudioSignals: (signals: AudioReactiveSignalMap) => void
  setMidiSignals: (signals: MidiReactiveSignalMap) => void
  setAudioStatus: (status: AudioStatus) => void
  setMidiStatus: (status: MidiStatus) => void
  setPerformanceMetric: (metric: 'fps' | 'audioLatencyMs', value: number) => void
  setUpdateStatus: (status: UpdateStatus) => void
  setUpdateFeedUrl: (feedUrl: string) => void
  toggleSafeMode: () => void
}

export const useAppStore = create<AppState>((set) => ({
  builtinPresets,
  currentPreset: structuredClone(builtinPresets[0]),
  safeMode: false,
  signals: {
    audio: createAudioSignals(),
    midi: createMidiSignals(),
  },
  status: {
    audio: {
      state: 'waiting',
      detail: 'Arma la entrada para escuchar microfono o linea.',
    },
    midi: {
      state: 'waiting',
      detail: 'Conecta un controlador para macros en vivo.',
    },
  },
  performance: {
    fps: 0,
    audioLatencyMs: 0,
  },
  updates: {
    state: 'idle',
    detail: 'Configura la URL de latest.json y busca nuevas versiones.',
  },
  updateFeedUrl: DEFAULT_UPDATE_FEED,
  hydrateSavedPreset: () => {
    const raw = localStorage.getItem(STORAGE_KEY)
    const updateFeedUrl = localStorage.getItem(UPDATE_FEED_KEY) ?? DEFAULT_UPDATE_FEED
    if (!raw) {
      set({ updateFeedUrl })
      return
    }
    const parsed = migrateScenePreset(JSON.parse(raw))
    set({ currentPreset: parsed, updateFeedUrl })
  },
  selectPreset: (presetId) =>
    set((state) => {
      const next = structuredClone(
        state.builtinPresets.find((preset) => preset.id === presetId) ??
          state.builtinPresets[0],
      )
      persistPreset(next)
      return { currentPreset: next }
    }),
  replaceCurrentPreset: (preset) =>
    set(() => {
      persistPreset(preset)
      return { currentPreset: preset }
    }),
  resetCurrentPreset: () =>
    set((state) => {
      const next = structuredClone(
        state.builtinPresets.find((preset) => preset.id === state.currentPreset.id) ??
          state.builtinPresets[0],
      )
      persistPreset(next)
      return { currentPreset: next }
    }),
  selectNode: (nodeId) =>
    set((state) => ({
      currentPreset: {
        ...state.currentPreset,
        ui: {
          ...state.currentPreset.ui,
          selectedNodeId: nodeId,
        },
      },
    })),
  updateNodeParam: (nodeId, key, value) =>
    set((state) => {
      const next = {
        ...state.currentPreset,
        patch: {
          ...state.currentPreset.patch,
          nodes: state.currentPreset.patch.nodes.map((node) =>
            node.id === nodeId
              ? { ...node, params: { ...node.params, [key]: value } }
              : node,
          ),
        },
      }
      persistPreset(next)
      return { currentPreset: next }
    }),
  updateConnection: (connectionId, patch) =>
    set((state) => {
      const next = {
        ...state.currentPreset,
        patch: {
          ...state.currentPreset.patch,
          connections: state.currentPreset.patch.connections.map((connection) =>
            connection.id === connectionId ? { ...connection, ...patch } : connection,
          ),
        },
      }
      persistPreset(next)
      return { currentPreset: next }
    }),
  updateMacro: (macroId, value) =>
    set((state) => {
      const next = {
        ...state.currentPreset,
        macros: state.currentPreset.macros.map((macro) =>
          macro.id === macroId ? { ...macro, value } : macro,
        ),
      }
      persistPreset(next)
      return { currentPreset: next }
    }),
  setAudioSignals: (signals) =>
    set((state) => ({
      signals: {
        ...state.signals,
        audio: signals,
      },
    })),
  setMidiSignals: (signals) =>
    set((state) => ({
      signals: {
        ...state.signals,
        midi: signals,
      },
    })),
  setAudioStatus: (status) =>
    set((state) => ({
      status: {
        ...state.status,
        audio: status,
      },
    })),
  setMidiStatus: (status) =>
    set((state) => ({
      status: {
        ...state.status,
        midi: status,
      },
    })),
  setPerformanceMetric: (metric, value) =>
    set((state) => ({
      performance: {
        ...state.performance,
        [metric]: value,
      },
    })),
  setUpdateStatus: (status) =>
    set(() => ({
      updates: status,
    })),
  setUpdateFeedUrl: (feedUrl) =>
    set(() => {
      localStorage.setItem(UPDATE_FEED_KEY, feedUrl)
      return { updateFeedUrl: feedUrl }
    }),
  toggleSafeMode: () =>
    set((state) => ({
      safeMode: !state.safeMode,
    })),
}))
