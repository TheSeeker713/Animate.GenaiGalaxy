import { describe, expect, it } from 'vitest'
import { strokeOutline } from './strokeGeometry'
import type { LineData } from '../types'

describe('strokeOutline', () => {
  it('builds a filled outline from pressure samples', () => {
    const line: LineData = {
      tool: 'brush',
      points: [0, 0, 20, 8, 40, 0],
      color: '#111111',
      size: 8,
      pressures: [0.2, 0.8, 0.4],
      deviceType: 'pen',
    }
    const outline = strokeOutline(line)
    expect(outline.length).toBeGreaterThan(3)
  })
})
