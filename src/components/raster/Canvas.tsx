'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useAnimationStore } from '../../store/useAnimationStore'
import type { LineData, ShapeData } from '../../types'
import { detectDeviceType, extractPressure } from '../../utils/pressureInput'
import { floodFillLayer, sampleDocumentColor } from '../../utils/rasterizeDocument'
import { DocumentView, StudioViewport, useFitDocument } from '../viewport/StudioViewport'
import { ImagePlane, ShapeMesh, StrokeMesh } from '../viewport/DocumentInk'
import { Dialog } from '../ui/Dialog'
import { DoubleSide } from 'three'

type Point = { x: number; y: number }

function clientToDoc(
  clientX: number,
  clientY: number,
  el: HTMLElement,
  zoom: number,
  panX: number,
  panY: number,
): Point {
  const rect = el.getBoundingClientRect()
  return {
    x: (clientX - rect.left - panX) / zoom,
    y: (clientY - rect.top - panY) / zoom,
  }
}

function tiltPressure(event: PointerEvent): number {
  const pressure = extractPressure(event)
  if (event.pointerType !== 'pen') return pressure
  const tilt = Math.min(90, Math.hypot(event.tiltX || 0, event.tiltY || 0))
  const altitude = 1 - tilt / 90
  return Math.max(0.05, Math.min(1, pressure * (0.55 + 0.45 * altitude)))
}

function snapEnd(start: Point, end: Point, tool: string, shift: boolean): Point {
  if (!shift) return end
  const dx = end.x - start.x
  const dy = end.y - start.y
  if (tool === 'line') {
    const dist = Math.hypot(dx, dy)
    const angle = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4)
    return { x: start.x + dist * Math.cos(angle), y: start.y + dist * Math.sin(angle) }
  }
  if (tool === 'rectangle' || tool === 'ellipse') {
    const side = Math.max(Math.abs(dx), Math.abs(dy))
    return { x: start.x + side * Math.sign(dx || 1), y: start.y + side * Math.sign(dy || 1) }
  }
  return end
}

export default function Canvas() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [lines, setLines] = useState<LineData[]>([])
  const [shapes, setShapes] = useState<ShapeData[]>([])
  const [isDrawing, setIsDrawing] = useState(false)
  const [tempShape, setTempShape] = useState<{ start: Point; end: Point } | null>(null)
  const [shiftHeld, setShiftHeld] = useState(false)
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 })
  const [textDraft, setTextDraft] = useState<{ point: Point; value: string } | null>(null)
  const [rendererName, setRendererName] = useState('starting')
  const linesRef = useRef(lines)
  const shapesRef = useRef(shapes)
  const drawingRef = useRef(false)
  const penDownRef = useRef(false)
  const pointersRef = useRef(new Map<number, { x: number; y: number; type: string }>())
  const gestureRef = useRef<{ dist: number; zoom: number; panX: number; panY: number; docX: number; docY: number } | null>(null)
  const pressureStrokeRef = useRef(false)
  linesRef.current = lines
  shapesRef.current = shapes

  const {
    currentTool,
    brushSize,
    brushColor,
    fillColor,
    textSize,
    textFont,
    canvasColor,
    documentWidth,
    documentHeight,
    puppetMode,
    onionSkinEnabled,
    currentFrameIndex,
    currentLayerIndex,
    frames,
    zoom,
    panX,
    panY,
    pushHistory,
    saveFrameDrawing,
    setZoom,
    setPan,
    setBrushColor,
    addColorToPalette,
  } = useAnimationStore()

  const currentFrame = frames[currentFrameIndex]
  const currentLayer = currentFrame?.layers[currentLayerIndex]
  const previousFrame = currentFrameIndex > 0 ? frames[currentFrameIndex - 1] : null

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.key === 'Shift') setShiftHeld(true)
    }
    const up = (event: KeyboardEvent) => {
      if (event.key === 'Shift') setShiftHeld(false)
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  useEffect(() => {
    if (drawingRef.current || !currentLayer) return
    setLines(currentLayer.lines || [])
    setShapes(currentLayer.shapes || [])
  }, [currentFrameIndex, currentLayerIndex, currentLayer])

  useEffect(() => {
    if (isDrawing || (lines.length === 0 && shapes.length === 0)) return
    const timer = setTimeout(() => {
      saveFrameDrawing(currentFrameIndex, currentLayerIndex, lines, shapes, '')
    }, 500)
    return () => clearTimeout(timer)
  }, [lines, shapes, currentFrameIndex, currentLayerIndex, saveFrameDrawing, isDrawing])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const update = () => {
      const rect = el.getBoundingClientRect()
      setStageSize({ width: Math.floor(rect.width), height: Math.floor(rect.height) })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  useFitDocument(
    stageSize.width > 0,
    documentWidth,
    documentHeight,
    stageSize.width,
    stageSize.height,
    setZoom,
    setPan,
  )

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const { zoom: oldScale, panX: px, panY: py, setZoom: applyZoom, setPan: applyPan } = useAnimationStore.getState()
      if (event.shiftKey) {
        applyPan(px - event.deltaY * 0.8, py)
        return
      }
      if (event.altKey) {
        applyPan(px, py - event.deltaY * 0.8)
        return
      }
      const rect = el.getBoundingClientRect()
      const pointerX = event.clientX - rect.left
      const pointerY = event.clientY - rect.top
      const next = Math.max(0.05, Math.min(10, event.deltaY < 0 ? oldScale * 1.1 : oldScale / 1.1))
      const docX = (pointerX - px) / oldScale
      const docY = (pointerY - py) / oldScale
      applyZoom(next)
      applyPan(pointerX - docX * next, pointerY - docY * next)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const docPoint = useCallback((clientX: number, clientY: number) => {
    const el = containerRef.current
    if (!el) return null
    const { zoom: z, panX: x, panY: y } = useAnimationStore.getState()
    return clientToDoc(clientX, clientY, el, z, x, y)
  }, [])

  const appendSamples = (events: PointerEvent[]) => {
    const last = linesRef.current[linesRef.current.length - 1]
    if (!last) return
    const points = [...last.points]
    const pressures = last.pressures ? [...last.pressures] : undefined
    for (const event of events) {
      const pos = docPoint(event.clientX, event.clientY)
      if (!pos) continue
      points.push(pos.x, pos.y)
      if (pressureStrokeRef.current && pressures) pressures.push(tiltPressure(event))
    }
    const next = [...linesRef.current.slice(0, -1), { ...last, points, pressures }]
    linesRef.current = next
    setLines(next)
  }

  const finishShape = () => {
    if (!tempShape) return
    const { currentTool: tool, brushColor: color, brushSize: size, fillColor: fill } = useAnimationStore.getState()
    if (tool !== 'rectangle' && tool !== 'ellipse' && tool !== 'line') return
    const start = tempShape.start
    const end = tempShape.end
    const dx = Math.abs(end.x - start.x)
    const dy = Math.abs(end.y - start.y)
    if (dx <= 2 && dy <= 2) {
      setTempShape(null)
      return
    }
    const shape: ShapeData = {
      id: crypto.randomUUID(),
      type: tool,
      x: tool === 'line' ? start.x : Math.min(start.x, end.x),
      y: tool === 'line' ? start.y : Math.min(start.y, end.y),
      width: dx,
      height: dy,
      x2: tool === 'line' ? end.x : undefined,
      y2: tool === 'line' ? end.y : undefined,
      color,
      strokeWidth: size,
      fill: fill !== 'transparent' ? fill : undefined,
    }
    const next = [...shapesRef.current, shape]
    shapesRef.current = next
    setShapes(next)
    setTempShape(null)
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (puppetMode) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      /* The pointer is already gone, or this event was synthesized. */
    }
    pointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      type: event.pointerType,
    })
    if (event.pointerType === 'pen') penDownRef.current = true
    if (event.pointerType === 'touch' && penDownRef.current) return
    if (pointersRef.current.size >= 2) {
      if (drawingRef.current) {
        const trimmed = linesRef.current.slice(0, -1)
        linesRef.current = trimmed
        setLines(trimmed)
        drawingRef.current = false
        setIsDrawing(false)
      }
      const pts = [...pointersRef.current.values()]
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1
      const midX = (pts[0].x + pts[1].x) / 2
      const midY = (pts[0].y + pts[1].y) / 2
      const pos = docPoint(midX, midY)
      const view = useAnimationStore.getState()
      gestureRef.current = {
        dist,
        zoom: view.zoom,
        panX: view.panX,
        panY: view.panY,
        docX: pos?.x ?? 0,
        docY: pos?.y ?? 0,
      }
      return
    }

    const native = event.nativeEvent
    if (native.button === 1 || (native.button === 0 && native.altKey)) {
      gestureRef.current = {
        dist: 0,
        zoom: zoom,
        panX,
        panY,
        docX: native.clientX,
        docY: native.clientY,
      }
      return
    }

    const pos = docPoint(native.clientX, native.clientY)
    if (!pos) return
    const tool = useAnimationStore.getState().currentTool
    if (tool === 'brush' || tool === 'eraser') {
      const deviceType = detectDeviceType(native)
      const hasPressure = deviceType === 'pen' || (deviceType === 'touch' && native.pressure !== 0.5)
      pressureStrokeRef.current = hasPressure
      const stroke: LineData = {
        tool,
        points: [pos.x, pos.y],
        color: brushColor,
        size: brushSize,
        pressures: hasPressure ? [tiltPressure(native)] : undefined,
        deviceType,
      }
      const next = [...linesRef.current, stroke]
      linesRef.current = next
      setLines(next)
      drawingRef.current = true
      setIsDrawing(true)
      return
    }
    if (tool === 'rectangle' || tool === 'ellipse' || tool === 'line') {
      setTempShape({ start: pos, end: pos })
      drawingRef.current = true
      setIsDrawing(true)
      return
    }
    if (tool === 'fill') {
      const layer = useAnimationStore.getState().frames[currentFrameIndex]?.layers[currentLayerIndex]
      if (!layer) return
      void floodFillLayer(
        { ...layer, lines: linesRef.current, shapes: shapesRef.current },
        documentWidth,
        documentHeight,
        pos.x,
        pos.y,
        brushColor,
      ).then((dataUrl) => {
        if (!dataUrl) return
        saveFrameDrawing(currentFrameIndex, currentLayerIndex, [], [], dataUrl)
        setLines([])
        setShapes([])
        linesRef.current = []
        shapesRef.current = []
        pushHistory()
      })
      return
    }
    if (tool === 'eyedropper') {
      void sampleDocumentColor(
        frames[currentFrameIndex]?.layers.map((layer, index) =>
          index === currentLayerIndex ? { ...layer, lines, shapes } : layer,
        ) ?? [],
        documentWidth,
        documentHeight,
        pos.x,
        pos.y,
        canvasColor,
      ).then((sampled) => {
        if (!sampled) return
        setBrushColor(sampled)
        addColorToPalette(sampled)
      })
      return
    }
    if (tool === 'text') {
      setTextDraft({ point: pos, value: '' })
    }
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const known = pointersRef.current.get(event.pointerId)
    if (known) pointersRef.current.set(event.pointerId, { ...known, x: event.clientX, y: event.clientY })
    if (event.pointerType === 'touch' && penDownRef.current && !drawingRef.current) return

    if (pointersRef.current.size >= 2 && gestureRef.current && gestureRef.current.dist > 0) {
      const pts = [...pointersRef.current.values()]
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y) || 1
      const midX = (pts[0].x + pts[1].x) / 2
      const midY = (pts[0].y + pts[1].y) / 2
      const nextZoom = Math.max(0.05, Math.min(10, gestureRef.current.zoom * (dist / gestureRef.current.dist)))
      setZoom(nextZoom)
      setPan(midX - gestureRef.current.docX * nextZoom, midY - gestureRef.current.docY * nextZoom)
      return
    }

    if (gestureRef.current && gestureRef.current.dist === 0) {
      const dx = event.clientX - gestureRef.current.docX
      const dy = event.clientY - gestureRef.current.docY
      setPan(gestureRef.current.panX + dx, gestureRef.current.panY + dy)
      return
    }

    if (!drawingRef.current) return
    const tool = useAnimationStore.getState().currentTool
    if (tool === 'brush' || tool === 'eraser') {
      const coalesced = event.nativeEvent.getCoalescedEvents?.() ?? [event.nativeEvent]
      appendSamples(coalesced.length > 0 ? coalesced : [event.nativeEvent])
      return
    }
    const pos = docPoint(event.clientX, event.clientY)
    if (!pos || !tempShape) return
    setTempShape({ start: tempShape.start, end: snapEnd(tempShape.start, pos, tool, shiftHeld) })
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(event.pointerId)
    if (event.pointerType === 'pen' && ![...pointersRef.current.values()].some((pointer) => pointer.type === 'pen')) {
      penDownRef.current = false
    }
    if (pointersRef.current.size < 2) gestureRef.current = null
    if (pointersRef.current.size > 0) return
    if (drawingRef.current) {
      finishShape()
      drawingRef.current = false
      setIsDrawing(false)
      pushHistory()
    }
  }

  const commitText = () => {
    const draft = textDraft
    setTextDraft(null)
    const value = draft?.value.trim()
    if (!draft || !value) return
    const shape: ShapeData = {
      id: crypto.randomUUID(),
      type: 'text',
      x: draft.point.x,
      y: draft.point.y,
      color: brushColor,
      strokeWidth: 0,
      text: value,
      fontSize: textSize,
      fontFamily: textFont,
    }
    const next = [...shapesRef.current, shape]
    shapesRef.current = next
    setShapes(next)
    pushHistory()
  }

  const previewShape: ShapeData | null = tempShape
    ? {
        id: 'preview',
        type: currentTool === 'ellipse' || currentTool === 'line' || currentTool === 'rectangle' ? currentTool : 'rectangle',
        x: currentTool === 'line' ? tempShape.start.x : Math.min(tempShape.start.x, tempShape.end.x),
        y: currentTool === 'line' ? tempShape.start.y : Math.min(tempShape.start.y, tempShape.end.y),
        width: Math.abs(tempShape.end.x - tempShape.start.x),
        height: Math.abs(tempShape.end.y - tempShape.start.y),
        x2: tempShape.end.x,
        y2: tempShape.end.y,
        color: brushColor,
        strokeWidth: brushSize,
        fill: fillColor !== 'transparent' ? fillColor : undefined,
      }
    : null

  return (
    <div
      ref={containerRef}
      className="absolute inset-0"
      style={{ touchAction: 'none' }}
      data-renderer={rendererName}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
    >
      <StudioViewport onRenderer={setRendererName}>
        <DocumentView zoom={zoom} panX={panX} panY={panY}>
          <mesh position={[documentWidth / 2, documentHeight / 2, 0]} renderOrder={0} frustumCulled={false}>
            <planeGeometry args={[documentWidth, documentHeight]} />
            <meshBasicMaterial color={canvasColor} toneMapped={false} side={DoubleSide} />
          </mesh>
          {onionSkinEnabled && previousFrame?.layers.map((layer) => (
            <group key={`onion-${layer.id}`}>
              {layer.visible && layer.imageData && (
                <ImagePlane src={layer.imageData} width={documentWidth} height={documentHeight} opacity={0.28} renderOrder={1} />
              )}
              {layer.visible && layer.lines.map((line, index) => (
                <StrokeMesh
                  key={`onion-line-${layer.id}-${index}`}
                  line={line}
                  paperColor={canvasColor}
                  renderOrder={2}
                  opacity={0.28 * layer.opacity}
                />
              ))}
            </group>
          ))}
          {currentFrame?.layers.map((layer, layerIndex) => {
            if (!layer.visible) return null
            const live = layerIndex === currentLayerIndex
            const layerLines = live ? lines : layer.lines
            const layerShapes = live ? shapes : layer.shapes
            return (
              <group key={layer.id}>
                {layer.imageData && (
                  <ImagePlane
                    src={layer.imageData}
                    width={documentWidth}
                    height={documentHeight}
                    opacity={layer.opacity}
                    renderOrder={10 + layerIndex}
                  />
                )}
                {layerLines.map((line, index) => (
                  <StrokeMesh
                    key={`${layer.id}-line-${index}`}
                    line={line}
                    paperColor={canvasColor}
                    renderOrder={20 + layerIndex * 100 + index}
                  />
                ))}
                {layerShapes.map((shape) => (
                  <ShapeMesh key={shape.id} shape={shape} renderOrder={80 + layerIndex} />
                ))}
              </group>
            )
          })}
          {previewShape && <ShapeMesh shape={previewShape} renderOrder={400} />}
        </DocumentView>
      </StudioViewport>
      {rendererName === 'webgpu' || rendererName === 'webgl' ? (
        <p className="pointer-events-none absolute right-3 top-3 rounded-full border border-[var(--studio-border)] bg-black/50 px-2 py-1 text-[10px] uppercase tracking-wide text-[var(--studio-text-dim)]">
          {rendererName === 'webgpu' ? 'WebGPU' : 'WebGL'}
        </p>
      ) : null}
      <Dialog
        open={textDraft !== null}
        title="Add text"
        confirmLabel="Place text"
        onClose={() => setTextDraft(null)}
        onConfirm={commitText}
      >
        <input
          autoFocus
          value={textDraft?.value ?? ''}
          onChange={(event) => setTextDraft((draft) => (draft ? { ...draft, value: event.target.value } : draft))}
          className="studio-input mt-2 w-full px-3 py-2"
          placeholder="Type on the canvas"
        />
      </Dialog>
    </div>
  )
}
