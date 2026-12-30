import { readFileSync, writeFileSync } from 'node:fs'
import { guides } from '../src/data/guides'
import { SearchIndex } from '../src/lib/search'
import { buscaEmDuasEtapas, hybridSearch, MODEL, passageText, PESOS, queryText, reordenar, semanticRanking, trechosDe, type GuideEmbeddings } from '../src/lib/semantic'

interface Case { q: string; expected: string; split: 'tune' | 'test' | 'pesos' }
interface Result { name: string; split: Case['split']; n: number; top1: number; top3: number; mrr: number; misses: { q: string; expected: string; got: string; pos: number }[] }

const MIN_TOP3 = 0.75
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
const results: Result[] = [evaluate('BM25 + sinônimos', 'test', bm25), evaluate('BM25 + sinônimos', 'tune', bm25), evaluate('BM25 + sinônimos', 'pesos', bm25)]

if (process.env.EMBED) {
  try {
    const { pipeline } = await import('@huggingface/transformers')
    const extractor = await pipeline('feature-extraction', MODEL, { dtype: 'q8' })
    const embed = async (texts: string[]) =>
      ((await extractor(texts, { pooling: 'mean', normalize: true })).tolist() as number[][]).map((v) =>
        v.map((x) => Math.round(x * 1e5) / 1e5),
      )
    const vecs = await embed(guides.map(passageText))
    const textos = guides.map(trechosDe), vTrechos = await embed(textos.flat())
    const trechos = Object.fromEntries(guides.map((g, i) => [g.id, vTrechos.splice(0, textos[i].length)]))
    const embeddings: GuideEmbeddings = { model: MODEL, vectors: Object.fromEntries(guides.map((g, i) => [g.id, vecs[i]])), trechos }
    writeFileSync(new URL('../public/embeddings.json', import.meta.url), JSON.stringify(embeddings))
    const qvecs = await embed(cases.map((c) => queryText(c.q)))
    const byQ = new Map(cases.map((c, i) => [c.q, qvecs[i]]))
    const hyb = (q: string) => hybridSearch(q, byQ.get(q)!, index, guides, embeddings, 10).map((h) => h.guide.id)
    const sem = (q: string) => semanticRanking(byQ.get(q)!, embeddings).slice(0, 10).map((x) => x.id)
    const duas = (q: string) => buscaEmDuasEtapas(q, byQ.get(q)!, index, guides, embeddings, 10).map((h) => h.guide.id)
    const versoes = [['Híbrida (BM25 + embeddings)', hyb], ['Só embeddings', sem], ['Duas etapas (híbrida e reordenação por trecho)', duas]] as const
    results.splice(1, 0, ...versoes.map(([n, f]) => evaluate(n, 'test', f)))
    for (const split of ['tune', 'pesos'] as const) results.push(...versoes.map(([n, f]) => evaluate(n, split, f)))

    if (process.env.PESOS) {
      const tentativas = []
      for (let guia = 0; guia <= 10; guia++) for (let trecho = 0; trecho + guia <= 10; trecho++) {
        const pesos = { guia: guia / 10, trecho: trecho / 10, palavras: (10 - guia - trecho) / 10 }
        const r = evaluate('', 'pesos', (q) => reordenar(hybridSearch(q, byQ.get(q)!, index, guides, embeddings, 20), byQ.get(q)!, embeddings, pesos).map((h) => h.guide.id))
        tentativas.push({ ...pesos, top1: r.top1, mrr: r.mrr })
      }
      tentativas.sort((a, b) => b.mrr - a.mrr || b.top1 - a.top1)
      console.log('PESOS em uso', JSON.stringify(PESOS))
      for (const x of tentativas.slice(0, 15)) console.log('PESOS', JSON.stringify(x))
    }
  } catch (e) {
    console.warn('Modelo de embeddings indisponível; avaliando só o BM25.', e instanceof Error ? e.message : e)
  }
}

const CONJUNTO = { test: 'Teste', tune: 'Ajuste', pesos: 'Pesos' }
const pct = (x: number) => `${(x * 100).toFixed(1)}%`
const report = [
  '# Avaliação da busca',
  '',
  `Casos: **${cases.length}** · gerado em ${new Date().toISOString().slice(0, 10)}`,
  '',
  '**Teste** = perguntas nunca usadas para ajustar a busca (medem generalização). **Ajuste** = perguntas usadas para escolher sinônimos e palavras vazias. **Pesos** = perguntas usadas para escolher os pesos da segunda etapa.',
  '',
  '| Versão | Conjunto | Top-1 | Top-3 | MRR |',
  '|---|---|---|---|---|',
  ...results.map((r) => `| ${r.name} | ${CONJUNTO[r.split]} (${r.n}) | ${pct(r.top1)} | ${pct(r.top3)} | ${r.mrr.toFixed(3)} |`),
  '',
  ...results.flatMap((r) => [
    `## Onde errou: ${r.name} · ${CONJUNTO[r.split].toLowerCase()}`,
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
  console.error(`Top-3 abaixo do mínimo de ${MIN_TOP3 * 100}%`)
  process.exit(1)
}
