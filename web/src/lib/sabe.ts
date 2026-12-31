import type { SearchHit } from '../types'
import type { SearchIndex } from './search'

export interface Limites { cobertura: number; semantica: { cobertura: number; sentido: number } }

/** Escolhidos com as perguntas de ajuste, de pesos e as 30 de calibração, sem olhar as de teste. Rode `EMBED=1 CALIBRAR=1 npm run eval` para refazer. */
export const LIMITES: Limites = { cobertura: 0.3, semantica: { cobertura: 0.3, sentido: 0.87 } }

export interface Sinais { cobertura: number; sentido?: number }

export function sinais(query: string, hits: SearchHit[], index: SearchIndex): Sinais {
  if (!hits.length) return { cobertura: 0 }
  return { cobertura: index.cobertura(query, hits[0].guide.id), sentido: hits[0].semantic }
}

/** Se os guias bastam para responder. Sem isso, a busca sempre acha um guia mais parecido, mesmo que o assunto seja outro. */
export function sabeResponder({ cobertura, sentido }: Sinais, limites = LIMITES): boolean {
  if (sentido === undefined) return cobertura >= limites.cobertura
  return cobertura >= limites.semantica.cobertura || sentido >= limites.semantica.sentido
}
