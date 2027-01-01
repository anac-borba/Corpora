import type { SearchHit } from '../types'
import type { SearchIndex } from './search'

export interface Limites { cobertura: number; talvez: number; hibrida: { cobertura: number; destaque: number; talvez: number } }

/** Escolhidos só com perguntas de ajuste. Rode `EMBED=1 CALIBRAR=1 npm run eval` para refazer. */
export const LIMITES: Limites = { cobertura: 0.3, talvez: 0.8, hibrida: { cobertura: 0.45, destaque: 0.115, talvez: 0.7 } }

export interface Sinais { cobertura: number; umaSo?: boolean; destaque?: number }

export function sinais(query: string, hits: SearchHit[], index: SearchIndex): Sinais {
  if (!hits.length) return { cobertura: 0 }
  return { ...index.emComum(query, hits[0].guide.id), destaque: hits[0].destaque }
}

/**
 * Quanto os guias bastam para responder: a partir de 1, bastam. Sem isso, a busca sempre acha um guia mais parecido, mesmo que o assunto seja outro.
 * Na busca híbrida, as palavras em comum e o sentido somam: um pouco de cada já basta.
 */
export function forca({ cobertura, destaque }: Sinais, limites = LIMITES): number {
  if (destaque === undefined) return cobertura / limites.cobertura
  return cobertura / limites.hibrida.cobertura + Math.max(0, destaque) / limites.hibrida.destaque
}

/** Sem o modelo de significado, uma palavra só em comum é pouco para afirmar: a resposta vira "parece ser isto". */
const sozinha = (s: Sinais) => s.destaque === undefined && !!s.umaSo

export type Certeza = 'sim' | 'talvez' | 'nao'

/** Entre responder e recusar há o "parece ser isto": mostra os passos, mas pede para conferir. */
export function certeza(s: Sinais, limites = LIMITES): Certeza {
  const f = forca(s, limites)
  return f >= 1 ? (sozinha(s) ? 'talvez' : 'sim') : f >= (s.destaque === undefined ? limites.talvez : limites.hibrida.talvez) ? 'talvez' : 'nao'
}

export const sabeResponder = (s: Sinais, limites = LIMITES): boolean => forca(s, limites) >= 1 && !sozinha(s)
