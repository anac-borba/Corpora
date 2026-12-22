// Avaliação automática da busca: para cada pergunta real (anonimizada),
// verifica se o guia certo aparece em 1º lugar e entre os 3 primeiros.
// Uso: npm run eval        (falha se a precisão cair abaixo do mínimo)

import { readFileSync, writeFileSync } from 'node:fs'
import { guides } from '../src/data/guides'
import { SearchIndex } from '../src/lib/search'

interface Case { q: string; expected: string }

const MIN_TOP3 = 0.9
const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8')) as Case[]
const index = new SearchIndex(guides)

let top1 = 0
let top3 = 0
let rr = 0
const misses: string[] = []

for (const c of cases) {
  const ids = index.search(c.q, 10).map((h) => h.guide.id)
  const pos = ids.indexOf(c.expected)
  if (pos === 0) top1++
  if (pos >= 0 && pos < 3) top3++
  if (pos >= 0) rr += 1 / (pos + 1)
  if (pos !== 0) misses.push(`| ${c.q} | ${c.expected} | ${ids[0] ?? '—'} | ${pos < 0 ? 'não achou' : pos + 1} |`)
}

const n = cases.length
const pct = (x: number) => `${((x / n) * 100).toFixed(1)}%`
const report = [
  '# Avaliação da busca',
  '',
  `Casos: **${n}** · Top-1: **${pct(top1)}** · Top-3: **${pct(top3)}** · MRR: **${(rr / n).toFixed(3)}**`,
  '',
  misses.length ? '## Onde errou\n\n| Pergunta | Esperado | Veio primeiro | Posição |\n|---|---|---|---|\n' + misses.join('\n') : 'Acertou todos em 1º lugar.',
  '',
].join('\n')

writeFileSync(new URL('./report.md', import.meta.url), report)
console.log(report)

if (top3 / n < MIN_TOP3) {
  console.error(`Top-3 abaixo do mínimo de ${MIN_TOP3 * 100}%`)
  process.exit(1)
}
