import type { MidiReactiveSignalMap, MidiStatus } from '../../types'

type MidiCallbacks = {
  onSignals: (signals: MidiReactiveSignalMap) => void
  onStatus: (status: MidiStatus) => void
}

type MidiSignalKey = keyof MidiReactiveSignalMap

export class MidiInputEngine {
  private access: MIDIAccess | null = null
  private currentSignals: MidiReactiveSignalMap = {
    macro1: this.createSignal('midi:macro1', 'Macro 1'),
    macro2: this.createSignal('midi:macro2', 'Macro 2'),
    macro3: this.createSignal('midi:macro3', 'Macro 3'),
  }

  async start(callbacks: MidiCallbacks) {
    const requestMidiAccess = navigator.requestMIDIAccess?.bind(navigator)

    if (!requestMidiAccess) {
      callbacks.onStatus({
        state: 'unsupported',
        detail: 'Este runtime no expone Web MIDI API.',
      })
      callbacks.onSignals(this.currentSignals)
      return
    }

    callbacks.onStatus({
      state: 'waiting',
      detail: 'Buscando dispositivos MIDI...',
    })

    this.access = await requestMidiAccess()

    for (const input of this.access.inputs.values()) {
      input.onmidimessage = (event) => {
        const data = event.data
        if (!data) {
          return
        }
        const [status, data1, data2] = data
        if ((status & 0xf0) !== 0xb0) {
          return
        }

        const normalized = Math.min(1, Math.max(0, (data2 ?? 0) / 127))
        const signalKey = this.resolveSignalKey(data1 ?? 0)
        this.currentSignals = {
          ...this.currentSignals,
          [signalKey]: {
            ...this.currentSignals[signalKey],
            value: normalized,
            normalizedValue: normalized,
            lastUpdated: performance.now(),
          },
        }
        callbacks.onSignals(this.currentSignals)
      }
    }

    callbacks.onSignals(this.currentSignals)
    callbacks.onStatus({
      state: this.access.inputs.size > 0 ? 'active' : 'waiting',
      detail:
        this.access.inputs.size > 0
          ? `${this.access.inputs.size} dispositivo(s) MIDI conectados.`
          : 'No hay controladores MIDI conectados todavia.',
    })
  }

  dispose() {
    if (!this.access) {
      return
    }

    for (const input of this.access.inputs.values()) {
      input.onmidimessage = null
    }
  }

  private resolveSignalKey(cc: number): MidiSignalKey {
    if (cc === 2) {
      return 'macro2'
    }
    if (cc === 3) {
      return 'macro3'
    }
    return 'macro1'
  }

  private createSignal(id: string, label: string) {
    return {
      id,
      sourceType: 'midi' as const,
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
}
