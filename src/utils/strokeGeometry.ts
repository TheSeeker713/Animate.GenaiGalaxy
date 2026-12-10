import { getStroke } from 'perfect-freehand'
import { Shape, ShapeGeometry } from 'three'
import type { LineData } from '../types'

export function lineToInput(line: LineData): number[][] {
  const points: number[][] = []
  for (let i = 0; i < line.points.length; i += 2) {
    const pressure = line.pressures?.[i / 2]
    if (pressure == null) points.push([line.points[i], line.points[i + 1]])
    else points.push([line.points[i], line.points[i + 1], pressure])
  }
  return points
}

export function strokeOutline(line: LineData): number[][] {
  const input = lineToInput(line)
  if (input.length === 0) return []
  const hasPressure = Boolean(line.pressures && line.pressures.length > 0)
  return getStroke(input, {
    size: Math.max(1, line.size),
    thinning: hasPressure ? 0.6 : 0,
    smoothing: 0.5,
    streamline: 0.5,
    simulatePressure: !hasPressure,
    last: true,
  })
}

export function outlineToGeometry(outline: number[][]): ShapeGeometry | null {
  if (outline.length < 3) return null
  const shape = new Shape()
  shape.moveTo(outline[0][0], outline[0][1])
  for (let i = 1; i < outline.length; i++) {
    shape.lineTo(outline[i][0], outline[i][1])
  }
  shape.closePath()
  return new ShapeGeometry(shape)
}
