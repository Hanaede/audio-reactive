import { startTransition, useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import { PatchCanvas } from './components/PatchCanvas'
import { VisualStage } from './components/VisualStage'
import { exportPreset, importPresetFromFile } from './lib/preset-io'
import { AudioInputEngine } from './lib/runtime/audio-input-engine'
import { MidiInputEngine } from './lib/runtime/midi-input-engine'
import { checkForAppUpdates } from './lib/runtime/updater'
import { useAppStore } from './store/useAppStore'
import { selectCurrentPreset, selectInspectorData, selectStatusSummary } from './store/selectors'
import type {
  AudioReactiveSignalMap,
  AudioStatus,
  MidiReactiveSignalMap,
  MidiStatus,
} from './types'

function App() {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const audioEngineRef = useRef<AudioInputEngine | null>(null)
  const midiEngineRef = useRef<MidiInputEngine | null>(null)
  const [isArming, setIsArming] = useState(false)

  const preset = useAppStore(selectCurrentPreset)
  const inspectorData = useAppStore(selectInspectorData)
  const status = useAppStore(selectStatusSummary)
  const builtinPresets = useAppStore((state) => state.builtinPresets)
  const audioSignals = useAppStore((state) => state.signals.audio)
  const midiSignals = useAppStore((state) => state.signals.midi)
  const selectPreset = useAppStore((state) => state.selectPreset)
  const selectNode = useAppStore((state) => state.selectNode)
  const updateNodeParam = useAppStore((state) => state.updateNodeParam)
  const updateConnection = useAppStore((state) => state.updateConnection)
  const updateMacro = useAppStore((state) => state.updateMacro)
  const setAudioSignals = useAppStore((state) => state.setAudioSignals)
  const setMidiSignals = useAppStore((state) => state.setMidiSignals)
  const setAudioStatus = useAppStore((state) => state.setAudioStatus)
  const setMidiStatus = useAppStore((state) => state.setMidiStatus)
  const setPerformanceMetric = useAppStore((state) => state.setPerformanceMetric)
  const updateStatus = useAppStore((state) => state.updates)
  const updateFeedUrl = useAppStore((state) => state.updateFeedUrl)
  const setUpdateStatus = useAppStore((state) => state.setUpdateStatus)
  const setUpdateFeedUrl = useAppStore((state) => state.setUpdateFeedUrl)
  const toggleSafeMode = useAppStore((state) => state.toggleSafeMode)
  const hydrateSavedPreset = useAppStore((state) => state.hydrateSavedPreset)
  const replaceCurrentPreset = useAppStore((state) => state.replaceCurrentPreset)
  const resetCurrentPreset = useAppStore((state) => state.resetCurrentPreset)

  useEffect(() => {
    hydrateSavedPreset()
  }, [hydrateSavedPreset])

  function handleAudioFrame(frame: {
    signals: AudioReactiveSignalMap
    latencyMs: number
  }) {
    setAudioSignals(frame.signals)
    setPerformanceMetric('audioLatencyMs', frame.latencyMs)
  }

  function handleAudioStatus(nextStatus: AudioStatus) {
    setAudioStatus(nextStatus)
  }

  function handleMidiSignals(signals: MidiReactiveSignalMap) {
    setMidiSignals(signals)
  }

  function handleMidiStatus(nextStatus: MidiStatus) {
    setMidiStatus(nextStatus)
  }

  useEffect(() => {
    audioEngineRef.current = new AudioInputEngine()
    midiEngineRef.current = new MidiInputEngine()

    return () => {
      audioEngineRef.current?.dispose()
      midiEngineRef.current?.dispose()
    }
  }, [])

  async function armPerformanceInputs() {
    if (!audioEngineRef.current || !midiEngineRef.current) {
      return
    }

    setIsArming(true)

    try {
      await audioEngineRef.current.start({
        onFrame: handleAudioFrame,
        onStatus: handleAudioStatus,
      })
    } catch {
      setAudioStatus({
        state: 'error',
        detail:
          'No se pudo abrir la entrada de audio. Revisa permisos del sistema o conecta una interfaz.',
      })
    }

    try {
      await midiEngineRef.current.start({
        onSignals: handleMidiSignals,
        onStatus: handleMidiStatus,
      })
    } catch {
      setMidiStatus({
        state: 'unsupported',
        detail:
          'Web MIDI no esta disponible en este entorno. La app sigue funcionando solo con audio.',
      })
    }

    setIsArming(false)
  }

  function handlePresetExport() {
    exportPreset(preset)
  }

  async function handlePresetImport(file: File) {
    const imported = await importPresetFromFile(file)

    startTransition(() => {
      replaceCurrentPreset(imported)
    })
  }

  async function handleCheckUpdates() {
    await checkForAppUpdates({
      onStatus: setUpdateStatus,
      feedUrl: updateFeedUrl,
    })
  }

  const signalMeters = useMemo(
    () => [
      { label: 'RMS', value: audioSignals.rms.normalizedValue },
      { label: 'Peak', value: audioSignals.peak.normalizedValue },
      { label: 'Low', value: audioSignals.low.normalizedValue },
      { label: 'Mid', value: audioSignals.mid.normalizedValue },
      { label: 'High', value: audioSignals.high.normalizedValue },
      { label: 'Onset', value: audioSignals.onset.normalizedValue },
      { label: 'CC1', value: midiSignals.macro1.normalizedValue },
      { label: 'CC2', value: midiSignals.macro2.normalizedValue },
      { label: 'CC3', value: midiSignals.macro3.normalizedValue },
    ],
    [audioSignals, midiSignals],
  )

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Audio reactive performance system</p>
          <h1>Audio Reactive</h1>
          <p className="lede">
            Un entorno visual para performance contemporanea, glitch y texturas
            inestables, con decisiones simples en lugar de un sistema nodal
            infinito.
          </p>
        </div>

        <div className="topbar-actions">
          <button
            className="primary-button"
            onClick={() => {
              void armPerformanceInputs()
            }}
            disabled={isArming}
          >
            {isArming ? 'Armando entradas...' : 'Armar audio + MIDI'}
          </button>
          <button className="ghost-button" onClick={toggleSafeMode}>
            {status.safeMode ? 'Safe mode activo' : 'Activar safe mode'}
          </button>
          <button className="ghost-button" onClick={() => void handleCheckUpdates()}>
            Buscar e instalar update
          </button>
          <button className="ghost-button" onClick={resetCurrentPreset}>
            Reset scene
          </button>
        </div>
      </header>

      <main className="workspace">
        <section className="panel scene-panel">
          <div className="section-head">
            <div>
              <p className="eyebrow">Presets</p>
              <h2>Escenas base</h2>
            </div>
            <span className="pill">{preset.scene.label}</span>
          </div>

          <div className="preset-list">
            {builtinPresets.map((item) => (
              <button
                key={item.id}
                className={`preset-card ${item.id === preset.id ? 'active' : ''}`}
                onClick={() => {
                  startTransition(() => {
                    selectPreset(item.id)
                  })
                }}
              >
                <strong>{item.name}</strong>
                <span>{item.description}</span>
              </button>
            ))}
          </div>

          <div className="section-head compact">
            <div>
              <p className="eyebrow">Macros</p>
              <h2>Controles de gesto</h2>
            </div>
          </div>

          <div className="macro-list">
            {preset.macros.map((macro) => (
              <label key={macro.id} className="macro-control">
                <span>
                  <strong>{macro.label}</strong>
                  <small>{Math.round(macro.value * 100)}%</small>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={macro.value}
                  onChange={(event) => {
                    updateMacro(macro.id, Number(event.target.value))
                  }}
                />
              </label>
            ))}
          </div>

          <div className="section-head compact">
            <div>
              <p className="eyebrow">I/O</p>
              <h2>Estado en directo</h2>
            </div>
          </div>

          <div className="status-grid">
            <article className={`status-card ${status.audioState}`}>
              <strong>Audio</strong>
              <span>{status.audioLabel}</span>
              <small>{status.audioDetail}</small>
            </article>
            <article className={`status-card ${status.midiState}`}>
              <strong>MIDI</strong>
              <span>{status.midiLabel}</span>
              <small>{status.midiDetail}</small>
            </article>
            <article className="status-card neutral">
              <strong>Render</strong>
              <span>{status.fpsLabel}</span>
              <small>{status.latencyLabel}</small>
            </article>
          </div>

          <div className="meter-list">
            {signalMeters.map((meter) => (
              <div key={meter.label} className="meter-row">
                <span>{meter.label}</span>
                <div className="meter-track">
                  <div
                    className="meter-fill"
                    style={{ width: `${Math.round(meter.value * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="section-head compact">
            <div>
              <p className="eyebrow">Updater</p>
              <h2>Actualizaciones</h2>
            </div>
          </div>

          <article className={`status-card ${updateStatus.state}`}>
            <strong>
              {updateStatus.state === 'available'
                ? `Nueva version ${updateStatus.version}`
                : updateStatus.state === 'downloading'
                  ? `Descargando ${updateStatus.version}`
                  : updateStatus.state === 'ready'
                    ? `Lista ${updateStatus.version}`
                    : 'Updater'}
            </strong>
            <span>{updateStatus.detail}</span>
            {'contentLength' in updateStatus &&
            updateStatus.contentLength &&
            updateStatus.contentLength > 0 ? (
              <small>
                {Math.round((updateStatus.downloaded / updateStatus.contentLength) * 100)}%
                descargado
              </small>
            ) : 'currentVersion' in updateStatus && updateStatus.currentVersion ? (
              <small>Actual: {updateStatus.currentVersion}</small>
            ) : (
              <small>
                {'body' in updateStatus && updateStatus.body
                  ? updateStatus.body
                  : 'La app comprobara releases publicadas firmadas.'}
              </small>
            )}
          </article>

          <label className="mapping-control">
            <span>
              <strong>Feed URL</strong>
              <small>GitHub Releases latest.json</small>
            </span>
            <input
              type="text"
              value={updateFeedUrl}
              placeholder="https://github.com/OWNER/REPO/releases/latest/download/latest.json"
              onChange={(event) => {
                setUpdateFeedUrl(event.target.value)
              }}
            />
          </label>

          <div className="preset-actions">
            <button className="ghost-button" onClick={handlePresetExport}>
              Export JSON
            </button>
            <button
              className="ghost-button"
              onClick={() => fileInputRef.current?.click()}
            >
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              hidden
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) {
                  void handlePresetImport(file)
                  event.target.value = ''
                }
              }}
            />
          </div>
        </section>

        <section className="stage-layout">
          <div className="panel stage-panel">
            <div className="section-head">
              <div>
                <p className="eyebrow">Output</p>
                <h2>Escena reactiva</h2>
              </div>
              <button
                className="ghost-button"
                onClick={() => {
                  void document.documentElement.requestFullscreen?.()
                }}
              >
                Fullscreen
              </button>
            </div>
            <VisualStage />
          </div>

          <div className="panel patch-panel">
            <div className="section-head">
              <div>
                <p className="eyebrow">Patch</p>
                <h2>Canvas de bloques</h2>
              </div>
              <span className="pill muted">{preset.patch.connections.length} mapeos</span>
            </div>
            <PatchCanvas
              patch={preset.patch}
              selectedNodeId={preset.ui.selectedNodeId}
              onSelectNode={selectNode}
            />
          </div>
        </section>

        <aside className="panel inspector-panel">
          <div className="section-head">
            <div>
              <p className="eyebrow">Inspector</p>
              <h2>{inspectorData.node.label}</h2>
            </div>
            <span className="pill">{inspectorData.node.type}</span>
          </div>

          <p className="inspector-copy">{inspectorData.node.description}</p>

          <div className="inspector-section">
            <h3>Parametros del bloque</h3>
            <div className="control-list">
              {inspectorData.params.map((param) => (
                <label key={param.key} className="slider-control">
                  <span>
                    <strong>{param.label}</strong>
                    <small>{param.displayValue}</small>
                  </span>
                  <input
                    type="range"
                    min={param.min}
                    max={param.max}
                    step={param.step}
                    value={param.value}
                    onChange={(event) => {
                      updateNodeParam(
                        inspectorData.node.id,
                        param.key,
                        Number(event.target.value),
                      )
                    }}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="inspector-section">
            <h3>Mapeos activos</h3>
            <div className="control-list">
              {inspectorData.connections.map((connection) => (
                <label key={connection.id} className="mapping-control">
                  <span>
                    <strong>
                      {connection.sourceLabel} {'->'} {connection.targetLabel}
                    </strong>
                    <small>{connection.curveLabel}</small>
                  </span>
                  <input
                    type="range"
                    min={0}
                    max={2}
                    step={0.01}
                    value={connection.gain}
                    onChange={(event) => {
                      updateConnection(connection.id, {
                        gain: Number(event.target.value),
                      })
                    }}
                  />
                </label>
              ))}
            </div>
          </div>
        </aside>
      </main>
    </div>
  )
}

export default App
