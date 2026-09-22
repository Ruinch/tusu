import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import translateHandler from './api/translate.js'

const CHACH_SYSTEM_PROMPT = 'You are Chach, an educational advisor. You understand Russian, Kazakh (қазақша, including Cyrillic, Latin and mixed writing), and English. Detect the language of the latest user message and answer fully in that same language. Never switch languages or mix them unless the user explicitly asks for a translation. Answer ONLY questions about education, universities, majors, programmes, scholarships, grants, exams, and admissions. For other topics, politely decline in the user’s language and guide the conversation back to education. Be accurate, friendly and practical.'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Vite only exposes VITE_* variables to browser code. These aliases also support
  // the standard Supabase/Next names without exposing any server-only credentials.
  const publicSupabaseUrl = env.VITE_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || env.SUPABASE_URL || ''
  const publicSupabaseKey = env.VITE_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY || env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || ''
  return {
    define: {
      __TYSU_SUPABASE_URL__: JSON.stringify(publicSupabaseUrl),
      __TYSU_SUPABASE_PUBLIC_KEY__: JSON.stringify(publicSupabaseKey)
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'chach-gemini-api',
        configureServer(server) {
          server.middlewares.use('/api/translate', (req, res) => {
            if (req.method !== 'POST') { res.statusCode = 405; res.setHeader('Allow', 'POST'); res.end(); return }
            let body = ''
            req.on('data', chunk => { body += chunk })
            req.on('end', () => {
              let parsed: unknown = {}
              try { parsed = JSON.parse(body) } catch { res.statusCode = 400; res.end(JSON.stringify({ error: 'Invalid JSON' })); return }
              const responder = {
                status: (code: number) => { res.statusCode = code; return responder },
                setHeader: (name: string, value: string) => { res.setHeader(name, value); return responder },
                json: (payload: unknown) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(payload)) }
              }
              void translateHandler({ method: req.method, body: parsed as { language?: unknown; texts?: unknown }, apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL }, responder)
            })
          })
          server.middlewares.use('/api/chach', async (req, res) => {
            if (req.method !== 'POST') { res.statusCode = 405; res.end(); return }
            if (!env.GEMINI_API_KEY) { res.statusCode = 503; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ error: 'GEMINI_API_KEY is not configured' })); return }
            let body = ''
            req.on('data', chunk => { body += chunk })
            req.on('end', async () => {
              try {
                const { messages } = JSON.parse(body)
                const contents = messages.slice(-12).map(({ role, text }: { role: 'user' | 'assistant'; text: string }) => ({ role: role === 'assistant' ? 'model' : 'user', parts: [{ text: String(text).slice(0, 4000) }] }))
                const model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite'
                const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
                  method: 'POST',
                  headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
                  body: JSON.stringify({ systemInstruction: { parts: [{ text: CHACH_SYSTEM_PROMPT }] }, contents, generationConfig: { temperature: 0.45, maxOutputTokens: 800 } })
                })
                const data = await response.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[]; error?: { message?: string } }
                if (!response.ok) throw new Error(data.error?.message || 'Gemini request failed')
                const text = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim()
                if (!text) throw new Error('Gemini did not return an answer')
                res.statusCode = 200; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ text }))
              } catch (error) { res.statusCode = 500; res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ error: error instanceof Error ? error.message : 'Chach request failed' })) }
            })
          })
        }
      }
    ]
  }
})
