import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import type { UpdateStatus } from '../../types'

type UpdateCallbacks = {
  onStatus: (status: UpdateStatus) => void
  feedUrl?: string
}

type UpdateEventPayload =
  | {
      state: 'checking'
      detail: string
    }
  | {
      state: 'latest'
      detail: string
    }
  | {
      state: 'available'
      detail: string
      version: string
      currentVersion: string
      body?: string
      date?: string
    }
  | {
      state: 'downloading'
      detail: string
      version: string
      downloaded: number
      contentLength?: number
    }
  | {
      state: 'ready'
      detail: string
      version: string
    }
  | {
      state: 'error'
      detail: string
    }

export async function checkForAppUpdates({
  onStatus,
  feedUrl,
}: UpdateCallbacks) {
  const unlisten = await listen<UpdateEventPayload>('updater://status', (event) => {
    onStatus(event.payload)
  })

  try {
    await invoke('run_update', {
      feedUrl: feedUrl?.trim() || null,
    })
  } catch (error) {
    onStatus({
      state: 'error',
      detail: error instanceof Error ? error.message : String(error),
    })
  } finally {
    unlisten()
  }
}
