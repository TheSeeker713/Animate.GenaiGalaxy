import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import '../src/index.css'

export const metadata: Metadata = {
  title: 'GenAI Galaxy Animate',
  description: 'Free browser studio for raster, vector, character, and story work.',
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0b1020',
}

const historyBoot = `
(function () {
  var path = (location.pathname || '/') + location.search + location.hash;
  window.__studioPath = path || '/';
  window.__nativePushState = history.pushState.bind(history);
  window.__nativeReplaceState = history.replaceState.bind(history);
  window.addEventListener('popstate', function (event) {
    window.__studioPath = (location.pathname || '/') + location.search + location.hash;
    window.dispatchEvent(new Event('studio-navigate'));
    event.stopImmediatePropagation();
  }, true);
})();
`

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <script dangerouslySetInnerHTML={{ __html: historyBoot }} />
        {children}
      </body>
    </html>
  )
}
