import type { Guide, SearchHit } from '../types'
import type { SearchIndex } from './search'

// Busca semântica: um modelo pequeno de embeddings (multilingual-e5-small)
// transforma pergunta e guias em vetores; guias com sentido parecido ficam perto.
// Os vetores dos guias são gerados no build (public/embeddings.json); no navegador
// só a pergunta é calculada, com o modelo baixado uma vez e guardado em cache.

export const MODEL = 'Xenova/multilingual-e5-small'

export interface Embedder {
  embed(texts: string[]): Promise<number[][]>
}

export interface GuideEmbeddings {
  model: string
  vectors: Record<string, number[]>
}

/** Texto do guia usado para gerar o vetor (o e5 pede o prefixo "passage:"). */
export const passageText = (g: Guide) => `passage: ${g.title}. ${g.summary} ${g.keywords.join(', ')}`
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

export function hybridSearch(
  query: string,
  queryVector: number[],
  index: SearchIndex,
  guides: Guide[],
  embeddings: GuideEmbeddings,
  limit = 5,
): SearchHit[] {
  const lexical = index.search(query, 20)
  const semantic = semanticRanking(queryVector, embeddings).slice(0, 20)
  const sims = new Map(semantic.map((s) => [s.id, s.sim]))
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
