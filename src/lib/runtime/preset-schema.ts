import { builtinPresets } from '../../data/presets'
import type { ScenePreset } from '../../types'

export function migrateScenePreset(input: unknown): ScenePreset {
  if (!input || typeof input !== 'object') {
    return structuredClone(builtinPresets[0])
  }

  const candidate = input as Partial<ScenePreset>

  if (
    typeof candidate.schemaVersion === 'number' &&
    candidate.patch &&
    Array.isArray(candidate.patch.nodes) &&
    Array.isArray(candidate.patch.connections)
  ) {
    return candidate as ScenePreset
  }

  const fallback = structuredClone(builtinPresets[0])

  if (typeof candidate.name === 'string') {
    fallback.name = candidate.name
  }

  return fallback
}
