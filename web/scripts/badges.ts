// Gera selos (SVG) de cobertura e de testes a partir do resultado do Vitest.
// Ficam em public/badges/ e vão para o GitHub Pages junto com o app.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const cov = JSON.parse(readFileSync('coverage/coverage-summary.json', 'utf8')) as { total: { lines: { pct: number } } }
const tests = JSON.parse(readFileSync('coverage/test-results.json', 'utf8')) as { numPassedTests: number; numTotalTests: number }

function badge(label: string, value: string, color: string): string {
  const w = (s: string) => 7 * s.length + 12
  const lw = w(label), vw = w(value)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${lw + vw}" height="20" role="img" aria-label="${label}: ${value}">
<rect width="${lw}" height="20" fill="#555"/><rect x="${lw}" width="${vw}" height="20" fill="${color}"/>
<g fill="#fff" font-family="Verdana,DejaVu Sans,sans-serif" font-size="11" text-anchor="middle">
<text x="${lw / 2}" y="14">${label}</text><text x="${lw + vw / 2}" y="14">${value}</text></g></svg>`
}

const pct = Math.round(cov.total.lines.pct)
mkdirSync('public/badges', { recursive: true })
writeFileSync('public/badges/coverage.svg', badge('cobertura (lógica)', `${pct}%`, pct >= 80 ? '#3f7a5e' : pct >= 60 ? '#c6863f' : '#b4442c'))
writeFileSync(
  'public/badges/tests.svg',
  badge('testes', `${tests.numPassedTests}/${tests.numTotalTests}`, tests.numPassedTests === tests.numTotalTests ? '#3f7a5e' : '#b4442c'),
)
console.log(`cobertura ${pct}% · testes ${tests.numPassedTests}/${tests.numTotalTests}`)
