import { useEffect, useRef } from 'react'
import { VisualEngine } from '../lib/runtime/visual-engine'
import { useAppStore } from '../store/useAppStore'

export function VisualStage() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const engineRef = useRef<VisualEngine | null>(null)
  const currentPreset = useAppStore((state) => state.currentPreset)
  const setPerformanceMetric = useAppStore((state) => state.setPerformanceMetric)

  useEffect(() => {
    if (!containerRef.current) {
      return
    }

    engineRef.current = new VisualEngine(containerRef.current, (fps) => {
      setPerformanceMetric('fps', fps)
    })
    return () => {
      engineRef.current?.dispose()
    }
  }, [setPerformanceMetric])

  useEffect(() => {
    engineRef.current?.setScene(currentPreset.scene.id)
  }, [currentPreset.scene.id])

  return (
    <div className="visual-stage" ref={containerRef}>
      <div className="visual-overlay">
        <span className="visual-tag">{currentPreset.name}</span>
        <span className="visual-tag">{currentPreset.scene.label}</span>
      </div>
    </div>
  )
}
