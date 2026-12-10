import type { LineData, ShapeData } from '../types'
import { strokeOutline } from './strokeGeometry'

type PaintableLayer = {
  visible?: boolean
  opacity?: number
  imageData?: string
  lines?: LineData[]
  shapes?: ShapeData[]
}

function paintOutline(ctx: CanvasRenderingContext2D, outline: number[][], color: string, erase: boolean) {
  if (outline.length < 3) return
  ctx.save()
  ctx.globalCompositeOperation = erase ? 'destination-out' : 'source-over'
  ctx.beginPath()
  ctx.moveTo(outline[0][0], outline[0][1])
  for (let i = 1; i < outline.length; i++) ctx.lineTo(outline[i][0], outline[i][1])
  ctx.closePath()
  ctx.fillStyle = erase ? 'rgba(0,0,0,1)' : color
  ctx.fill()
  ctx.restore()
}

function paintShape(ctx: CanvasRenderingContext2D, shape: ShapeData) {
  ctx.save()
  ctx.strokeStyle = shape.color
  ctx.fillStyle = shape.fill && shape.fill !== 'transparent' ? shape.fill : shape.color
  ctx.lineWidth = Math.max(1, shape.strokeWidth || 1)
  if (shape.type === 'rectangle') {
    const w = shape.width ?? 0
    const h = shape.height ?? 0
    if (shape.fill && shape.fill !== 'transparent') ctx.fillRect(shape.x, shape.y, w, h)
    ctx.strokeRect(shape.x, shape.y, w, h)
  } else if (shape.type === 'ellipse') {
    const w = shape.width ?? 0
    const h = shape.height ?? 0
    ctx.beginPath()
    ctx.ellipse(shape.x + w / 2, shape.y + h / 2, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2)
    if (shape.fill && shape.fill !== 'transparent') ctx.fill()
    ctx.stroke()
  } else if (shape.type === 'line') {
    ctx.beginPath()
    ctx.moveTo(shape.x, shape.y)
    ctx.lineTo(shape.x2 ?? shape.x, shape.y2 ?? shape.y)
    ctx.stroke()
  } else if (shape.type === 'text' && shape.text) {
    const fontSize = shape.fontSize ?? 24
    ctx.fillStyle = shape.color
    ctx.font = `${fontSize}px ${shape.fontFamily || 'sans-serif'}`
    ctx.textBaseline = 'top'
    ctx.fillText(shape.text, shape.x, shape.y)
  }
  ctx.restore()
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

export async function paintLayer(
  ctx: CanvasRenderingContext2D,
  layer: PaintableLayer,
  docWidth: number,
  docHeight: number,
) {
  if (layer.visible === false) return
  const off = document.createElement('canvas')
  off.width = Math.max(1, docWidth)
  off.height = Math.max(1, docHeight)
  const layerCtx = off.getContext('2d')
  if (!layerCtx) return

  if (layer.imageData) {
    const img = await loadImage(layer.imageData)
    if (img) layerCtx.drawImage(img, 0, 0, off.width, off.height)
  }
  for (const line of layer.lines ?? []) {
    paintOutline(layerCtx, strokeOutline(line), line.color, line.tool === 'eraser')
  }
  for (const shape of layer.shapes ?? []) paintShape(layerCtx, shape)

  ctx.save()
  ctx.globalAlpha = layer.opacity ?? 1
  ctx.drawImage(off, 0, 0)
  ctx.restore()
}

export async function rasterizeFrame(
  frame: { layers: PaintableLayer[] },
  width: number,
  height: number,
  background: string,
  docWidth: number,
  docHeight: number,
): Promise<HTMLCanvasElement> {
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, width)
  canvas.height = Math.max(1, height)
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.fillStyle = background || '#FAF9F6'
  ctx.fillRect(0, 0, canvas.width, canvas.height)

  const source = document.createElement('canvas')
  source.width = Math.max(1, docWidth)
  source.height = Math.max(1, docHeight)
  const sourceCtx = source.getContext('2d')
  if (!sourceCtx) return canvas
  sourceCtx.fillStyle = background || '#FAF9F6'
  sourceCtx.fillRect(0, 0, source.width, source.height)
  for (const layer of frame.layers) {
    await paintLayer(sourceCtx, layer, source.width, source.height)
  }
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const match = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
  if (!match) return null
  return { r: parseInt(match[1], 16), g: parseInt(match[2], 16), b: parseInt(match[3], 16) }
}

export async function floodFillLayer(
  layer: PaintableLayer,
  docWidth: number,
  docHeight: number,
  x: number,
  y: number,
  color: string,
): Promise<string | null> {
  const fill = hexToRgb(color)
  if (!fill) return null
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, docWidth)
  canvas.height = Math.max(1, docHeight)
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  await paintLayer(ctx, { ...layer, opacity: 1, visible: true }, canvas.width, canvas.height)
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const pixels = imageData.data
  const w = canvas.width
  const h = canvas.height
  const px0 = Math.floor(x)
  const py0 = Math.floor(y)
  if (px0 < 0 || py0 < 0 || px0 >= w || py0 >= h) return null
  const start = (py0 * w + px0) * 4
  const tR = pixels[start]
  const tG = pixels[start + 1]
  const tB = pixels[start + 2]
  const tA = pixels[start + 3]
  if (tR === fill.r && tG === fill.g && tB === fill.b && tA === 255) return null
  const match = (i: number) =>
    pixels[i] === tR && pixels[i + 1] === tG && pixels[i + 2] === tB && pixels[i + 3] === tA
  const stack: [number, number][] = [[px0, py0]]
  const visited = new Uint8Array(w * h)
  while (stack.length > 0) {
    const [sx, sy] = stack.pop()!
    if (sy < 0 || sy >= h) continue
    let left = sx
    while (left > 0 && match((sy * w + (left - 1)) * 4)) left--
    let right = sx
    while (right < w - 1 && match((sy * w + (right + 1)) * 4)) right++
    let prevAbove = false
    let prevBelow = false
    for (let cx = left; cx <= right; cx++) {
      const idx = (sy * w + cx) * 4
      pixels[idx] = fill.r
      pixels[idx + 1] = fill.g
      pixels[idx + 2] = fill.b
      pixels[idx + 3] = 255
      visited[sy * w + cx] = 1
      if (sy > 0) {
        const above = ((sy - 1) * w + cx) * 4
        const aboveMatch = match(above) && !visited[(sy - 1) * w + cx]
        if (aboveMatch && !prevAbove) stack.push([cx, sy - 1])
        prevAbove = aboveMatch
      }
      if (sy < h - 1) {
        const below = ((sy + 1) * w + cx) * 4
        const belowMatch = match(below) && !visited[(sy + 1) * w + cx]
        if (belowMatch && !prevBelow) stack.push([cx, sy + 1])
        prevBelow = belowMatch
      }
    }
  }
  ctx.putImageData(imageData, 0, 0)
  return canvas.toDataURL('image/png')
}

export async function sampleDocumentColor(
  layers: PaintableLayer[],
  docWidth: number,
  docHeight: number,
  x: number,
  y: number,
  background: string,
): Promise<string | null> {
  const canvas = await rasterizeFrame({ layers }, docWidth, docHeight, background, docWidth, docHeight)
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const px = Math.floor(x)
  const py = Math.floor(y)
  if (px < 0 || py < 0 || px >= canvas.width || py >= canvas.height) return null
  const pixel = ctx.getImageData(px, py, 1, 1).data
  const hex = `#${[pixel[0], pixel[1], pixel[2]].map((n) => n.toString(16).padStart(2, '0')).join('')}`
  return hex
}
