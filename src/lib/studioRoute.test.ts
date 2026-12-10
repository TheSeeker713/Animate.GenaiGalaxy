import { describe, expect, it } from 'vitest'
import { matchStudioRoute } from './studioRoute'

describe('matchStudioRoute', () => {
  it('maps the dashboard and studio urls', () => {
    expect(matchStudioRoute('/')).toEqual({ kind: 'dashboard' })
    expect(matchStudioRoute('/dashboard')).toEqual({ kind: 'dashboard' })
    expect(matchStudioRoute('/raster')).toEqual({ kind: 'raster-onboarding' })
    expect(matchStudioRoute('/raster/abc')).toEqual({ kind: 'raster', projectId: 'abc' })
    expect(matchStudioRoute('/vector/v1')).toEqual({ kind: 'vector', projectId: 'v1' })
    expect(matchStudioRoute('/character/new')).toEqual({ kind: 'character', characterId: 'new' })
    expect(matchStudioRoute('/story/new')).toEqual({ kind: 'story', id: 'new' })
    expect(matchStudioRoute('/missing')).toEqual({ kind: 'dashboard' })
  })
})
