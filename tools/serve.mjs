// Dependency-free development server. Only serve the public game files.
import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { networkInterfaces } from 'node:os'
import { spawn } from 'node:child_process'
import { extname } from 'node:path'

const lan = process.argv.includes('--lan')
const host = lan ? '0.0.0.0' : '127.0.0.1'
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.mp3': 'audio/mpeg',
  '.ttf': 'font/ttf',
  '.webp': 'image/webp',
}
const server = createServer(async (req, res) => {
  const stop = (status) => {
    res.writeHead(status)
    res.end()
  }
  if (!['GET', 'HEAD'].includes(req.method)) return stop(405)
  const path = req.url.split('?')[0]
  const file = path === '/' ? 'index.html' : path.slice(1)
  const type = types[extname(file)]
  if (
    !type ||
    !(
      /^(index\.html|style\.css|tools\/cat-studio\.html)$/.test(file) ||
      /^(assets|audio|maps|src|vendor)\/(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file)
    )
  )
    return stop(404)
  const url = new URL('../' + file, import.meta.url)
  const info = await stat(url).catch(() => null)
  if (!info?.isFile()) return stop(404)
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || '')
  const start = range ? Number(range[1]) : 0
  const end = range?.[2] ? Math.min(Number(range[2]), info.size - 1) : info.size - 1
  if (start > end) return stop(416)
  if (range) res.setHeader('Content-Range', `bytes ${start}-${end}/${info.size}`)
  res.writeHead(range ? 206 : 200, {
    'Content-Type': type,
    'Cache-Control': 'no-store',
    'Content-Length': end - start + 1,
    'Accept-Ranges': 'bytes',
  })
  if (req.method === 'HEAD') return res.end()
  createReadStream(url, { start, end })
    .on('error', () => res.destroy())
    .pipe(res)
})
server.listen(3714, host, () => {
  let address = '127.0.0.1'
  if (lan) {
    const addresses = Object.values(networkInterfaces())
      .flat()
      .filter((n) => n.family === 'IPv4' && !n.internal)
    for (const n of addresses) console.log('LAN: http://' + n.address + ':3714/')
    address = addresses[0]?.address || address
  }
  const url = 'http://' + address + ':3714/'
  console.log('Midnight Museum at ' + url + '   Press Ctrl+C to stop.')
  if (process.platform === 'win32' && process.argv.includes('--open'))
    spawn('cmd.exe', ['/c', 'start', '', url], { stdio: 'ignore' })
})
