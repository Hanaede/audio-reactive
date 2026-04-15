class AudioMeterProcessor extends AudioWorkletProcessor {
  process(inputs) {
    const input = inputs[0]
    if (!input || !input[0]) {
      return true
    }

    const channelData = input[0]
    let peak = 0
    let sum = 0

    for (let index = 0; index < channelData.length; index += 1) {
      const sample = channelData[index]
      const absolute = Math.abs(sample)
      peak = Math.max(peak, absolute)
      sum += sample * sample
    }

    const rms = Math.sqrt(sum / channelData.length)
    this.port.postMessage({ peak, rms })
    return true
  }
}

registerProcessor('audio-meter-processor', AudioMeterProcessor)
