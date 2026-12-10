'use client'

import { useEffect, useState } from 'react'
import { BookOpen, CircleHelp, Clapperboard, Paintbrush, PenTool, Settings, UserRound } from 'lucide-react'
import { useNavigate } from '../lib/studioNav'
import { useProjectStore } from '../store/projectStore'
import { showToast } from '../store/toastStore'
import { getAllStories } from '../utils/storyDb'
import { Dialog } from '../components/ui/Dialog'
import { EmptyState } from '../components/ui/EmptyState'
import { IconButton } from '../components/ui/IconButton'
import { Sheet } from '../components/ui/Sheet'

const studios = [
  {
    type: 'raster' as const,
    title: 'Raster',
    body: 'Frame-by-frame drawing with pressure, layers, and a timeline.',
    icon: Paintbrush,
    status: 'Open',
  },
  {
    type: 'vector' as const,
    title: 'Vector',
    body: 'Paths and shapes that stay sharp when you scale the frame.',
    icon: PenTool,
    status: 'Open',
  },
  {
    type: 'character' as const,
    title: 'Character',
    body: 'Bones, morphs, and a webcam puppet for performance tests.',
    icon: UserRound,
    status: 'In progress',
  },
  {
    type: 'story' as const,
    title: 'Story',
    body: 'A branching graph for dialogue, choices, and scene notes.',
    icon: BookOpen,
    status: 'Open',
  },
]

export default function Dashboard() {
  const navigate = useNavigate()
  const { projects, createProject, deleteProject } = useProjectStore()
  const [showAllProjects, setShowAllProjects] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [pendingDelete, setPendingDelete] = useState<{ id: string; name: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const stories = await getAllStories()
        if (cancelled) return
        for (const story of stories) {
          useProjectStore.getState().upsertProjectIndex({
            id: story.id,
            name: story.name,
            type: 'story',
            thumbnail: '',
            width: 1920,
            height: 1080,
            fps: 24,
          })
        }
      } catch {
        /* IndexedDB may be unavailable in private mode */
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const displayedProjects = showAllProjects ? projects : projects.slice(0, 8)

  const handleCreateProject = (type: 'raster' | 'vector' | 'character' | 'story') => {
    if (type === 'raster') {
      navigate('/raster')
      return
    }
    if (type === 'character') {
      navigate('/character/new')
      return
    }
    if (type === 'story') {
      navigate('/story/new')
      return
    }
    const result = createProject({
      name: 'New vector project',
      type,
      thumbnail: '',
      width: 1920,
      height: 1080,
      fps: 24,
    })
    if (result.success && result.data) navigate(`/vector/${result.data.id}`)
  }

  const handleOpenProject = (projectId: string, type: string) => {
    if (type === 'raster') navigate(`/raster/${projectId}`)
    else if (type === 'vector') navigate(`/vector/${projectId}`)
    else if (type === 'character') navigate(`/character/${projectId}`)
    else if (type === 'story') navigate(`/story/${projectId}`)
    else showToast(`${type} Studio is not available.`, 'warning')
  }

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

  return (
    <div className="min-h-dvh overflow-auto bg-[var(--studio-bg)] text-[var(--studio-text)]">
      <header className="border-b border-[var(--studio-border)] bg-[var(--studio-panel)]/80">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-[var(--studio-text-dim)]">Studio</p>
            <h1 className="text-3xl font-semibold">GenAI Galaxy Animate</h1>
          </div>
          <div className="flex items-center gap-2">
            <IconButton icon={Settings} label="Settings" onClick={() => setSettingsOpen(true)} />
            <IconButton icon={CircleHelp} label="Help" onClick={() => setHelpOpen(true)} />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <section className="mb-12">
          <h2 className="mb-5 text-xl font-semibold">New project</h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {studios.map((studio) => {
              const Icon = studio.icon
              return (
                <button
                  key={studio.type}
                  type="button"
                  onClick={() => handleCreateProject(studio.type)}
                  className="hit-target rounded-xl border border-[var(--studio-border)] bg-[var(--studio-panel)] p-5 text-left hover:border-[var(--studio-accent)]"
                >
                  <Icon className="mb-4 text-[var(--studio-accent)]" size={28} aria-hidden />
                  <h3 className="text-lg font-semibold">{studio.title}</h3>
                  <p className="mt-2 text-sm text-[var(--studio-muted)]">{studio.body}</p>
                  <p className="mt-4 text-xs uppercase tracking-wide text-[var(--studio-text-dim)]">{studio.status}</p>
                </button>
              )
            })}
          </div>
        </section>

        <section>
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recent projects</h2>
            {projects.length > 8 && (
              <button
                type="button"
                className="hit-target text-sm text-[var(--studio-accent)]"
                onClick={() => setShowAllProjects((value) => !value)}
              >
                {showAllProjects ? 'Show less' : 'View all'}
              </button>
            )}
          </div>
          {displayedProjects.length === 0 ? (
            <EmptyState
              icon={Clapperboard}
              title="No projects yet"
              body="Start a raster, vector, character, or story project. Everything stays in this browser."
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {displayedProjects.map((project) => (
                <article
                  key={project.id}
                  className="overflow-hidden rounded-xl border border-[var(--studio-border)] bg-[var(--studio-panel)]"
                >
                  <button type="button" className="w-full text-left" onClick={() => handleOpenProject(project.id, project.type)}>
                    <div className="flex aspect-video items-center justify-center bg-[var(--studio-panel-3)] text-xs uppercase tracking-wide text-[var(--studio-text-dim)]">
                      {project.thumbnail ? (
                        <img src={project.thumbnail} alt="" className="h-full w-full object-cover" />
                      ) : (
                        project.type
                      )}
                    </div>
                    <div className="px-4 py-3">
                      <h3 className="truncate text-sm font-semibold">{project.name}</h3>
                      <p className="mt-1 flex justify-between text-xs text-[var(--studio-muted)]">
                        <span className="capitalize">{project.type}</span>
                        <span>{formatDate(project.modifiedAt)}</span>
                      </p>
                    </div>
                  </button>
                  <div className="px-4 pb-4">
                    <button
                      type="button"
                      className="hit-target text-xs text-red-300"
                      onClick={() => setPendingDelete({ id: project.id, name: project.name })}
                    >
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <Dialog open={settingsOpen} title="Settings" onClose={() => setSettingsOpen(false)}>
        Project data is stored in this browser (local storage and IndexedDB). Clear site data only if you intend to
        remove local projects. Keyboard shortcuts vary by studio.
      </Dialog>
      <Sheet open={helpOpen} title="Help" onClose={() => setHelpOpen(false)}>
        Create a project from the cards, or open a recent one from the grid. Each studio has a control that returns
        here. Raster drawing uses the pointer, including pen pressure and tilt when the browser provides them. Two
        fingers pan and pinch on the raster canvas.
      </Sheet>
      <Dialog
        open={pendingDelete !== null}
        title="Delete project"
        tone="danger"
        confirmLabel="Delete"
        onClose={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) void deleteProject(pendingDelete.id)
          setPendingDelete(null)
        }}
      >
        Delete {pendingDelete?.name}? This removes it from this browser.
      </Dialog>
    </div>
  )
}
