import { readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'

const rootDir = process.cwd()
const tauriConfigPath = path.join(rootDir, 'src-tauri', 'tauri.conf.json')
const bundleDir = path.join(rootDir, 'src-tauri', 'target', 'release', 'bundle', 'macos')
const releaseDir = path.join(rootDir, 'src-tauri', 'release')

const releaseBaseUrl = process.env.AUDIO_REACTIVE_RELEASE_BASE_URL

if (!releaseBaseUrl) {
  console.error('Missing AUDIO_REACTIVE_RELEASE_BASE_URL')
  process.exit(1)
}

const tauriConfig = JSON.parse(await readFile(tauriConfigPath, 'utf8'))
const version = tauriConfig.version
const files = await readdir(bundleDir)
const updaterArtifact = files.find((file) => file.endsWith('.app.tar.gz'))

if (!updaterArtifact) {
  console.error('No updater artifact found. Build with signing enabled first.')
  process.exit(1)
}

const signature = await readFile(path.join(bundleDir, `${updaterArtifact}.sig`), 'utf8')
const normalizedBaseUrl = releaseBaseUrl.replace(/\/$/, '')

const latestJson = {
  version,
  notes: `Audio Reactive ${version}`,
  pub_date: new Date().toISOString(),
  platforms: {
    'darwin-aarch64': {
      signature: signature.trim(),
      url: `${normalizedBaseUrl}/${encodeURIComponent(updaterArtifact)}`,
    },
  },
}

await writeFile(
  path.join(releaseDir, 'latest.json'),
  `${JSON.stringify(latestJson, null, 2)}\n`,
  'utf8',
)

console.log(`Generated ${path.join(releaseDir, 'latest.json')}`)
