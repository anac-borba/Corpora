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

const PREFIX = 'sabi.'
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
  settings: (): Settings => ({ ...DEFAULT_SETTINGS, ...read<Partial<Settings>>('settings', {}) }),
  saveSettings: (s: Settings) => write('settings', s),

  events: (): UsageEvent[] => read<UsageEvent[]>('events', []),
  log(event: Omit<UsageEvent, 'at'>) {
    const events = [...store.events(), { ...event, at: new Date().toISOString() }]
    write('events', events.slice(-MAX_EVENTS))
  },

  notes: (): Record<string, string> => read('notes', {}),
  saveNote(guideId: string, text: string) {
    write('notes', { ...store.notes(), [guideId]: text })
  },

  resolvedStudy: (): string[] => read('resolved', []),
  resolveStudy(query: string) {
    write('resolved', [...new Set([...store.resolvedStudy(), query])])
  },
}
