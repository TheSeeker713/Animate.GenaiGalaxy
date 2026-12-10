'use client'

import { useEffect, useMemo, useState } from 'react'
import { CanvasTexture, DoubleSide, SRGBColorSpace, Texture } from 'three'
import type { LineData, ShapeData } from '../../types'
import { outlineToGeometry, strokeOutline } from '../../utils/strokeGeometry'

const materialProps = {
  toneMapped: false,
  depthTest: false,
  depthWrite: false,
  side: DoubleSide,
} as const

export function StrokeMesh({
  line,
  paperColor,
  renderOrder,
  opacity = 1,
}: {
  line: LineData
  paperColor: string
  renderOrder: number
  opacity?: number
}) {
  const geometry = useMemo(() => outlineToGeometry(strokeOutline(line)), [line])
  useEffect(() => () => geometry?.dispose(), [geometry])
  if (!geometry) return null
  return (
    <mesh geometry={geometry} renderOrder={renderOrder} frustumCulled={false}>
      <meshBasicMaterial
        {...materialProps}
        color={line.tool === 'eraser' ? paperColor : line.color}
        transparent={line.tool === 'eraser' || opacity < 1}
        opacity={opacity}
      />
    </mesh>
  )
}

export function ShapeMesh({ shape, renderOrder }: { shape: ShapeData; renderOrder: number }) {
  if (shape.type === 'text') return <TextStamp shape={shape} renderOrder={renderOrder} />
  if (shape.type === 'line') {
    const x2 = shape.x2 ?? shape.x
    const y2 = shape.y2 ?? shape.y
    const dx = x2 - shape.x
    const dy = y2 - shape.y
    const length = Math.max(1, Math.hypot(dx, dy))
    return (
      <mesh
        position={[shape.x + dx / 2, shape.y + dy / 2, 0]}
        rotation={[0, 0, Math.atan2(dy, dx)]}
        renderOrder={renderOrder}
        frustumCulled={false}
      >
        <planeGeometry args={[length, Math.max(1, shape.strokeWidth)]} />
        <meshBasicMaterial {...materialProps} color={shape.color} />
      </mesh>
    )
  }
  const width = Math.max(1, shape.width ?? 1)
  const height = Math.max(1, shape.height ?? 1)
  const fill = shape.fill && shape.fill !== 'transparent' ? shape.fill : shape.color
  if (shape.type === 'ellipse') {
    return (
      <mesh
        position={[shape.x + width / 2, shape.y + height / 2, 0]}
        scale={[width / 2, height / 2, 1]}
        renderOrder={renderOrder}
        frustumCulled={false}
      >
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial {...materialProps} color={fill} />
      </mesh>
    )
  }
  return (
    <mesh position={[shape.x + width / 2, shape.y + height / 2, 0]} renderOrder={renderOrder} frustumCulled={false}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial {...materialProps} color={fill} />
    </mesh>
  )
}

function TextStamp({ shape, renderOrder }: { shape: ShapeData; renderOrder: number }) {
  const stamp = useMemo(() => {
    const fontSize = shape.fontSize ?? 24
    const canvas = document.createElement('canvas')
    const measure = canvas.getContext('2d')
    if (!measure) return null
    measure.font = `${fontSize}px ${shape.fontFamily || 'sans-serif'}`
    const text = shape.text || ''
    const width = Math.max(1, Math.ceil(measure.measureText(text).width) + 8)
    const height = Math.max(1, Math.ceil(fontSize * 1.4))
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    ctx.font = `${fontSize}px ${shape.fontFamily || 'sans-serif'}`
    ctx.fillStyle = shape.color
    ctx.textBaseline = 'top'
    ctx.fillText(text, 4, 4)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.needsUpdate = true
    return { texture, width, height }
  }, [shape])

  useEffect(() => () => stamp?.texture.dispose(), [stamp])
  if (!stamp) return null
  return (
    <mesh position={[shape.x + stamp.width / 2, shape.y + stamp.height / 2, 0]} renderOrder={renderOrder} frustumCulled={false}>
      <planeGeometry args={[stamp.width, stamp.height]} />
      <meshBasicMaterial {...materialProps} map={stamp.texture} transparent />
    </mesh>
  )
}

export function ImagePlane({
  src,
  width,
  height,
  opacity,
  renderOrder,
}: {
  src: string
  width: number
  height: number
  opacity: number
  renderOrder: number
}) {
  const [texture, setTexture] = useState<Texture | null>(null)
  useEffect(() => {
    const image = new Image()
    const map = new Texture(image)
    map.colorSpace = SRGBColorSpace
    image.onload = () => {
      map.needsUpdate = true
      setTexture(map)
    }
    image.src = src
    return () => {
      map.dispose()
      setTexture(null)
    }
  }, [src])
  if (!texture) return null
  return (
    <mesh position={[width / 2, height / 2, 0]} renderOrder={renderOrder} frustumCulled={false}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial {...materialProps} map={texture} transparent opacity={opacity} />
    </mesh>
  )
}
