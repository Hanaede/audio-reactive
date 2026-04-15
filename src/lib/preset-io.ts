import { migrateScenePreset } from './runtime/preset-schema'
import type { ScenePreset } from '../types'

const FILE_PREFIX = 'audio-reactive-preset'

export function exportPreset(preset: ScenePreset) {
  const content = JSON.stringify(preset, null, 2)
  const blob = new Blob([content], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${FILE_PREFIX}-${preset.id}.json`
  anchor.click()
  URL.revokeObjectURL(url)
}

export async function importPresetFromFile(file: File): Promise<ScenePreset> {
  const text = await file.text()
  const parsed = JSON.parse(text)
  return migrateScenePreset(parsed)
}
