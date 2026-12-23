// Avaliação automática da busca: para cada pergunta real (reescrita e anonimizada),
// verifica se o guia certo aparece em 1º lugar e entre os 3 primeiros.
// Compara a busca por palavras (BM25) com a híbrida (BM25 + embeddings) quando o
// modelo está disponível, e publica o resultado em public/eval.json para o app mostrar.
//
// Uso: npm run eval            (só BM25, rápido)
//      EMBED=1 npm run eval    (gera também os embeddings e avalia a híbrida)

import { readFileSync, writeFileSync } from 'node:fs'
import { guides } from '../src/data/guides'
import { SearchIndex } from '../src/lib/search'
import { hybridSearch, MODEL, passageText, queryText, semanticRanking, type GuideEmbeddings } from '../src/lib/semantic'

interface Case { q: string; expected: string; split: 'tune' | 'test' }
interface Result { name: string; split: 'tune' | 'test'; n: number; top1: number; top3: number; mrr: number; misses: { q: string; expected: string; got: string; pos: number }[] }

const MIN_TOP3 = 0.9
const cases = JSON.parse(readFileSync(new URL('./cases.json', import.meta.url), 'utf8')) as Case[]
const index = new SearchIndex(guides)

function evaluate(name: string, split: Case['split'], rank: (q: string) => string[]): Result {
  let top1 = 0, top3 = 0, rr = 0
  const misses: Result['misses'] = []
  const subset = cases.filter((c) => c.split === split)
  for (const c of subset) {
    const ids = rank(c.q)
    const pos = ids.indexOf(c.expected)
    if (pos === 0) top1++
    if (pos >= 0 && pos < 3) top3++
    if (pos >= 0) rr += 1 / (pos + 1)
    if (pos !== 0) misses.push({ q: c.q, expected: c.expected, got: ids[0] ?? '—', pos: pos < 0 ? -1 : pos + 1 })
  }
  const n = subset.length
  return { name, split, n, top1: top1 / n, top3: top3 / n, mrr: rr / n, misses }
}

const bm25 = (q: string) => index.search(q, 10).map((h) => h.guide.id)
const results: Result[] = [evaluate('BM25 + sinônimos', 'test', bm25), evaluate('BM25 + sinônimos', 'tune', bm25)]

if (process.env.EMBED) {
  try {
    const { pipeline } = await import('@huggingface/transformers')
    const extractor = await pipeline('feature-extraction', MODEL, { dtype: 'q8' })
    const embed = async (texts: string[]) =>
      ((await extractor(texts, { pooling: 'mean', normalize: true })).tolist() as number[][]).map((v) =>
        v.map((x) => Math.round(x * 1e5) / 1e5),
      )
    const vecs = await embed(guides.map(passageText))
    const embeddings: GuideEmbeddings = { model: MODEL, vectors: Object.fromEntries(guides.map((g, i) => [g.id, vecs[i]])) }
    writeFileSync(new URL('../public/embeddings.json', import.meta.url), JSON.stringify(embeddings))
    const qvecs = await embed(cases.map((c) => queryText(c.q)))
    const byQ = new Map(cases.map((c, i) => [c.q, qvecs[i]]))
    const hyb = (q: string) => hybridSearch(q, byQ.get(q)!, index, guides, embeddings, 10).map((h) => h.guide.id)
    // Só embeddings, sem BM25: mostra quanto cada metade contribui para a híbrida.
    const sem = (q: string) => semanticRanking(byQ.get(q)!, embeddings).slice(0, 10).map((x) => x.id)
    results.splice(1, 0, evaluate('Híbrida (BM25 + embeddings)', 'test', hyb), evaluate('Só embeddings', 'test', sem))
    results.push(evaluate('Híbrida (BM25 + embeddings)', 'tune', hyb), evaluate('Só embeddings', 'tune', sem))
  } catch (e) {
    console.warn('Modelo de embeddings indisponível; avaliando só o BM25.', e instanceof Error ? e.message : e)
  }
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`
const report = [
  '# Avaliação da busca',
  '',
  `Casos: **${cases.length}** · gerado em ${new Date().toISOString().slice(0, 10)}`,
  '',
  '**Teste** = perguntas nunca usadas para ajustar a busca (medem generalização). **Ajuste** = perguntas usadas para escolher sinônimos e palavras vazias.',
  '',
  '| Versão | Conjunto | Top-1 | Top-3 | MRR |',
  '|---|---|---|---|---|',
  ...results.map((r) => `| ${r.name} | ${r.split === 'test' ? 'Teste' : 'Ajuste'} (${r.n}) | ${pct(r.top1)} | ${pct(r.top3)} | ${r.mrr.toFixed(3)} |`),
  '',
  ...results.flatMap((r) => [
    `## Onde errou: ${r.name} · ${r.split === 'test' ? 'teste' : 'ajuste'}`,
    '',
    r.misses.length
      ? '| Pergunta | Esperado | Veio primeiro | Posição |\n|---|---|---|---|\n' +
        r.misses.map((m) => `| ${m.q} | ${m.expected} | ${m.got} | ${m.pos < 0 ? 'não achou' : m.pos} |`).join('\n')
      : 'Acertou todos em 1º lugar.',
    '',
  ]),
].join('\n')

writeFileSync(new URL('./report.md', import.meta.url), report)
writeFileSync(
  new URL('../public/eval.json', import.meta.url),
  JSON.stringify({ cases: cases.length, generatedAt: new Date().toISOString(), results }, null, 1),
)
console.log(report)

if (results[0].top3 < MIN_TOP3) {
  // O mínimo vale para o conjunto de teste da busca padrão.
  console.error(`Top-3 abaixo do mínimo de ${MIN_TOP3 * 100}%`)
  process.exit(1)
}
