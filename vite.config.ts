import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { handleAdmissionRegistryRequest } from './server/admissionRegistryWorkflow.ts'
import { handleChachRequest } from './server/chach.ts'
import { handlePrivacyConsentRequest } from './server/privacyConsent.ts'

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
        name: 'chach-vercel-api-local',
        configureServer(server) {
          server.middlewares.use('/api/chach', async (req, res) => {
            try {
              const rawBody = await new Promise<string>((resolve, reject) => {
                const chunks: Buffer[] = []
                req.on('data', chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
                req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
                req.on('error', reject)
              })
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
            } catch {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ code: 'server_error' }))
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
        name: 'admission-registry-vercel-api-local',
        configureServer(server) {
          server.middlewares.use('/api/admission-data', async (req, res) => {
            try {
              const rawBody = await new Promise<string>((resolve, reject) => {
                const chunks: Buffer[] = []
                req.on('data', chunk => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)))
                req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
                req.on('error', reject)
              })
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
            } catch {
              res.statusCode = 500
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ code: 'server_error' }))
            }
          })
        },
      },
    ]
  }
})
