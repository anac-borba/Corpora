import type { Guide, SearchHit } from '../types'
import { guides as seed } from '../data/guides'
import type { SearchIndex } from './search'

export const MODEL = 'Xenova/multilingual-e5-small'

export interface Embedder {
  embed(texts: string[]): Promise<number[][]>
}

export interface GuideEmbeddings {
  model: string
  vectors: Record<string, number[]>
  /** Vetores de cada trecho do guia, para a segunda etapa da busca. */
  trechos?: Record<string, number[][]>
}

/** Texto do guia usado para gerar o vetor (o e5 pede o prefixo "passage:"). */
export const passageText = (g: Guide) => `passage: ${g.title}. ${g.summary} ${g.keywords.join(', ')}`
/** Os trechos comparados um a um com a pergunta: o título, o resumo, o problema, as palavras-chave e cada fala de cliente. */
export function trechosDe(g: Guide): string[] {
  const problema = /##\s*O que acontece\s*\n([\s\S]*?)(?=\n##|$)/i.exec(g.body)?.[1].trim()
  return [g.title, g.summary, problema, g.keywords.join(', '), ...(g.falas ?? [])].filter((t): t is string => !!t).map((t) => `passage: ${t}`)
}
export const queryText = (q: string) => `query: ${q}`

export function cosine(a: number[], b: number[]): number {
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  return na && nb ? dot / Math.sqrt(na * nb) : 0
}

const MAX_PROPRIOS = 200
const textoOriginal = new Map(seed.map((g) => [g.id, passageText(g)]))
const vetoresProprios = new Map<string, number[]>()
const trechosOriginais = new Map(seed.map((g) => [g.id, trechosDe(g).join('\n')]))

/** Os vetores do build só conhecem os guias de exemplo: calcula os dos guias criados ou editados e tira os apagados. */
export async function comGuiasProprios(guides: Guide[], embeddings: GuideEmbeddings, embedder: Embedder): Promise<GuideEmbeddings> {
  const vectors: Record<string, number[]> = {}
  const proprios: { id: string; texto: string }[] = []
  for (const g of guides) {
    const texto = passageText(g)
    if (textoOriginal.get(g.id) === texto && embeddings.vectors[g.id]) vectors[g.id] = embeddings.vectors[g.id]
    else if (proprios.length < MAX_PROPRIOS) proprios.push({ id: g.id, texto })
  }
  const novos = proprios.filter((p) => !vetoresProprios.has(p.texto))
  if (novos.length) (await embedder.embed(novos.map((p) => p.texto))).forEach((v, i) => vetoresProprios.set(novos[i].texto, v))
  for (const p of proprios) vectors[p.id] = vetoresProprios.get(p.texto)!
  if (!embeddings.trechos) return { ...embeddings, vectors }

  const trechos: Record<string, number[][]> = {}, faltam: { id: string; textos: string[] }[] = []
  for (const g of guides) {
    const textos = trechosDe(g)
    if (trechosOriginais.get(g.id) === textos.join('\n') && embeddings.trechos[g.id]) trechos[g.id] = embeddings.trechos[g.id]
    else if (vectors[g.id]) faltam.push({ id: g.id, textos })
  }
  const ineditos = [...new Set(faltam.flatMap((f) => f.textos))].filter((t) => !vetoresProprios.has(t))
  if (ineditos.length) (await embedder.embed(ineditos)).forEach((v, i) => vetoresProprios.set(ineditos[i], v))
  for (const f of faltam) trechos[f.id] = f.textos.map((t) => vetoresProprios.get(t)!)
  return { ...embeddings, vectors, trechos }
}

/** Fusão por posição (Reciprocal Rank Fusion): junta as duas listas sem precisar calibrar as notas. */
export function rrf(rankings: string[][], k = 60): Map<string, number> {
  const out = new Map<string, number>()
  for (const ranking of rankings)
    ranking.forEach((id, pos) => out.set(id, (out.get(id) ?? 0) + 1 / (k + pos + 1)))
  return out
}

export function semanticRanking(queryVector: number[], embeddings: GuideEmbeddings) {
  return Object.entries(embeddings.vectors)
    .map(([id, v]) => ({ id, sim: cosine(queryVector, v) }))
    .sort((a, b) => b.sim - a.sim)
}

export interface Pesos { guia: number; trecho: number; palavras: number }
/** Escolhidos com as 40 perguntas do conjunto "pesos", sem olhar as de teste. Rode `EMBED=1 PESOS=1 npm run eval` para refazer a escolha. */
export const PESOS: Pesos = { guia: 0.6, trecho: 0.3, palavras: 0.1 }

const entreZeroEUm = (vs: number[]) => {
  const min = Math.min(...vs), max = Math.max(...vs)
  return vs.map((v) => (max > min ? (v - min) / (max - min) : 0))
}

/**
 * Segunda etapa da busca: olha de novo só os guias que a primeira separou e compara a pergunta com cada trecho deles.
 * Um guia sobe quando um trecho responde bem, mesmo que o resto dele fale de outra coisa.
 */
export function reordenar(hits: SearchHit[], queryVector: number[], embeddings: GuideEmbeddings, pesos = PESOS): SearchHit[] {
  const { trechos } = embeddings
  if (!trechos || hits.length < 2) return hits
  const guia = entreZeroEUm(hits.map((h) => h.semantic ?? 0))
  const trecho = entreZeroEUm(hits.map((h) => Math.max(0, ...(trechos[h.guide.id] ?? []).map((v) => cosine(queryVector, v)))))
  const palavras = entreZeroEUm(hits.map((h) => h.contributions.reduce((s, c) => s + c.score, 0)))
  return hits
    .map((h, i) => ({ ...h, score: pesos.guia * guia[i] + pesos.trecho * trecho[i] + pesos.palavras * palavras[i] }))
    .sort((a, b) => b.score - a.score)
}

/** As duas etapas: a híbrida separa os candidatos e a segunda decide a ordem. */
export function buscaEmDuasEtapas(query: string, queryVector: number[], index: SearchIndex, guides: Guide[], embeddings: GuideEmbeddings, limit = 5): SearchHit[] {
  return reordenar(hybridSearch(query, queryVector, index, guides, embeddings, 20), queryVector, embeddings).slice(0, limit)
}

export function hybridSearch(
  query: string,
  queryVector: number[],
  index: SearchIndex,
  guides: Guide[],
  embeddings: GuideEmbeddings,
  limit = 5,
): SearchHit[] {
  const lexical = index.search(query, 20)
  const existentes = new Set(guides.map((g) => g.id))
  const semantic = semanticRanking(queryVector, embeddings).filter((s) => existentes.has(s.id)).slice(0, 20)
  const sims = new Map(semantic.map((s) => [s.id, s.sim]))
  const media = semantic.reduce((s, x) => s + x.sim, 0) / Math.max(semantic.length, 1)
  const fused = rrf([lexical.map((h) => h.guide.id), semantic.map((s) => s.id)])
  const byId = new Map(lexical.map((h) => [h.guide.id, h]))
  return [...fused.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id, score]) => {
      const lex = byId.get(id)
      const guide = lex?.guide ?? guides.find((g) => g.id === id)!
      return {
        guide,
        score,
        matched: lex?.matched ?? [],
        contributions: lex?.contributions ?? [],
        semantic: sims.get(id),
        destaque: sims.has(id) ? sims.get(id)! - media : undefined,
      }
    })
}

let browserEmbedder: Promise<Embedder> | null = null

/** Embeddings num Web Worker; carrega o modelo só quando a busca semântica é usada. */
export function getBrowserEmbedder(onProgress?: (pct: number) => void): Promise<Embedder> {
  browserEmbedder ??= new Promise<Embedder>((resolve, reject) => {
    if (typeof Worker === 'undefined') return reject(new Error('Navegador sem suporte a Web Worker'))
    const worker = new Worker(new URL('./embed.worker.ts', import.meta.url), { type: 'module' })
    const pending = new Map<number, { ok: (v: number[][]) => void; fail: (e: Error) => void }>()
    let next = 0
    worker.onmessage = (e: MessageEvent) => {
      const msg = e.data as { type: string; id?: number; progress?: number; vectors?: number[][]; message?: string }
      if (msg.type === 'progress') onProgress?.(msg.progress ?? 0)
      const p = msg.id !== undefined ? pending.get(msg.id) : undefined
      if (!p) return
      pending.delete(msg.id!)
      if (msg.type === 'result') p.ok(msg.vectors ?? [])
      else p.fail(new Error(msg.message ?? 'Falha no modelo'))
    }
    worker.onerror = (e) => {
      for (const p of pending.values()) p.fail(new Error(e.message))
      pending.clear()
    }
    resolve({
      embed: (texts) =>
        new Promise((ok, fail) => {
          const id = next++
          pending.set(id, { ok, fail })
          worker.postMessage({ id, texts })
        }),
    })
  })
  browserEmbedder.catch(() => (browserEmbedder = null))
  return browserEmbedder
}

let cached: Promise<GuideEmbeddings | null> | null = null
export function loadGuideEmbeddings(): Promise<GuideEmbeddings | null> {
  cached ??= fetch(`${import.meta.env.BASE_URL}embeddings.json`)
    .then((r) => (r.ok ? (r.json() as Promise<GuideEmbeddings>) : null))
    .catch(() => null)
  return cached
}
