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

/** Carrega o modelo no navegador só quando a busca semântica é usada. */
export function getBrowserEmbedder(onProgress?: (pct: number) => void): Promise<Embedder> {
  browserEmbedder ??= (async () => {
    const { pipeline } = await import('@huggingface/transformers')
    const extractor = await pipeline('feature-extraction', MODEL, {
      dtype: 'q8',
      progress_callback: (p: { status?: string; progress?: number }) => {
        if (p.status === 'progress' && typeof p.progress === 'number') onProgress?.(p.progress)
      },
    })
    return {
      async embed(texts: string[]) {
        const out = await extractor(texts, { pooling: 'mean', normalize: true })
        return out.tolist() as number[][]
      },
    }
  })()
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
