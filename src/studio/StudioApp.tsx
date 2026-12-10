'use client'

import { lazy, Suspense, useEffect } from 'react'
import { reportError } from '../utils/reportError'
import { ErrorBoundary } from '../components/ErrorBoundary'
import { StudioErrorBoundary } from '../components/StudioErrorBoundary'
import ToastContainer from '../components/common/ToastContainer'
import { useStudioPath } from '../lib/studioNav'
import { matchStudioRoute } from '../lib/studioRoute'

const Dashboard = lazy(() => import('../screens/Dashboard'))
const RasterStudio = lazy(() => import('../screens/RasterStudio'))
const RasterOnboarding = lazy(() => import('../screens/RasterOnboarding'))
const VectorStudio = lazy(() => import('../screens/VectorStudio'))
const CharacterStudio = lazy(() => import('../screens/CharacterStudio'))
const StoryBuilder = lazy(() => import('../screens/StoryBuilder'))

function RouteFallback() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-[var(--studio-bg)] text-sm text-[var(--studio-muted)]">
      Loading…
    </div>
  )
}

export default function StudioApp() {
  const path = useStudioPath()

  useEffect(() => {
    let lastToastAt = 0
    const notify = (reason: unknown, context: string) => {
      const err = reason instanceof Error ? reason : new Error(String(reason))
      const now = Date.now()
      if (now - lastToastAt < 10_000) return
      lastToastAt = now
      reportError(err, { context, silent: process.env.NODE_ENV !== 'production' })
    }
    const onWindowError: OnErrorEventHandler = (message, _source, _lineno, _colno, error) => {
      notify(error ?? new Error(typeof message === 'string' ? message : 'Unknown error'), 'global:onerror')
      return false
    }
    const onRejection = (event: PromiseRejectionEvent) => {
      notify(event.reason, 'global:unhandledrejection')
    }
    window.onerror = onWindowError
    window.addEventListener('unhandledrejection', onRejection)
    return () => {
      window.onerror = null
      window.removeEventListener('unhandledrejection', onRejection)
    }
  }, [])

  if (!path) return <RouteFallback />
  const route = matchStudioRoute(path)

  let page = <Dashboard />
  if (route.kind === 'raster-onboarding') {
    page = (
      <StudioErrorBoundary studioName="Raster onboarding">
        <RasterOnboarding />
      </StudioErrorBoundary>
    )
  } else if (route.kind === 'raster') {
    page = (
      <StudioErrorBoundary studioName="Raster Studio">
        <RasterStudio />
      </StudioErrorBoundary>
    )
  } else if (route.kind === 'vector') {
    page = (
      <StudioErrorBoundary studioName="Vector Studio">
        <VectorStudio />
      </StudioErrorBoundary>
    )
  } else if (route.kind === 'character') {
    page = (
      <StudioErrorBoundary studioName="Character Studio">
        <CharacterStudio />
      </StudioErrorBoundary>
    )
  } else if (route.kind === 'story') {
    page = (
      <StudioErrorBoundary studioName="Story Builder">
        <StoryBuilder />
      </StudioErrorBoundary>
    )
  }

  return (
    <ErrorBoundary>
      <ToastContainer />
      <Suspense fallback={<RouteFallback />}>{page}</Suspense>
    </ErrorBoundary>
  )
}
