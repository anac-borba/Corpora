import { beforeEach, describe, expect, it } from 'vitest'
import { importGuides, listGuides, resetGuides } from './guidesRepo'
import { GuideSchema, migrateStorage, STORAGE_VERSION } from './schema'
import { store } from './store'

beforeEach(() => localStorage.clear())

describe('validação de dados', () => {
  it('configuração inválida volta para o padrão campo a campo', () => {
    localStorage.setItem('corpora.settings', JSON.stringify({ provider: 'hacker', studyThreshold: 9, theme: 'dark' }))
    const s = store.settings()
    expect(s.provider).toBe('local')
    expect(s.studyThreshold).toBe(0.45)
    expect(s.theme).toBe('dark')
  })
  it('evento inválido é descartado sem apagar os válidos', () => {
    localStorage.setItem('corpora.events', JSON.stringify([{ type: 'ask', at: 'x', query: 'ok' }, { type: 'apagar-tudo' }, 42]))
    expect(store.events()).toHaveLength(1)
  })
  it('guia salvo corrompido não aparece e não quebra a lista', () => {
    resetGuides()
    localStorage.setItem('corpora.guides', JSON.stringify({ saved: { x: { id: 'x', title: '' } }, deleted: 'nada' }))
    expect(listGuides().length).toBeGreaterThan(10)
    expect(listGuides().some((g) => g.id === 'x')).toBe(false)
  })
  it('importação recusa arquivo inválido com mensagem clara', () => {
    expect(() => importGuides('não é json')).toThrow('O arquivo não é um JSON válido.')
    expect(() => importGuides(JSON.stringify({ format: 'outro' }))).toThrow('Arquivo não é uma exportação do Corpora.')
  })
  it('id de guia só aceita letras minúsculas, números e hífen', () => {
    expect(GuideSchema.shape.id.safeParse('<script>').success).toBe(false)
  })
  it('traz os dados salvos com o nome antigo (Sabi)', () => {
    localStorage.setItem('sabi.notes', JSON.stringify({ a: 'oi' }))
    migrateStorage()
    expect(localStorage.getItem('sabi.notes')).toBeNull()
    expect(store.notes()).toEqual({ a: 'oi' })
  })
  it('traz os dados salvos com o nome antigo (Vellum)', () => {
    localStorage.setItem('vellum.notes', JSON.stringify({ b: 'ok' }))
    migrateStorage()
    expect(localStorage.getItem('vellum.notes')).toBeNull()
    expect(store.notes()).toEqual({ b: 'ok' })
  })
  it('migra configurações da versão 1', () => {
    localStorage.setItem('corpora.settings', JSON.stringify({ theme: 'light' }))
    migrateStorage()
    expect(JSON.parse(localStorage.getItem('corpora.settings')!)).toEqual({ semantic: false, theme: 'light' })
    expect(localStorage.getItem('corpora.version')).toBe(String(STORAGE_VERSION))
  })
})
