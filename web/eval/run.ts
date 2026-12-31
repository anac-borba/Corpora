import { readFileSync, writeFileSync } from 'node:fs'
import { guides } from '../src/data/guides'
import type { SearchHit } from '../src/types'
import { certeza, forca, LIMITES, sabeResponder, sinais, type Limites, type Sinais } from '../src/lib/sabe'
import { SearchIndex } from '../src/lib/search'
import { buscaEmDuasEtapas, hybridSearch, MODEL, passageText, PESOS, queryText, reordenar, semanticRanking, trechosDe, type GuideEmbeddings } from '../src/lib/semantic'

interface Case { q: string; expected: string; split: 'tune' | 'antigo' | 'gemma' | 'pesos' | 'modelo' | 'pessoas' }
interface Result { name: string; split: Case['split']; n: number; top1: number; top3: number; mrr: number; misses: { q: string; expected: string; got: string; pos: number }[] }

interface Fora { q: string; split: 'calibrar' | 'antigo' | 'gemma' | 'modelo' }
interface Sabe { name: string; certas: number; dentro: number; erradas: number; recusadas: number; fora: number; talvezCertas: number; talvezErradas: number; talvezFora: number; semLimite: number; comLimite: number; escaparam: string[]; caladas: string[] }
interface Exemplo { q: string; certo: boolean | null; sinais: Sinais }

const MIN_TOP3 = 0.75
const fora = JSON.parse(readFileSync(new URL('./fora.json', import.meta.url), 'utf8')) as Fora[]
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

type Buscar = (q: string) => SearchHit[]
const exemplos = (buscar: Buscar, splits: Case['split'][], deFora: Fora['split'][]): Exemplo[] => [
  ...cases.filter((c) => splits.includes(c.split)).map((c) => { const h = buscar(c.q); return { q: c.q, certo: h[0]?.guide.id === c.expected, sinais: sinais(c.q, h, index) } }),
  ...fora.filter((f) => deFora.includes(f.split)).map((f) => ({ q: f.q, certo: null, sinais: sinais(f.q, buscar(f.q), index) })),
]

/** Uma resposta certa ou um "não sei" merecido soma um ponto, e uma resposta errada tira um. */
function pontos(xs: Exemplo[], limites: Limites): number {
  return xs.reduce((s, x) => s + (sabeResponder(x.sinais, limites) ? (x.certo ? 1 : -1) : x.certo === null ? 1 : 0), 0)
}

function calibrar(buscar: Buscar, semantica: boolean) {
  const xs = exemplos(buscar, ['tune', 'pesos', 'antigo', 'gemma'], ['calibrar', 'antigo', 'gemma']), tentativas: { cobertura: number; destaque?: number; pontos: number }[] = []
  for (let c = 0; c <= 20; c++) {
    const cobertura = c / 20
    if (c && !semantica) tentativas.push({ cobertura, pontos: pontos(xs, { ...LIMITES, cobertura }) })
    if (c && semantica) for (let d = 2; d <= 40; d++) tentativas.push({ cobertura, destaque: d / 200, pontos: pontos(xs, { ...LIMITES, hibrida: { ...LIMITES.hibrida, cobertura, destaque: d / 200 } }) })
  }
  tentativas.sort((a, b) => b.pontos - a.pontos)
  for (const t of tentativas.slice(0, 12)) console.log('LIMITE', JSON.stringify(t))
  for (let r = 3; r < 10; r++) {
    const meio = xs.filter((x) => forca(x.sinais) < 1 && forca(x.sinais) >= r / 10)
    console.log('TALVEZ', JSON.stringify({ limite: r / 10, certas: meio.filter((x) => x.certo).length, erradas: meio.filter((x) => x.certo === false).length, fora: meio.filter((x) => x.certo === null).length }))
  }
}

function medirSabe(name: string, buscar: Buscar): Sabe {
  const xs = exemplos(buscar, ['modelo'], ['modelo']), dentro = xs.filter((x) => x.certo !== null), deFora = xs.filter((x) => x.certo === null)
  const respondeu = xs.filter((x) => sabeResponder(x.sinais)), certas = respondeu.filter((x) => x.certo).length
  const talvez = xs.filter((x) => certeza(x.sinais) === 'talvez')
  return {
    talvezCertas: talvez.filter((x) => x.certo).length, talvezErradas: talvez.filter((x) => x.certo === false).length, talvezFora: talvez.filter((x) => x.certo === null).length,
    name, certas, dentro: dentro.length, erradas: respondeu.filter((x) => x.certo === false).length, recusadas: deFora.filter((x) => certeza(x.sinais) === 'nao').length, fora: deFora.length,
    semLimite: dentro.filter((x) => x.certo).length / xs.length, comLimite: respondeu.length ? certas / respondeu.length : 0,
    escaparam: respondeu.filter((x) => x.certo === null).map((x) => x.q), caladas: dentro.filter((x) => x.certo && !sabeResponder(x.sinais)).map((x) => x.q),
  }
}
const sabe: Sabe[] = [medirSabe('Por palavras', (q) => index.search(q, 5))]
if (process.env.CALIBRAR) calibrar((q) => index.search(q, 5), false)

const bm25 = (q: string) => index.search(q, 10).map((h) => h.guide.id)
const results: Result[] = [evaluate('BM25 + sinônimos', 'modelo', bm25), evaluate('BM25 + sinônimos', 'antigo', bm25), evaluate('BM25 + sinônimos', 'gemma', bm25), evaluate('BM25 + sinônimos', 'tune', bm25), evaluate('BM25 + sinônimos', 'pesos', bm25)]
const dePessoas = cases.some((c) => c.split === 'pessoas')
if (dePessoas) results.push(evaluate('BM25 + sinônimos', 'pessoas', bm25))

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
    const qvecs = await embed([...cases, ...fora].map((c) => queryText(c.q)))
    const byQ = new Map([...cases, ...fora].map((c, i) => [c.q, qvecs[i]]))
    const hyb = (q: string) => hybridSearch(q, byQ.get(q)!, index, guides, embeddings, 10).map((h) => h.guide.id)
    const sem = (q: string) => semanticRanking(byQ.get(q)!, embeddings).slice(0, 10).map((x) => x.id)
    const duas = (q: string) => buscaEmDuasEtapas(q, byQ.get(q)!, index, guides, embeddings, 10).map((h) => h.guide.id)
    const versoes = [['Híbrida (BM25 + embeddings)', hyb], ['Só embeddings', sem], ['Duas etapas (híbrida e reordenação por trecho)', duas]] as const
    results.splice(1, 0, ...versoes.map(([n, f]) => evaluate(n, 'modelo', f)))
    for (const split of ['antigo', 'gemma', 'tune', 'pesos', ...(dePessoas ? ['pessoas' as const] : [])] as const) results.push(...versoes.map(([n, f]) => evaluate(n, split, f)))

    const completa: Buscar = (q) => buscaEmDuasEtapas(q, byQ.get(q)!, index, guides, embeddings, 5)
    sabe.push(medirSabe('Duas etapas', completa))
    if (process.env.CALIBRAR) calibrar(completa, true)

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

const CONJUNTO = { modelo: 'Teste', antigo: 'Teste antigo', gemma: 'Primeira leva', tune: 'Ajuste', pesos: 'Pesos', pessoas: 'Outras pessoas' }
const pct = (x: number) => `${(x * 100).toFixed(1)}%`
const report = [
  '# Avaliação da busca',
  '',
  `Casos: **${cases.length}** · gerado em ${new Date().toISOString().slice(0, 10)}`,
  '',
  '**Teste** = perguntas escritas por outro modelo de IA, que recebeu só a situação e não viu os guias (`eval/escrever.mjs`). Nunca serviram para ajustar nada. **Teste antigo** = as 26 que já foram teste e hoje são ajuste, porque já foram vistas. **Primeira leva** = 80 perguntas do Gemma 3, medidas uma vez e depois usadas para ajuste. **Ajuste** = perguntas usadas para escolher sinônimos e palavras vazias. **Pesos** = perguntas usadas para escolher os pesos da segunda etapa.',
  '',
  '| Versão | Conjunto | Top-1 | Top-3 | MRR |',
  '|---|---|---|---|---|',
  ...results.map((r) => `| ${r.name} | ${CONJUNTO[r.split]} (${r.n}) | ${pct(r.top1)} | ${pct(r.top3)} | ${r.mrr.toFixed(3)} |`),
  '',
  '## Quando ele diz que não sabe',
  '',
  `As ${fora.filter((f) => f.split === 'modelo').length} perguntas de teste sem resposta nos guias, junto com as de teste que têm.`,
  '',
  '| Busca | Certas entre as que respondeu | Respondeu certo | Respondeu errado | "Parece ser isto" (certo / errado / sem guia) | Recusou o que não tem nos guias |',
  '|---|---|---|---|---|---|',
  ...sabe.map((s) => `| ${s.name} | ${pct(s.comLimite)} (seria ${pct(s.semLimite)} respondendo tudo) | ${s.certas} de ${s.dentro} | ${s.erradas} de ${s.dentro} | ${s.talvezCertas} / ${s.talvezErradas} / ${s.talvezFora} | ${s.recusadas} de ${s.fora} |`),
  '',
  ...sabe.flatMap((s) => [`**${s.name}.** Respondeu sem ter o guia: ${s.escaparam.join('; ') || 'nenhuma'}. Tinha o guia certo e não confiou: ${s.caladas.join('; ') || 'nenhuma'}.`, '']),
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
  JSON.stringify({ cases: cases.length, generatedAt: new Date().toISOString(), results, sabe }, null, 1),
)
console.log(report)

if (results[0].top3 < MIN_TOP3) {
  console.error(`Top-3 abaixo do mínimo de ${MIN_TOP3 * 100}%`)
  process.exit(1)
}
