import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'out')
const port = Number(process.env.PORT || 4173)
const host = process.env.HOST || '127.0.0.1'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.map': 'application/json',
}

async function existingFile(path) {
  try {
    const info = await stat(path)
    if (info.isFile()) return path
    if (info.isDirectory()) {
      const index = join(path, 'index.html')
      const indexInfo = await stat(index)
      if (indexInfo.isFile()) return index
    }
  } catch {
    return null
  }
  return null
}

createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${host}`)
  const pathname = normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.(\/|\\|$))+/, '')
  if (pathname.includes('..')) {
    res.writeHead(400)
    res.end()
    return
  }
  const candidates = [join(root, pathname), join(root, `${pathname}.html`)]
  let hit = null
  for (const candidate of candidates) {
    hit = await existingFile(candidate)
    if (hit) break
  }
  if (!hit) hit = join(root, 'index.html')
  try {
    const body = await readFile(hit)
    res.writeHead(200, { 'Content-Type': types[extname(hit)] || 'application/octet-stream' })
    res.end(body)
  } catch {
    res.writeHead(404)
    res.end('Build the site with npm run build before preview.')
  }
}).listen(port, host, () => {
  console.log(`preview http://${host}:${port}`)
})
