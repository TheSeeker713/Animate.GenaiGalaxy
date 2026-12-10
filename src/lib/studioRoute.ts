export type StudioRoute =
  | { kind: 'dashboard' }
  | { kind: 'raster-onboarding' }
  | { kind: 'raster'; projectId: string }
  | { kind: 'vector'; projectId: string }
  | { kind: 'character'; characterId: string }
  | { kind: 'story'; id: string }

export function matchStudioRoute(pathname: string): StudioRoute {
  const path = pathname.split('?')[0].split('#')[0]
  const parts = path.split('/').filter(Boolean)
  if (parts.length === 0 || (parts.length === 1 && parts[0] === 'dashboard')) {
    return { kind: 'dashboard' }
  }
  if (parts[0] === 'raster' && !parts[1]) return { kind: 'raster-onboarding' }
  if (parts[0] === 'raster' && parts[1]) {
    return { kind: 'raster', projectId: decodeURIComponent(parts[1]) }
  }
  if (parts[0] === 'vector' && parts[1]) {
    return { kind: 'vector', projectId: decodeURIComponent(parts[1]) }
  }
  if (parts[0] === 'character' && parts[1]) {
    return { kind: 'character', characterId: decodeURIComponent(parts[1]) }
  }
  if (parts[0] === 'story' && parts[1]) {
    return { kind: 'story', id: decodeURIComponent(parts[1]) }
  }
  return { kind: 'dashboard' }
}
