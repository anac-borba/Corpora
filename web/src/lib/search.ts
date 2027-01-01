import type { Guide, SearchHit } from '../types'
import { queryTerms, stem, SYNONYMS, tokenize } from './text'

type Field = 'title' | 'keywords' | 'falas' | 'summary' | 'body'

const WEIGHTS: Record<Field, number> = { title: 3, keywords: 2.5, falas: 2, summary: 1.5, body: 1 }
const K1 = 1.2
const B = 0.75
/** Quanto pesa, na cobertura, uma palavra que não está em guia nenhum. Sai da mesma escolha dos limites (`CALIBRAR=1 npm run eval`). */
export const PESO_DESCONHECIDA = 0.8

/** "Oi, bom dia, sou a Paula" não faz parte do problema. */
const CUMPRIMENTO = /(?<!\p{L})([Oo]i+|[Oo]l[áa]|[Bb]o(m dia|a tarde|a noite)|[Tt]udo bem|[Pp]or favor|[Oo]brigad[oa]|([Aa]qui é|[Ss]ou|[Mm]e chamo|[Mm]eu nome é) (o |a )?\p{Lu}\p{L}+)(?!\p{L})/gu

/** Pressa e pedido de ajuda também não dizem qual é o problema. */
const PEDIDO = /(?<!\p{L})(urg[eê]n(te|cia)(mente)?|socorro|al[oô]|((o )?sistema|isso|t[aá]) (t[aá] )?(todo )?(trav(ou|ado|ando)|bugado|bugou|zoado)( de novo)?(?=\s*[!.,?]|$)|(estou |t[oô] )?precis(o|a|ando|amos) de (uma )?(ajuda|aux[ií]lio|luz)|((algu[eé]m|voc[eê]s?) )?(pode(m|ria)?|consegue(m)?)? ?(me|nos) (ajud(a|ar|e|em)|explic(a|ar|que))|algu[eé]m ajuda|(resolv|arrum|corrij)[ae]m (isso|logo)( logo)?|(como|o que) (eu )?fa[cç]o|n[aã]o sei (como|o que) fazer)(?!\p{L})/giu
export const semCumprimento = (t: string) => t.replace(CUMPRIMENTO, ' ').replace(PEDIDO, ' ')

interface Doc {
  guide: Guide
  assunto: Set<string>
  tf: Map<string, number>
  length: number
}

export class SearchIndex {
  private docs: Doc[]
  private df = new Map<string, number>()
  private avgLength: number

  constructor(guides: Guide[]) {
    this.docs = guides.map((guide) => {
      const tf = new Map<string, number>()
      let length = 0
      const fields: Record<Field, string> = {
        title: guide.title,
        keywords: guide.keywords.join(' '),
        falas: (guide.falas ?? []).join(' '),
        summary: guide.summary,
        body: guide.body,
      }
      for (const field of Object.keys(fields) as Field[]) {
        for (const term of tokenize(fields[field])) {
          tf.set(term, (tf.get(term) ?? 0) + WEIGHTS[field])
          length += WEIGHTS[field]
        }
      }
      for (const term of tf.keys()) this.df.set(term, (this.df.get(term) ?? 0) + 1)
      return { guide, tf, length, assunto: new Set([...tokenize(fields.title), ...tokenize(fields.keywords), ...tokenize(fields.falas)]) }
    })
    this.avgLength = this.docs.reduce((s, d) => s + d.length, 0) / Math.max(this.docs.length, 1)
  }

  private idf(term: string): number {
    const n = this.docs.length
    const df = this.df.get(term) ?? 0
    return Math.log(1 + (n - df + 0.5) / (df + 0.5))
  }

  /**
   * De 0 a 1, quanto da pergunta o guia cobre. Uma palavra rara pesa mais, e uma que não está em guia nenhum pesa como a mais rara de todas:
   * é ela que mostra que o assunto é outro. Se nenhuma palavra está no título, nas palavras-chave ou nas falas, o guia não cobre nada:
   * "como começo a correr" tem "começo" em comum com algum texto, e mais nada.
   */
  cobertura(query: string, guideId: string, desconhecida = PESO_DESCONHECIDA): number { return this.emComum(query, guideId, desconhecida).cobertura }

  /** A cobertura e se só uma palavra da pergunta, entre várias, está no assunto do guia. "Me conta uma piada" tem "conta", e mais nada. */
  emComum(query: string, guideId: string, desconhecida = PESO_DESCONHECIDA): { cobertura: number; umaSo: boolean } {
    const doc = this.docs.find((d) => d.guide.id === guideId)
    const palavras = [...new Set(tokenize(semCumprimento(query)))]
    if (!doc || !palavras.length) return { cobertura: 0, umaSo: false }
    let total = 0, achado = 0, noAssunto = 0
    for (const p of palavras) {
      const formas = [p, ...(SYNONYMS[p] ?? []).map(stem)]
      const conhecidas = formas.filter((f) => this.df.has(f))
      const peso = conhecidas.length ? Math.min(...conhecidas.map((f) => this.idf(f))) : desconhecida * this.idf(p)
      total += peso
      if (formas.some((f) => doc.tf.has(f))) achado += peso
      if (formas.some((f) => doc.assunto.has(f))) noAssunto++
    }
    return { cobertura: noAssunto ? achado / total : 0, umaSo: noAssunto === 1 && palavras.length > 1 }
  }

  search(query: string, limit = 5): SearchHit[] {
    const terms = queryTerms(query)
    if (!terms.length) return []
    const hits: SearchHit[] = []
    for (const doc of this.docs) {
      let score = 0
      const matched: string[] = []
      const contributions: { term: string; score: number }[] = []
      for (const term of terms) {
        const f = doc.tf.get(term)
        if (!f) continue
        matched.push(term)
        const norm = f * (K1 + 1) / (f + K1 * (1 - B + B * (doc.length / this.avgLength)))
        const c = this.idf(term) * norm
        contributions.push({ term, score: c })
        score += c
      }
      if (matched.length >= 3) score *= 1 + 0.05 * matched.length
      if (score > 0) hits.push({ guide: doc.guide, score, matched, contributions: contributions.sort((a, b) => b.score - a.score) })
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, limit)
  }
}

/**
 * Confiança de 0 a 1 a partir dos resultados: alta quando o primeiro guia
 * cobre boa parte da pergunta e se destaca do segundo.
 */
export function confidence(query: string, hits: SearchHit[]): number {
  if (!hits.length) return 0
  const terms = queryTerms(query)
  const coverage = hits[0].matched.length / Math.max(terms.length, 1)
  const margin = hits.length > 1 ? 1 - hits[1].score / hits[0].score : 1
  return Math.max(0, Math.min(1, 0.65 * coverage + 0.35 * margin))
}
