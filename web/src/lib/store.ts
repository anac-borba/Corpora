import { EventSchema, MODELO_GEMINI, SettingsSchema, validItems } from './schema'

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
  geminiModel: MODELO_GEMINI,
  studyThreshold: 0.45,
  theme: 'system',
}

const PREFIX = 'corpora.'
const MAX_EVENTS = 500

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

/** Devolve se conseguiu gravar: o navegador recusa quando o espaço acaba. */
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export const store = {
  settings: (): Settings => SettingsSchema.parse({ ...DEFAULT_SETTINGS, ...read<Record<string, unknown>>('settings', {}) }),
  saveSettings: (s: Settings) => write('settings', s),

  events: (): UsageEvent[] => validItems(EventSchema, read<unknown>('events', [])),
  log(event: Omit<UsageEvent, 'at'>) {
    const events = [...store.events(), { ...event, query: event.query?.slice(0, 2000), at: new Date().toISOString() }]
    write('events', events.slice(-MAX_EVENTS))
  },

  notes: (): Record<string, string> => {
    const n = read<unknown>('notes', {})
    return n && typeof n === 'object' && !Array.isArray(n)
      ? Object.fromEntries(Object.entries(n).filter(([, v]) => typeof v === 'string')) as Record<string, string>
      : {}
  },
  saveNote(guideId: string, text: string) {
    return write('notes', { ...store.notes(), [guideId]: text })
  },

  resolvedStudy: (): string[] => {
    const r = read<unknown>('resolved', [])
    return Array.isArray(r) ? r.filter((x): x is string => typeof x === 'string') : []
  },
  resolveStudy(query: string) {
    write('resolved', [...new Set([...store.resolvedStudy(), query])])
  },
}
