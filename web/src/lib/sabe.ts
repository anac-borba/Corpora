import type { SearchHit } from '../types'
import type { SearchIndex } from './search'

export interface Limites { cobertura: number; hibrida: { cobertura: number; destaque: number } }

/** Escolhidos com as perguntas de ajuste, de pesos e as 30 de calibração, sem olhar as de teste. Rode `EMBED=1 CALIBRAR=1 npm run eval` para refazer. */
export const LIMITES: Limites = { cobertura: 0.3, hibrida: { cobertura: 0.4, destaque: 0.06 } }

export interface Sinais { cobertura: number; destaque?: number }

export function sinais(query: string, hits: SearchHit[], index: SearchIndex): Sinais {
  if (!hits.length) return { cobertura: 0 }
  return { cobertura: index.cobertura(query, hits[0].guide.id), destaque: hits[0].destaque }
}

/**
 * Se os guias bastam para responder. Sem isso, a busca sempre acha um guia mais parecido, mesmo que o assunto seja outro.
 * Na busca híbrida, as palavras em comum e o sentido somam: um pouco de cada já basta.
 */
export function sabeResponder({ cobertura, destaque }: Sinais, limites = LIMITES): boolean {
  if (destaque === undefined) return cobertura >= limites.cobertura
  return cobertura / limites.hibrida.cobertura + Math.max(0, destaque) / limites.hibrida.destaque >= 1
}
