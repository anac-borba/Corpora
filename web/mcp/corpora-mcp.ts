import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { version } from '../package.json'
import { criarServidor, fonte } from './servidor'

const ler = fonte(process.argv[2])
try {
  ler()
} catch (e) {
  console.error(`corpora-mcp: ${e instanceof Error ? e.message : e}`)
  process.exit(1)
}
await criarServidor(ler, version).connect(new StdioServerTransport())
