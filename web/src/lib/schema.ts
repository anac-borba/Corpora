import { z } from 'zod'
import { categories } from '../data/guides'

// Tudo que entra no app vindo de fora do código (navegador, arquivo importado,
// rede) passa por estes esquemas. Dado inválido é descartado, não derruba o app.

export const STORAGE_VERSION = 2

const categoryIds = categories.map((c) => c.id) as [string, ...string[]]

export const GuideSchema = z.object({
  id: z.string().min(1).max(80).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(1).max(160),
  category: z.enum(categoryIds),
  summary: z.string().trim().min(1).max(600),
  body: z.string().trim().min(1).max(20000),
  keywords: z.array(z.string().max(60)).max(40),
  updatedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
})

export const SettingsSchema = z.object({
  provider: z.enum(['local', 'gemini']).catch('local'),
  semantic: z.boolean().catch(false),
  geminiKey: z.string().max(200).catch(''),
  geminiModel: z.string().regex(/^[\w.-]+$/).catch('gemini-2.0-flash'),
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
 */
export function migrateStorage(storage: Storage = localStorage): void {
  try {
    // O app se chamava Sabi: traz os dados salvos com o nome antigo.
    for (let i = storage.length - 1; i >= 0; i--) {
      const key = storage.key(i)
      if (key?.startsWith('sabi.')) {
        const novo = 'vellum.' + key.slice(5)
        if (storage.getItem(novo) === null) storage.setItem(novo, storage.getItem(key) ?? '')
        storage.removeItem(key)
      }
    }
    const current = Number(storage.getItem('vellum.version') ?? '1')
    if (current >= STORAGE_VERSION) return
    if (current < 2) {
      const raw = storage.getItem('vellum.settings')
      if (raw) {
        const s = JSON.parse(raw) as Record<string, unknown>
        storage.setItem('vellum.settings', JSON.stringify({ semantic: false, ...s }))
      }
    }
    storage.setItem('vellum.version', String(STORAGE_VERSION))
  } catch {
    // Sem acesso ao armazenamento: o app segue sem migrar.
  }
}
