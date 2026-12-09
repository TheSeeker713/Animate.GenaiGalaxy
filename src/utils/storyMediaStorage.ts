import { get, set, del } from 'idb-keyval'
import type { MediaAsset, Story } from '../types/story'

const MEDIA_KEY_PREFIX = 'story-media-'

export async function persistStoryMediaBlob(assetId: string, blob: Blob): Promise<void> {
  await set(`${MEDIA_KEY_PREFIX}${assetId}`, { blob, mimeType: blob.type })
}

export async function deleteStoryMediaBlob(assetId: string): Promise<void> {
  await del(`${MEDIA_KEY_PREFIX}${assetId}`)
}

async function loadStoryMediaBlob(assetId: string): Promise<Blob | null> {
  const record = await get<{ blob: Blob; mimeType: string }>(`${MEDIA_KEY_PREFIX}${assetId}`)
  return record?.blob ?? null
}

/** Restore object URLs from IndexedDB bytes (data URLs are kept as-is). */
export async function hydrateMediaAsset(asset: MediaAsset): Promise<MediaAsset> {
  if (asset.url.startsWith('data:')) {
    return asset
  }

  const blob = await loadStoryMediaBlob(asset.id)
  if (!blob) {
    return asset
  }

  const url = URL.createObjectURL(blob)
  const thumbnail =
    asset.thumbnail && !asset.thumbnail.startsWith('blob:')
      ? asset.thumbnail
      : asset.type === 'image'
        ? url
        : asset.thumbnail

  return { ...asset, url, thumbnail }
}

export function serializeMediaAssetForDb(asset: MediaAsset): MediaAsset {
  return {
    ...asset,
    url: asset.url.startsWith('data:') ? asset.url : '',
    thumbnail:
      asset.thumbnail?.startsWith('data:') || !asset.thumbnail
        ? asset.thumbnail
        : '',
  }
}

function isMediaAsset(value: unknown): value is MediaAsset {
  if (typeof value !== 'object' || value === null) return false
  const v = value as Record<string, unknown>
  return (
    typeof v.id === 'string' &&
    (v.type === 'image' || v.type === 'video') &&
    typeof v.url === 'string' &&
    typeof v.filename === 'string'
  )
}

async function hydrateMediaInValue(value: unknown): Promise<unknown> {
  if (isMediaAsset(value)) {
    return hydrateMediaAsset(value)
  }
  if (Array.isArray(value)) {
    return Promise.all(value.map((item) => hydrateMediaInValue(item)))
  }
  if (typeof value === 'object' && value !== null) {
    const out: Record<string, unknown> = {}
    for (const [key, child] of Object.entries(value)) {
      out[key] = await hydrateMediaInValue(child)
    }
    return out
  }
  return value
}

function serializeMediaInValue(value: unknown): unknown {
  if (isMediaAsset(value)) {
    return serializeMediaAssetForDb(value)
  }
  if (Array.isArray(value)) {
    return value.map(serializeMediaInValue)
  }
  if (typeof value === 'object' && value !== null) {
    const out: Record<string, unknown> = {}
    for (const [key, child] of Object.entries(value)) {
      out[key] = serializeMediaInValue(child)
    }
    return out
  }
  return value
}

export async function hydrateStoryMedia(story: Story): Promise<Story> {
  const mediaLibrary = await Promise.all(
    (story.mediaLibrary || []).map((asset) => hydrateMediaAsset(asset))
  )
  const nodes = await Promise.all(
    (story.nodes || []).map(async (node) => ({
      ...node,
      data: (await hydrateMediaInValue(node.data)) as typeof node.data,
    }))
  )
  const locations = await Promise.all(
    (story.locations || []).map(async (loc) => ({
      ...loc,
      backgroundImage: loc.backgroundImage
        ? await hydrateMediaAsset(loc.backgroundImage)
        : undefined,
    }))
  )
  const characters = await Promise.all(
    (story.characters || []).map(async (char) => ({
      ...char,
      thumbnail: char.thumbnail ? await hydrateMediaAsset(char.thumbnail) : undefined,
    }))
  )

  return {
    ...story,
    mediaLibrary,
    nodes,
    locations,
    characters,
  }
}

export function serializeStoryMediaForDb(story: Story): Story {
  return {
    ...story,
    mediaLibrary: (story.mediaLibrary || []).map(serializeMediaAssetForDb),
    nodes: story.nodes.map((node) => ({
      ...node,
      data: serializeMediaInValue(node.data) as typeof node.data,
    })),
    locations: story.locations.map((loc) => ({
      ...loc,
      backgroundImage: loc.backgroundImage
        ? serializeMediaAssetForDb(loc.backgroundImage)
        : undefined,
    })),
    characters: story.characters.map((char) => ({
      ...char,
      thumbnail: char.thumbnail ? serializeMediaAssetForDb(char.thumbnail) : undefined,
    })),
  }
}

/** Persist bytes for assets that still only exist as in-memory blob URLs before save. */
export async function ensureStoryMediaPersisted(story: Story): Promise<void> {
  const assets: MediaAsset[] = [...(story.mediaLibrary || [])]

  const collect = (value: unknown) => {
    if (isMediaAsset(value)) {
      assets.push(value)
      return
    }
    if (Array.isArray(value)) {
      value.forEach(collect)
      return
    }
    if (typeof value === 'object' && value !== null) {
      Object.values(value).forEach(collect)
    }
  }

  story.nodes.forEach((node) => collect(node.data))
  story.locations.forEach((loc) => collect(loc.backgroundImage))
  story.characters.forEach((char) => collect(char.thumbnail))

  const seen = new Set<string>()
  for (const asset of assets) {
    if (!asset.id || seen.has(asset.id)) continue
    seen.add(asset.id)

    if (!asset.url.startsWith('blob:')) {
      if (asset.url.startsWith('data:')) {
        const res = await fetch(asset.url)
        const blob = await res.blob()
        await persistStoryMediaBlob(asset.id, blob)
      }
      continue
    }

    const res = await fetch(asset.url)
    const blob = await res.blob()
    await persistStoryMediaBlob(asset.id, blob)
  }
}