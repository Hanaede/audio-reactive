import type { AudioReactiveSignalMap, AudioStatus } from '../../types'

const WORKLET_URL = new URL(
  `${import.meta.env.BASE_URL}audio-meter-worklet.js`,
  window.location.href,
).toString()
const FFT_SIZE = 2048
const BAND_WEIGHTS = {
  low: [20, 180],
  mid: [180, 2200],
  high: [2200, 12000],
} as const

type AudioFrameCallback = (frame: {
  signals: AudioReactiveSignalMap
  latencyMs: number
}) => void

type AudioInputCallbacks = {
  onFrame: AudioFrameCallback
  onStatus: (status: AudioStatus) => void
}

type MeterMessage = {
  peak: number
  rms: number
}

export class AudioInputEngine {
  private context: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private meterNode: AudioWorkletNode | null = null
  private sourceNode: MediaStreamAudioSourceNode | null = null
  private stream: MediaStream | null = null
  private animationFrame = 0
  private latestPeak = 0
  private latestRms = 0
  private previousRms = 0
  private smoothing = 0.82

  async start(callbacks: AudioInputCallbacks) {
    callbacks.onStatus({
      state: 'waiting',
      detail: 'Solicitando acceso a la entrada de audio...',
    })

    this.dispose()

    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        autoGainControl: false,
        noiseSuppression: false,
      },
    })

    this.context = new AudioContext({ latencyHint: 'interactive' })
    await this.context.audioWorklet.addModule(WORKLET_URL)
    await this.context.resume()

    this.sourceNode = this.context.createMediaStreamSource(this.stream)
    this.analyser = this.context.createAnalyser()
    this.analyser.fftSize = FFT_SIZE
    this.analyser.smoothingTimeConstant = 0.56

    this.meterNode = new AudioWorkletNode(this.context, 'audio-meter-processor')
    this.meterNode.port.onmessage = (event: MessageEvent<MeterMessage>) => {
      this.latestPeak = event.data.peak
      this.latestRms = event.data.rms
    }

    const silentGain = this.context.createGain()
    silentGain.gain.value = 0

    this.sourceNode.connect(this.analyser)
    this.sourceNode.connect(this.meterNode)
    this.meterNode.connect(silentGain)
    silentGain.connect(this.context.destination)

    callbacks.onStatus({
      state: 'active',
      detail: 'Entrada de audio armada y analizando espectro en tiempo real.',
    })

    this.loop(callbacks)
  }

  private loop(callbacks: AudioInputCallbacks) {
    if (!this.analyser || !this.context) {
      return
    }

    const frequencyData = new Uint8Array(this.analyser.frequencyBinCount)
    this.analyser.getByteFrequencyData(frequencyData)

    const low = this.getBandEnergy(frequencyData, BAND_WEIGHTS.low)
    const mid = this.getBandEnergy(frequencyData, BAND_WEIGHTS.mid)
    const high = this.getBandEnergy(frequencyData, BAND_WEIGHTS.high)
    const rms = this.smooth(this.latestRms)
    const peak = this.latestPeak
    const onset = Math.max(0, Math.min(1, (rms - this.previousRms) * 5))
    this.previousRms = rms

    callbacks.onFrame({
      signals: {
        rms: this.toSignal('audio:rms', 'audio', 'RMS', rms),
        peak: this.toSignal('audio:peak', 'audio', 'Peak', peak),
        low: this.toSignal('audio:low', 'audio', 'Low band', low),
        mid: this.toSignal('audio:mid', 'audio', 'Mid band', mid),
        high: this.toSignal('audio:high', 'audio', 'High band', high),
        onset: this.toSignal('audio:onset', 'derived', 'Onset', onset),
      },
      latencyMs: Math.round((this.context.baseLatency || 0.02) * 1000),
    })

    this.animationFrame = requestAnimationFrame(() => {
      this.loop(callbacks)
    })
  }

  private getBandEnergy(data: Uint8Array, range: readonly [number, number]) {
    if (!this.context || !this.analyser) {
      return 0
    }

    const nyquist = this.context.sampleRate / 2
    const startIndex = Math.floor((range[0] / nyquist) * data.length)
    const endIndex = Math.max(startIndex + 1, Math.floor((range[1] / nyquist) * data.length))

    let sum = 0
    let count = 0

    for (let index = startIndex; index < endIndex; index += 1) {
      sum += data[index] / 255
      count += 1
    }

    return count > 0 ? sum / count : 0
  }

  private smooth(value: number) {
    this.smoothing = this.smoothing * 0.94 + 0.06 * 0.82
    return this.previousRms * this.smoothing + value * (1 - this.smoothing)
  }

  private toSignal(
    id: string,
    sourceType: 'audio' | 'derived',
    label: string,
    normalizedValue: number,
  ) {
    return {
      id,
      sourceType,
      label,
      value: normalizedValue,
      normalizedValue,
      smoothing: 0.16,
      gain: 1,
      clampMin: 0,
      clampMax: 1,
      lastUpdated: performance.now(),
    }
  }

  dispose() {
    cancelAnimationFrame(this.animationFrame)
    this.meterNode?.disconnect()
    this.analyser?.disconnect()
    this.sourceNode?.disconnect()
    this.stream?.getTracks().forEach((track) => track.stop())
    void this.context?.close()
    this.context = null
    this.analyser = null
    this.meterNode = null
    this.sourceNode = null
    this.stream = null
    this.latestPeak = 0
    this.latestRms = 0
    this.previousRms = 0
  }
}
