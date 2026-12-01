import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const SKIN_ID = 'crimson-classroom'
const PREFIX = `/skin-assets/${SKIN_ID}`
const DIRECTORY = new URL('../assets/runtime/', import.meta.url)
// Every file scripts/build_assets.py emits is servable, so adding a backdrop
// set never needs a code edit or a restart. The pattern is also the security
// boundary: a flat lowercase name with no path separator can only resolve
// directly inside assets/runtime/.
const SERVABLE = /^[a-z0-9-]+\.(?:webp|png|json)$/
const CONTENT_TYPES = {
  webp: 'image/webp',
  png: 'image/png',
  json: 'application/json; charset=utf-8',
}

/** Serve only this package's immutable artwork while the skin is enabled. */
function installSkinAssets(ctx) {
  ctx.inject(['webServer'], (webCtx) => {
    const server = webCtx.get('webServer')
    webCtx.effect(() => server.register({
      kind: 'prefix',
      path: PREFIX,
      handler: async (req, res) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
          res.writeHead(405, { Allow: 'GET, HEAD' }).end()
          return
        }
        const pathname = new URL(req.url ?? '/', 'http://localhost').pathname
        const file = pathname.slice(PREFIX.length + 1)
        if (!pathname.startsWith(`${PREFIX}/`) || !SERVABLE.test(file)) {
          res.writeHead(404).end()
          return
        }
        let bytes
        try {
          bytes = await readFile(new URL(file, DIRECTORY))
        } catch (error) {
          if (error.code !== 'ENOENT') throw error
          res.writeHead(404).end()
          return
        }
        // Content-derived ETag: replacing an image invalidates the browser
        // cache even though the filename stays the same.
        const etag = `"${createHash('sha256').update(bytes).digest('hex').slice(0, 32)}"`
        const extension = file.slice(file.lastIndexOf('.') + 1)
        const isManifest = extension === 'json'
        const headers = {
          'Content-Type': CONTENT_TYPES[extension] ?? 'application/octet-stream',
          // Artwork is immutable per hash; the backdrop manifest must be
          // revalidated on every load so a rebuild shows up on refresh.
          'Cache-Control': isManifest ? 'no-cache' : 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff',
          ETag: etag,
        }
        const matched = req.headers['if-none-match']?.split(',').some((value) => {
          const tag = value.trim().replace(/^W\//, '')
          return tag === etag || tag === '*'
        })
        if (matched) {
          res.writeHead(304, headers).end()
          return
        }
        res.writeHead(200, { ...headers, 'Content-Length': bytes.length })
        res.end(req.method === 'HEAD' ? void 0 : bytes)
      },
    }), `${SKIN_ID}: packaged artwork`)
  })
}

function apply(ctx) {
  installSkinAssets(ctx)
}

export { apply }
