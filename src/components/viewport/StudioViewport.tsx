'use client'

import { Canvas, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useRef, type ReactNode } from 'react'

type DocumentViewProps = {
  zoom: number
  panX: number
  panY: number
  children: ReactNode
}

function ReportBackend({ onRenderer }: { onRenderer?: (backend: string) => void }) {
  const renderer = useThree((state) => state.renderer) as {
    isWebGPURenderer?: boolean
    backend?: { isWebGPUBackend?: boolean }
  }
  useEffect(() => {
    const backend = renderer?.backend
    const name = backend?.isWebGPUBackend
      ? 'webgpu'
      : backend
        ? 'webgl'
        : renderer?.isWebGPURenderer
          ? 'webgpu'
          : 'webgl'
    onRenderer?.(name)
  }, [onRenderer, renderer])
  return null
}

export function DocumentView({ zoom, panX, panY, children }: DocumentViewProps) {
  const size = useThree((state) => state.size)
  return (
    <group position={[panX - size.width / 2, size.height / 2 - panY, 0]} scale={[zoom, -zoom, 1]}>
      {children}
    </group>
  )
}

type StudioViewportProps = {
  children: ReactNode
  onRenderer?: (backend: string) => void
}

export function StudioViewport({ children, onRenderer }: StudioViewportProps) {
  return (
    <Suspense fallback={null}>
      <Canvas
        orthographic
        camera={{ position: [0, 0, 10], zoom: 1, near: 0.1, far: 2000 }}
        dpr={[1, 2]}
        style={{ width: '100%', height: '100%', display: 'block', touchAction: 'none' }}
        onCreated={({ scene }) => {
          scene.background = null
        }}
      >
        <ReportBackend onRenderer={onRenderer} />
        {children}
      </Canvas>
    </Suspense>
  )
}

export function useFitDocument(
  ready: boolean,
  documentWidth: number,
  documentHeight: number,
  viewWidth: number,
  viewHeight: number,
  setZoom: (zoom: number) => void,
  setPan: (x: number, y: number) => void,
) {
  const fitted = useRef(false)
  useEffect(() => {
    if (fitted.current) return
    if (!ready || documentWidth <= 0 || documentHeight <= 0 || viewWidth <= 0 || viewHeight <= 0) return
    const fit = Math.max(0.05, Math.min(5, Math.min(viewWidth / documentWidth, viewHeight / documentHeight) * 0.85))
    setZoom(fit)
    setPan((viewWidth - documentWidth * fit) / 2, (viewHeight - documentHeight * fit) / 2)
    fitted.current = true
  }, [ready, documentWidth, documentHeight, viewWidth, viewHeight, setZoom, setPan])
}
