// Orçamento de tamanho: o CI falha se o código da tela inicial crescer demais.
// O modelo de IA (worker + wasm) fica de fora: só baixa quando a busca semântica é ligada.
import { readdirSync, statSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

const BUDGET_KB = { js: 130, css: 6 } // gzip
const dir = 'dist/assets'
const totals = { js: 0, css: 0 }
for (const f of readdirSync(dir)) {
  if (f.startsWith('embed.worker') || f.endsWith('.wasm')) continue
  const ext = f.endsWith('.js') ? 'js' : f.endsWith('.css') ? 'css' : null
  if (!ext || !statSync(join(dir, f)).isFile()) continue
  totals[ext] += gzipSync(readFileSync(join(dir, f))).length / 1024
}
let ok = true
for (const k of ['js', 'css'] as const) {
  const pass = totals[k] <= BUDGET_KB[k]
  ok &&= pass
  console.log(`${pass ? '✓' : '✗'} ${k.toUpperCase()} inicial: ${totals[k].toFixed(1)} kB gzip (limite ${BUDGET_KB[k]} kB)`)
}
if (!ok) process.exit(1)
