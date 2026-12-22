/// <reference lib="webworker" />
// Roda o modelo de embeddings fora da thread da tela: a interface não trava
// enquanto o modelo baixa (~120 MB na primeira vez) ou calcula vetores.
import { pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers'

const MODEL = 'Xenova/multilingual-e5-small'
let extractor: Promise<FeatureExtractionPipeline> | null = null

self.onmessage = async (e: MessageEvent<{ id: number; texts: string[] }>) => {
  const { id, texts } = e.data
  try {
    extractor ??= pipeline('feature-extraction', MODEL, {
      dtype: 'q8',
      progress_callback: (p: { status?: string; progress?: number }) => {
        if (p.status === 'progress' && typeof p.progress === 'number') self.postMessage({ type: 'progress', progress: p.progress })
      },
    }) as Promise<FeatureExtractionPipeline>
    const ex = await extractor
    const out = await ex(texts, { pooling: 'mean', normalize: true })
    self.postMessage({ type: 'result', id, vectors: out.tolist() })
  } catch (err) {
    extractor = null
    self.postMessage({ type: 'error', id, message: err instanceof Error ? err.message : String(err) })
  }
}
