import { EventSchema, SettingsSchema, validItems } from './schema'

// Persistência local (localStorage). Mantida atrás de uma interface pequena
// para dar para trocar por um banco depois sem mexer nas telas.

export interface UsageEvent {
  type: 'ask' | 'open' | 'feedback'
  at: string
  guideId?: string
  query?: string
  confidence?: number
  value?: 'up' | 'down'
}

export interface Settings {
  provider: 'local' | 'gemini'
  semantic: boolean
  geminiKey: string
  geminiModel: string
  studyThreshold: number
  theme: 'system' | 'light' | 'dark'
}

export const DEFAULT_SETTINGS: Settings = {
  provider: 'local',
  semantic: false,
  geminiKey: '',
  geminiModel: 'gemini-2.0-flash',
  studyThreshold: 0.45,
  theme: 'system',
}

const PREFIX = 'vellum.'
const MAX_EVENTS = 500

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Armazenamento cheio ou bloqueado: o app continua funcionando sem salvar.
  }
}

export const store = {
  settings: (): Settings => SettingsSchema.parse({ ...DEFAULT_SETTINGS, ...read<Record<string, unknown>>('settings', {}) }),
  saveSettings: (s: Settings) => write('settings', s),

  events: (): UsageEvent[] => validItems(EventSchema, read<unknown>('events', [])),
  log(event: Omit<UsageEvent, 'at'>) {
    const events = [...store.events(), { ...event, at: new Date().toISOString() }]
    write('events', events.slice(-MAX_EVENTS))
  },

  notes: (): Record<string, string> => {
    const n = read<unknown>('notes', {})
    return n && typeof n === 'object' && !Array.isArray(n)
      ? Object.fromEntries(Object.entries(n).filter(([, v]) => typeof v === 'string')) as Record<string, string>
      : {}
  },
  saveNote(guideId: string, text: string) {
    write('notes', { ...store.notes(), [guideId]: text })
  },

  resolvedStudy: (): string[] => {
    const r = read<unknown>('resolved', [])
    return Array.isArray(r) ? r.filter((x): x is string => typeof x === 'string') : []
  },
  resolveStudy(query: string) {
    write('resolved', [...new Set([...store.resolvedStudy(), query])])
  },
}
