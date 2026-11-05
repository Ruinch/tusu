import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync } from 'node:fs'
import type { IncomingMessage } from 'node:http'
import { handleAdmissionRegistryRequest } from './server/admissionRegistryWorkflow.ts'
import { handleChachRequest } from './server/chach.ts'
import { handlePrivacyConsentRequest } from './server/privacyConsent.ts'
import { handleDataRightsRequest } from './server/dataRights.ts'

// Bound requests before buffering them in the local development adapter too.
async function readLocalBody(req: IncomingMessage, limit: number) {
  const declared = Number(req.headers['content-length'] || 0)
  if (declared > limit) { req.resume(); throw new RangeError('request_too_large') }
  const chunks: Buffer[] = []
  let size = 0
  await new Promise<void>((resolve, reject) => {
    req.on('data', chunk => {
      if (size > limit) return
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      size += buffer.byteLength
      if (size > limit) { chunks.length = 0; reject(new RangeError('request_too_large')); return }
      chunks.push(buffer)
    })
    req.on('end', resolve)
    req.on('error', reject)
    req.on('aborted', () => reject(new Error('request_aborted')))
  })
  return Buffer.concat(chunks).toString('utf8')
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Vite only exposes VITE_* variables to browser code. These aliases also support
  // the standard Supabase/Next names without exposing any server-only credentials.
  const publicSupabaseUrl = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL || ''
  const publicSupabaseKey = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ''
  const serverEnv = { ...process.env, ...env }
  const atlasLocalUrl = env.TYSU_ATLAS_LOCAL_URL || 'http://127.0.0.1:8765'
  const atlasProxy = { target: atlasLocalUrl, changeOrigin: true }
  return {
    define: {
      __TYSU_SUPABASE_URL__: JSON.stringify(publicSupabaseUrl),
      __TYSU_SUPABASE_PUBLIC_KEY__: JSON.stringify(publicSupabaseKey)
    },
    build: { manifest: true },
    server: {
      // Production is same-origin automatically. During `npm run dev`, these
      // paths reach the locally running Python module without exposing a
      // browser-side Atlas URL.
      proxy: {
        '/api/health': atlasProxy,
        '/api/integrations': atlasProxy,
        '/api/institutions': atlasProxy,
        '/api/search': atlasProxy,
        '/api/atlas': atlasProxy,
        '/api/profiles': atlasProxy,
        '/api/assets': atlasProxy,
        '/api/compare': atlasProxy,
      },
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'third-party-license-notices',
        generateBundle() {
          this.emitFile({ type: 'asset', fileName: 'THIRD_PARTY_NOTICES.md', source: readFileSync('THIRD_PARTY_NOTICES.md', 'utf8') })
        },
      },
      {
        name: 'chach-vercel-api-local',
        configureServer(server) {
          server.middlewares.use('/api/chach', async (req, res) => {
            try {
              const rawBody = await readLocalBody(req, 72 * 1024)
              const headers = new Headers()
              for (const [name, value] of Object.entries(req.headers)) {
                if (Array.isArray(value)) value.forEach(item => headers.append(name, item))
                else if (value !== undefined) headers.set(name, value)
              }
              const method = req.method || 'GET'
              const request = new Request(`http://${req.headers.host || 'localhost:5173'}/api/chach`, {
                method,
                headers,
                body: method === 'GET' || method === 'HEAD' ? undefined : rawBody,
              })
              const response = await handleChachRequest(request, serverEnv)
              res.statusCode = response.status
              response.headers.forEach((value, name) => res.setHeader(name, value))
              res.end(await response.text())
            } catch (error) {
              res.statusCode = error instanceof RangeError ? 413 : 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ code: error instanceof RangeError ? 'request_too_large' : 'server_error' }))
            }
          })
        },
      },
      {
        name: 'privacy-consent-vercel-api-local',
        configureServer(server) {
          server.middlewares.use('/api/privacy-consent', async (req, res) => {
            const headers = new Headers()
            for (const [name, value] of Object.entries(req.headers)) {
              if (Array.isArray(value)) value.forEach(item => headers.append(name, item))
              else if (value !== undefined) headers.set(name, value)
            }
            const request = new Request(`http://${req.headers.host || 'localhost:5173'}/api/privacy-consent`, {
              method: req.method || 'GET',
              headers,
            })
            const response = handlePrivacyConsentRequest(request, serverEnv)
            res.statusCode = response.status
            response.headers.forEach((value, name) => res.setHeader(name, value))
            res.end(await response.text())
          })
        },
      },
      {
        name: 'data-rights-vercel-api-local',
        configureServer(server) {
          server.middlewares.use('/api/data-rights', async (req, res) => {
            try {
              const rawBody = await readLocalBody(req, 4 * 1024)
              const headers = new Headers()
              for (const [name, value] of Object.entries(req.headers)) {
                if (Array.isArray(value)) value.forEach(item => headers.append(name, item))
                else if (value !== undefined) headers.set(name, value)
              }
              const method = req.method || 'GET'
              const request = new Request(`http://${req.headers.host || 'localhost:5173'}/api/data-rights`, {
                method, headers, body: method === 'GET' || method === 'HEAD' ? undefined : rawBody,
              })
              const response = await handleDataRightsRequest(request, serverEnv)
              res.statusCode = response.status
              response.headers.forEach((value, name) => res.setHeader(name, value))
              res.end(await response.text())
            } catch (error) {
              res.statusCode = error instanceof RangeError ? 413 : 500
              res.setHeader('Content-Type', 'application/json')
              res.setHeader('Cache-Control', 'no-store')
              res.end(JSON.stringify({ code: error instanceof RangeError ? 'request_too_large' : 'server_error' }))
            }
          })
        },
      },
      {
        name: 'admission-registry-vercel-api-local',
        configureServer(server) {
          server.middlewares.use('/api/admission-data', async (req, res) => {
            try {
              const rawBody = await readLocalBody(req, 64 * 1024)
              const headers = new Headers()
              for (const [name, value] of Object.entries(req.headers)) {
                if (Array.isArray(value)) value.forEach(item => headers.append(name, item))
                else if (value !== undefined) headers.set(name, value)
              }
              const method = req.method || 'GET'
              const suffix = req.url && req.url !== '/' ? req.url : ''
              const path = suffix.startsWith('/api/admission-data')
                ? suffix
                : `/api/admission-data${suffix}`
              const request = new Request(`http://${req.headers.host || 'localhost:5173'}${path}`, {
                method,
                headers,
                body: method === 'GET' || method === 'HEAD' ? undefined : rawBody,
              })
              const response = await handleAdmissionRegistryRequest(request, serverEnv)
              res.statusCode = response.status
              response.headers.forEach((value, name) => res.setHeader(name, value))
              res.end(await response.text())
            } catch (error) {
              res.statusCode = error instanceof RangeError ? 413 : 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ code: error instanceof RangeError ? 'request_too_large' : 'server_error' }))
            }
          })
        },
      },
    ]
  }
})
