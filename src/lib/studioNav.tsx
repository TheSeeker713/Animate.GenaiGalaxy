'use client'

import { useEffect, useState } from 'react'
import { matchStudioRoute } from './studioRoute'

declare global {
  interface Window {
    __studioPath?: string
    __nativePushState?: History['pushState']
    __nativeReplaceState?: History['replaceState']
  }
}

function readPath(): string {
  if (typeof window === 'undefined') return '/'
  return window.__studioPath || window.location.pathname || '/'
}

export function navigateStudio(to: string, options?: { replace?: boolean }) {
  const url = to.startsWith('/') ? to : `/${to}`
  if (typeof window === 'undefined') return
  window.__studioPath = url
  const fn = options?.replace ? window.__nativeReplaceState : window.__nativePushState
  if (fn) fn({ studio: true }, '', url)
  else if (options?.replace) window.history.replaceState({ studio: true }, '', url)
  else window.history.pushState({ studio: true }, '', url)
  window.dispatchEvent(new Event('studio-navigate'))
}

export function useStudioPath(): string | null {
  const [path, setPath] = useState<string | null>(null)

  useEffect(() => {
    const apply = () => {
      const next = readPath()
      if (window.location.pathname === '/' && next !== '/') {
        window.__nativeReplaceState?.({ studio: true }, '', next)
      }
      setPath(next)
    }
    apply()
    window.addEventListener('studio-navigate', apply)
    return () => window.removeEventListener('studio-navigate', apply)
  }, [])

  return path
}

export function useNavigate() {
  return navigateStudio
}

export function useParams<T extends Record<string, string | undefined>>(): T {
  const path = useStudioPath()
  const route = matchStudioRoute(path ?? '/')
  const params = {
    projectId: 'projectId' in route ? route.projectId : undefined,
    characterId: 'characterId' in route ? route.characterId : undefined,
    id: 'id' in route ? route.id : undefined,
  }
  return params as unknown as T
}
