import type { ServerResponse } from 'node:http'
import type { Connect, Plugin } from 'vite'
import { SYNC_PATH, type SyncRole } from '../src/sync/endpoint.ts'

const MAX_MESSAGE_BYTES = 1024 * 1024

/** Forward messages between the host and displays without keeping any game state. */
export function lanSync(): Plugin {
  function install(server: { middlewares: Connect.Server }) {
    const listeners = { host: new Set<ServerResponse>(), tv: new Set<ServerResponse>() }

    server.middlewares.use(SYNC_PATH, async (req, res) => {
      const role = new URLSearchParams(req.url?.split('?')[1]).get('role')
      if (role !== 'host' && role !== 'tv') return res.writeHead(400).end()

      const fetchSite = req.headers['sec-fetch-site']
      const { host, origin } = req.headers
      const foreignOrigin = origin && origin !== `http://${host}` && origin !== `https://${host}`
      if (foreignOrigin || fetchSite === 'cross-site' || fetchSite === 'same-site') return res.writeHead(403).end()

      if (req.method === 'GET') return subscribe(listeners[role], res)
      if (req.method !== 'POST') return res.writeHead(405, { Allow: 'GET, POST' }).end()
      if (req.headers['content-type'] !== 'application/json') return res.writeHead(415).end()

      let payload: unknown
      try {
        const chunks: Buffer[] = []
        let length = 0
        for await (const chunk of req.iterator({ destroyOnReturn: false })) {
          length += chunk.length
          if (length > MAX_MESSAGE_BYTES) {
            req.resume()
            return res.writeHead(413).end()
          }
          chunks.push(chunk)
        }
        payload = JSON.parse(Buffer.concat(chunks).toString('utf8'))
      } catch {
        if (!res.destroyed) res.writeHead(400).end()
        return
      }

      const recipient: SyncRole = role === 'host' ? 'tv' : 'host'
      const frame = `data: ${JSON.stringify(payload)}\n\n`
      for (const listener of listeners[recipient]) listener.write(frame)
      res.writeHead(204).end()
    })
  }

  return { name: 'kuldvillak-lan-sync', configureServer: install, configurePreviewServer: install }
}

function subscribe(listeners: Set<ServerResponse>, res: ServerResponse) {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream; charset=utf-8',
    'Cache-Control': 'no-cache, no-transform',
  })
  res.write('retry: 1000\n\n')
  listeners.add(res)
  const heartbeat = setInterval(() => res.write(': keep-alive\n\n'), 15_000)
  res.once('close', () => {
    clearInterval(heartbeat)
    listeners.delete(res)
  })
}
