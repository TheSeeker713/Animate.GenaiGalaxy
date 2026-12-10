import StudioApp from '@/studio/StudioApp'

export function generateStaticParams() {
  return [
    { slug: [] as string[] },
    { slug: ['dashboard'] },
    { slug: ['raster'] },
    { slug: ['story', 'new'] },
    { slug: ['character', 'new'] },
  ]
}

export default async function CatchAllPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>
}) {
  const { slug } = await params
  const isRoot = !slug || slug.length === 0
  return (
    <>
      {isRoot ? (
        <script
          dangerouslySetInnerHTML={{
            __html: "if(location.pathname!=='/'){history.replaceState({studio:true},'','/')}",
          }}
        />
      ) : null}
      <StudioApp />
    </>
  )
}
