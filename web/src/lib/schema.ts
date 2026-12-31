import { z } from 'zod'
import { categories } from '../data/guides'
import { anonymize } from './anonymize'

export const STORAGE_VERSION = 3

/** Os modelos 1.x e 2.0 foram desligados pelo Google; quem tinha um deles salvo passa para este. */
export const MODELO_GEMINI = 'gemini-3.5-flash-lite'

const categoryIds = categories.map((c) => c.id) as [string, ...string[]]

export const GuideSchema = z.object({
  id: z.string().min(1).max(80).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(1).max(160),
  category: z.enum(categoryIds),
  summary: z.string().trim().min(1).max(600),
  body: z.string().trim().min(1).max(20000),
  keywords: z.array(z.string().max(60)).max(40),
  falas: z.array(z.string().max(160)).max(20).optional(),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

export const SettingsSchema = z.object({
  provider: z.enum(['local', 'gemini']).catch('local'),
  semantic: z.boolean().catch(false),
  geminiKey: z.string().max(200).catch(''),
  geminiModel: z.string().regex(/^(?!gemini-[12]\.)[\w.-]+$/).catch(MODELO_GEMINI),
  studyThreshold: z.number().min(0).max(1).catch(0.45),
  theme: z.enum(['system', 'light', 'dark']).catch('system'),
})

export const EventSchema = z.object({
  type: z.enum(['ask', 'open', 'feedback']),
  at: z.string(),
  guideId: z.string().optional(),
  query: z.string().max(2000).optional(),
  confidence: z.number().min(0).max(1).optional(),
  value: z.enum(['up', 'down']).optional(),
  semGuia: z.boolean().optional(),
})

/** Mantém só os itens válidos de uma lista (um item ruim não apaga os outros). */
export function validItems<T>(schema: z.ZodType<T>, input: unknown): T[] {
  if (!Array.isArray(input)) return []
  return input.flatMap((item) => {
    const r = schema.safeParse(item)
    return r.success ? [r.data] : []
  })
}

/**
 * Migra o que estiver salvo de versões anteriores do app.
 * v1 → v2: configurações ganharam "semantic" e eventos ganharam "feedback".
 * v2 → v3: a anonimização ficou mais completa e é refeita nas perguntas já guardadas.
 */
export function migrateStorage(storage: Storage = localStorage): void {
  try {
    for (let i = storage.length - 1; i >= 0; i--) {
      const key = storage.key(i)
      const antigo = ['sabi.', 'vellum.'].find((prefixo) => key?.startsWith(prefixo))
      if (key && antigo) {
        const novo = 'corpora.' + key.slice(antigo.length)
        if (storage.getItem(novo) === null) storage.setItem(novo, storage.getItem(key) ?? '')
        storage.removeItem(key)
      }
    }
    const current = Number(storage.getItem('corpora.version') ?? '1')
    if (current >= STORAGE_VERSION) return
    if (current < 2) {
      const raw = storage.getItem('corpora.settings')
      if (raw) {
        const s = JSON.parse(raw) as Record<string, unknown>
        storage.setItem('corpora.settings', JSON.stringify({ semantic: false, ...s }))
      }
    }
    const eventos = JSON.parse(storage.getItem('corpora.events') ?? '[]') as unknown
    if (Array.isArray(eventos)) {
      const limpos = eventos.map((e: { query?: unknown } | null) => (typeof e?.query === 'string' ? { ...e, query: anonymize(e.query).text } : e))
      if (limpos.length) storage.setItem('corpora.events', JSON.stringify(limpos))
    }
    const resolvidas = JSON.parse(storage.getItem('corpora.resolved') ?? '[]') as unknown
    if (Array.isArray(resolvidas) && resolvidas.length) storage.setItem('corpora.resolved', JSON.stringify(resolvidas.map((q) => anonymize(String(q)).text)))
    storage.setItem('corpora.version', String(STORAGE_VERSION))
  } catch {
  }
}
