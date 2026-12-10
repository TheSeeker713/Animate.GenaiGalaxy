import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.dirname(fileURLToPath(import.meta.url))
const mediapipeBundle = path.join(
  root,
  'node_modules/@mediapipe/tasks-vision/vision_bundle.mjs',
)

const nextConfig: NextConfig = {
  output: 'export',
  images: { unoptimized: true },
  env: {
    NEXT_PUBLIC_LOCAL_AI_URL:
      process.env.NEXT_PUBLIC_LOCAL_AI_URL || process.env.VITE_LOCAL_AI_URL || '',
    NEXT_PUBLIC_LOCAL_AI_MODEL:
      process.env.NEXT_PUBLIC_LOCAL_AI_MODEL || process.env.VITE_LOCAL_AI_MODEL || '',
  },
  turbopack: {
    resolveAlias: {
      '@mediapipe/tasks-vision': mediapipeBundle,
    },
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      '@mediapipe/tasks-vision': mediapipeBundle,
    }
    return config
  },
}

export default nextConfig
