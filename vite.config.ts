import { mkdir, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig } from 'vite'

const LIMIT = 200_000

/** Rounds played on this computer go to sessions/, one file each. Look at them with npm run sessions. */
const saveRound = async (request: IncomingMessage, response: ServerResponse) => {
  if (request.method !== 'POST') return void response.writeHead(405).end()
  let body = ''
  for await (const chunk of request) if ((body += chunk).length > LIMIT) return void response.writeHead(413).end()
  try { JSON.parse(body) }
  catch { return void response.writeHead(400).end() }
  await mkdir('sessions', { recursive: true })
  await writeFile(`sessions/${new Date().toISOString().replaceAll(':', '-')}.json`, body)
  response.writeHead(204).end()
}

export default defineConfig({
  server: { watch: { ignored: ['**/sessions/**'] } },
  plugins: [{
    name: 'save-rounds',
    configureServer: ({ middlewares }) => void middlewares.use('/api/sessions', (request, response) => void saveRound(request, response)),
    configurePreviewServer: ({ middlewares }) => void middlewares.use('/api/sessions', (request, response) => void saveRound(request, response)),
  }],
})
