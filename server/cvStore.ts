import fs from 'node:fs/promises'
import path from 'node:path'
import type { Connect, Plugin } from 'vite'

/**
 * Stores every CV as a JSON file in `cvs/` (git-ignored).
 *   GET    /api/cvs        → all documents
 *   PUT    /api/cvs/:id    → create / overwrite one document
 *   DELETE /api/cvs/:id    → delete one document
 * File name: "<name>--<id>.json", so the folder stays readable.
 */
/** Overridable, e.g. CV_DIR=/tmp/demo for screenshots without personal data. */
export const CV_DIR = process.env.CV_DIR || 'cvs'

const ID = /^[a-z0-9]{4,32}$/i

function slug(name: string) {
  const s = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  return s || 'cv'
}

async function filesFor(dir: string, id: string) {
  const all = await fs.readdir(dir).catch(() => [] as string[])
  return all.filter((f) => f.endsWith(`--${id}.json`))
}

function readBody(req: Connect.IncomingMessage, limit = 25 * 1024 * 1024): Promise<string> {
  return new Promise((resolve, reject) => {
    let size = 0
    const chunks: Buffer[] = []
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > limit) {
        reject(new Error('Datei zu groß'))
        req.destroy()
      } else chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

function middleware(dir: string): Connect.NextHandleFunction {
  return async (req, res, next) => {
    const url = new URL(req.url ?? '/', 'http://x')
    if (!url.pathname.startsWith('/api/cvs')) return next()
    const send = (code: number, body: unknown) => {
      res.statusCode = code
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(body))
    }
    try {
      await fs.mkdir(dir, { recursive: true })
      const id = url.pathname.slice('/api/cvs'.length).replace(/^\//, '')

      if (!id && req.method === 'GET') {
        const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.json'))
        const docs = []
        for (const f of files) {
          try {
            docs.push(JSON.parse(await fs.readFile(path.join(dir, f), 'utf8')))
          } catch {
            console.warn(`[cv-store] Überspringe ungültige Datei ${f}`)
          }
        }
        return send(200, docs)
      }

      if (!ID.test(id)) return send(400, { error: 'Ungültige ID' })

      if (req.method === 'PUT') {
        const doc = JSON.parse(await readBody(req))
        if (doc?.id !== id || !Array.isArray(doc.sections)) return send(400, { error: 'Ungültiges Dokument' })
        const name = `${slug(doc.name ?? '')}--${id}.json`
        const tmp = path.join(dir, `.${name}.tmp`)
        await fs.writeFile(tmp, JSON.stringify(doc, null, 2))
        await fs.rename(tmp, path.join(dir, name))
        for (const old of await filesFor(dir, id)) if (old !== name) await fs.rm(path.join(dir, old), { force: true })
        return send(200, { file: `${CV_DIR}/${name}` })
      }

      if (req.method === 'DELETE') {
        for (const f of await filesFor(dir, id)) await fs.rm(path.join(dir, f), { force: true })
        return send(200, { ok: true })
      }

      return send(405, { error: 'Methode nicht erlaubt' })
    } catch (e) {
      console.error('[cv-store]', e)
      return send(500, { error: e instanceof Error ? e.message : String(e) })
    }
  }
}

export function cvStore(): Plugin {
  let dir = path.resolve(CV_DIR)
  return {
    name: 'cv-store',
    configResolved(c) {
      dir = path.resolve(c.root, CV_DIR)
    },
    configureServer(server) {
      server.middlewares.use(middleware(dir))
    },
    configurePreviewServer(server) {
      server.middlewares.use(middleware(dir))
    },
  }
}
