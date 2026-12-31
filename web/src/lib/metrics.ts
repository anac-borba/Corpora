import type { Guide } from '../types'
import type { UsageEvent } from './store'

export interface Metrics {
  questions: number
  feedback: { up: number; down: number }
  avgConfidence: number
  lowConfidence: { query: string; confidence: number; at: string; reason: 'sem guia' | 'baixa confiança' | 'marcada como errada' }[]
  topGuides: { guide: Guide; opens: number }[]
  perDay: { day: string; count: number }[]
}

/** AAAA-MM-DD no fuso de quem usa. */
export function diaLocal(data: Date): string {
  return [data.getFullYear(), data.getMonth() + 1, data.getDate()].map((n) => String(n).padStart(2, '0')).join('-')
}

export function computeMetrics(events: UsageEvent[], guides: Guide[], threshold: number, resolved: string[]): Metrics {
  const asks = events.filter((e) => e.type === 'ask')
  const opens = new Map<string, number>()
  for (const e of events) if (e.type === 'open' && e.guideId) opens.set(e.guideId, (opens.get(e.guideId) ?? 0) + 1)

  const days = new Map<string, number>()
  for (const e of asks) {
    if (Number.isNaN(Date.parse(e.at))) continue
    const dia = diaLocal(new Date(e.at))
    days.set(dia, (days.get(dia) ?? 0) + 1)
  }

  const fb = events.filter((e) => e.type === 'feedback')
  const downs = new Set(fb.filter((e) => e.value === 'down').map((e) => e.query))
  const seen = new Set<string>()
  const lowConfidence = asks
    .filter((e) => e.query && !resolved.includes(e.query) && (e.semGuia || (e.confidence ?? 0) < threshold || downs.has(e.query)))
    .reverse()
    .filter((e) => (seen.has(e.query!) ? false : (seen.add(e.query!), true)))
    .map((e) => ({
      query: e.query!,
      confidence: e.confidence ?? 0,
      at: e.at,
      reason: downs.has(e.query) ? ('marcada como errada' as const) : e.semGuia ? ('sem guia' as const) : ('baixa confiança' as const),
    }))

  return {
    questions: asks.length,
    feedback: { up: fb.filter((e) => e.value === 'up').length, down: fb.filter((e) => e.value === 'down').length },
    avgConfidence: asks.length ? asks.reduce((s, e) => s + (e.confidence ?? 0), 0) / asks.length : 0,
    lowConfidence,
    topGuides: [...opens.entries()]
      .map(([id, n]) => ({ guide: guides.find((g) => g.id === id)!, opens: n }))
      .filter((x) => x.guide)
      .sort((a, b) => b.opens - a.opens)
      .slice(0, 5),
    perDay: [...days.entries()].sort().slice(-14).map(([day, count]) => ({ day, count })),
  }
}
