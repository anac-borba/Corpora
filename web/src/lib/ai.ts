import type { Answer, SearchHit } from '../types'
import { anonymize } from './anonymize'
import { pedirAoGemini } from './gemini'
import { certeza, sinais, type Certeza } from './sabe'
import { confidence, type SearchIndex } from './search'
import { comGuiasProprios, buscaEmDuasEtapas, getBrowserEmbedder, loadGuideEmbeddings, queryText } from './semantic'
import type { Guide } from '../types'
import type { Settings } from './store'

const SYSTEM = `Você é o Corpora, assistente de uma analista de suporte de um sistema para clínicas veterinárias.
Responda em português do Brasil, curto, em passos numerados quando houver procedimento.
Use APENAS os guias fornecidos. Se eles não cobrirem a pergunta, diga isso claramente
e sugira o que investigar. Nunca invente telas ou caminhos. No fim, liste os ids dos guias usados.`

function steps(body: string): string[] {
  return body
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^\d+[.)]\s/.test(l))
    .map((l) => l.replace(/^\d+[.)]\s/, ''))
}

export function hitsConfidence(query: string, hits: SearchHit[]): number {
  const lex = confidence(query, hits)
  const sim = hits[0]?.semantic
  return sim === undefined ? lex : Math.max(lex, Math.min(1, Math.max(0, (sim - 0.78) / 0.12)))
}

export function localAnswer(query: string, hits: SearchHit[], mode: Answer['mode'] = 'bm25', sabe: Certeza = 'sim'): Answer {
  const conf = hitsConfidence(query, hits)
  if (!hits.length) {
    return {
      text: 'Não encontrei nenhum guia sobre isso. Vale testar na base de teste e registrar o que descobrir num guia novo.',
      sources: [],
      confidence: 0,
      provider: 'local',
      mode,
      naoSei: true,
    }
  }
  if (sabe === 'nao') {
    return {
      text: `Os guias não respondem isso com segurança. O mais parecido é **${hits[0].guide.title}**: confira se é o mesmo assunto antes de usar.`,
      sources: hits.slice(0, 3),
      confidence: Math.min(conf, 0.3),
      provider: 'local',
      mode,
      naoSei: true,
    }
  }
  const top = hits[0].guide
  const list = steps(top.body)
  const talvez = sabe === 'talvez' || conf < 0.45
  const lines = [
    talvez ? `Parece ser isto, mas confira: **${top.title}**` : `**${top.title}**`,
    top.summary,
    ...(list.length ? ['', ...list.map((s, i) => `${i + 1}. ${s}`)] : []),
  ]
  return { text: lines.join('\n'), sources: hits.slice(0, 3), confidence: sabe === 'talvez' ? Math.min(conf, 0.44) : conf, provider: 'local', mode, ...(talvez ? { talvez } : {}) }
}

export async function geminiAnswer(query: string, hits: SearchHit[], settings: Settings, mode: Answer['mode'] = 'bm25'): Promise<Answer> {
  const context = hits
    .slice(0, 4)
    .map((h) => `[${h.guide.id}] ${h.guide.title}\nResumo: ${h.guide.summary}\n${h.guide.body}`)
    .join('\n\n---\n\n')
  const { text: safeQuery } = anonymize(query)
  const text = await pedirAoGemini(
    {
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: `GUIAS:\n${context || '(nenhum)'}\n\nPERGUNTA:\n${safeQuery}` }] }],
    },
    0.2,
    settings,
  )
  return { text, sources: hits.slice(0, 3), confidence: hitsConfidence(query, hits), provider: 'gemini', mode }
}

export interface AnswerContext {
  guides: Guide[]
  onModelProgress?: (pct: number) => void
}

/** Busca os guias: híbrida quando a busca semântica está ligada e disponível, senão BM25. */
export async function retrieve(query: string, index: SearchIndex, settings: Settings, ctx: AnswerContext) {
  if (settings.semantic) {
    try {
      const embeddings = await loadGuideEmbeddings()
      if (embeddings) {
        const embedder = await getBrowserEmbedder(ctx.onModelProgress)
        const [vector] = await embedder.embed([queryText(query)])
        return { hits: buscaEmDuasEtapas(query, vector, index, ctx.guides, await comGuiasProprios(ctx.guides, embeddings, embedder), 5), mode: 'hibrida' as const }
      }
    } catch {
    }
  }
  return { hits: index.search(query, 5), mode: 'bm25' as const }
}

export async function answer(query: string, index: SearchIndex, settings: Settings, ctx: AnswerContext): Promise<Answer> {
  const { hits, mode } = await retrieve(query, index, settings, ctx)
  const sabe = certeza(sinais(query, hits, index))
  if (settings.provider === 'gemini' && settings.geminiKey) {
    try {
      return await geminiAnswer(query, hits, settings, mode)
    } catch (e) {
      return { ...localAnswer(query, hits, mode, sabe), aviso: `${e instanceof Error ? e.message : 'O Gemini falhou.'} Respondi só com os guias.` }
    }
  }
  return localAnswer(query, hits, mode, sabe)
}
