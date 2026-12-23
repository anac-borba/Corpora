import type { Answer, SearchHit } from '../types'
import { anonymize } from './anonymize'
import { confidence, type SearchIndex } from './search'
import { getBrowserEmbedder, hybridSearch, loadGuideEmbeddings, queryText } from './semantic'
import type { Guide } from '../types'
import type { Settings } from './store'

// Duas formas de responder, as duas sem custo:
// - local: monta a resposta só com os guias encontrados (funciona offline);
// - gemini: usa a camada gratuita da API do Google com a chave da própria pessoa.
// Nos dois casos a pergunta é anonimizada antes e a resposta cita os guias.

const SYSTEM = `Você é o Vellum, assistente de uma analista de suporte de um SaaS de gestão de equipes de campo.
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

export function localAnswer(query: string, hits: SearchHit[], mode: Answer['mode'] = 'bm25'): Answer {
  const conf = hitsConfidence(query, hits)
  if (!hits.length) {
    return {
      text: 'Não encontrei nenhum guia sobre isso. Vale testar na base de teste e registrar o que descobrir num guia novo.',
      sources: [],
      confidence: 0,
      provider: 'local',
      mode,
    }
  }
  const top = hits[0].guide
  const list = steps(top.body)
  const lines = [
    conf < 0.45 ? 'Não tenho certeza, mas o guia mais próximo é este:' : `**${top.title}**`,
    top.summary,
    ...(list.length ? ['', ...list.map((s, i) => `${i + 1}. ${s}`)] : []),
  ]
  return { text: lines.join('\n'), sources: hits.slice(0, 3), confidence: conf, provider: 'local', mode }
}

export async function geminiAnswer(query: string, hits: SearchHit[], settings: Settings, mode: Answer['mode'] = 'bm25'): Promise<Answer> {
  const context = hits
    .slice(0, 4)
    .map((h) => `[${h.guide.id}] ${h.guide.title}\nResumo: ${h.guide.summary}\n${h.guide.body}`)
    .join('\n\n---\n\n')
  const { text: safeQuery } = anonymize(query)
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    settings.geminiModel,
  )}:generateContent`
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.geminiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text: `GUIAS:\n${context || '(nenhum)'}\n\nPERGUNTA:\n${safeQuery}` }] }],
      generationConfig: { temperature: 0.2, maxOutputTokens: 700 },
    }),
  })
  if (!res.ok) throw new Error(`Gemini respondeu ${res.status}`)
  const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('') ?? ''
  return { text: text.trim(), sources: hits.slice(0, 3), confidence: hitsConfidence(query, hits), provider: 'gemini', mode }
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
        return { hits: hybridSearch(query, vector, index, ctx.guides, embeddings, 5), mode: 'hibrida' as const }
      }
    } catch {
      // Sem internet para baixar o modelo: segue só com BM25.
    }
  }
  return { hits: index.search(query, 5), mode: 'bm25' as const }
}

export async function answer(query: string, index: SearchIndex, settings: Settings, ctx: AnswerContext): Promise<Answer> {
  const { hits, mode } = await retrieve(query, index, settings, ctx)
  if (settings.provider === 'gemini' && settings.geminiKey) {
    try {
      return await geminiAnswer(query, hits, settings, mode)
    } catch {
      // Sem internet, chave inválida ou cota estourada: cai para a resposta local.
    }
  }
  return localAnswer(query, hits, mode)
}
