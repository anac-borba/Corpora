import { describe, expect, it } from 'vitest'
import { guides } from '../data/guides'
import { computeMetrics } from './metrics'
import type { UsageEvent } from './store'

const at = '2026-12-22T10:00:00Z'
const events: UsageEvent[] = [
  { type: 'ask', at, query: 'pergunta boa', confidence: 0.9 },
  { type: 'ask', at, query: 'pergunta fraca', confidence: 0.2 },
  { type: 'ask', at, query: 'pergunta errada', confidence: 0.8 },
  { type: 'feedback', at, query: 'pergunta boa', value: 'up' },
  { type: 'feedback', at, query: 'pergunta errada', value: 'down' },
  { type: 'open', at, guideId: 'nfe-duplicidade' },
]

describe('métricas', () => {
  it('conta perguntas e feedback', () => {
    const m = computeMetrics(events, guides, 0.45, [])
    expect(m.questions).toBe(3)
    expect(m.feedback).toEqual({ up: 1, down: 1 })
    expect(m.topGuides[0].guide.id).toBe('nfe-duplicidade')
  })
  it('manda para estudar a baixa confiança e o que foi marcado como errado', () => {
    const m = computeMetrics(events, guides, 0.45, [])
    expect(m.lowConfidence.map((x) => [x.query, x.reason])).toEqual(
      expect.arrayContaining([['pergunta fraca', 'baixa confiança'], ['pergunta errada', 'marcada como errada']]),
    )
    expect(computeMetrics(events, guides, 0.45, ['pergunta fraca']).lowConfidence).toHaveLength(1)
  })
})
