import { afterEach, describe, expect, it, vi } from 'vitest'
import { guides } from '../data/guides'
import { answer, hitsConfidence, localAnswer } from './ai'
import { draftReply } from './draft'
import { SearchIndex } from './search'
import { DEFAULT_SETTINGS, store } from './store'

const index = new SearchIndex(guides)
const ctx = { guides }

afterEach(() => vi.unstubAllGlobals())

describe('respostas', () => {
  it('resposta local traz resumo, passos e fontes', () => {
    const q = 'boleto vencido com juros'
    const a = localAnswer(q, index.search(q))
    expect(a.text).toContain('Boleto vencido sai com juros e multa')
    expect(a.text).toMatch(/1\. /)
    expect(a.sources[0].guide.id).toBe('fin-boleto-juros')
    expect(a.mode).toBe('bm25')
  })
  it('sem guia, diz que não sabe', () => {
    const a = localAnswer('xyz', [])
    expect(a.confidence).toBe(0)
    expect(a.text).toMatch(/Não encontrei/)
  })
  it('avisa quando a confiança é baixa', () => {
    const q = 'senha nota estoque robô'
    expect(localAnswer(q, index.search(q)).text).toMatch(/Parece ser isto, mas confira/)
  })
  it('confiança usa a similaridade semântica quando existe', () => {
    const hits = index.search('exame pesado').map((h) => ({ ...h, semantic: 0.95 }))
    expect(hitsConfidence('exame pesado', hits)).toBe(1)
  })
  it('se o Gemini falhar, cai para a resposta local', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 429 }))
    const a = await answer('boleto vencido', index, { ...DEFAULT_SETTINGS, provider: 'gemini', geminiKey: 'x' }, ctx)
    expect(a.provider).toBe('local')
  })
  it('usa o texto do Gemini quando ele responde', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Resposta da IA' }] } }] }) }),
    )
    const a = await answer('boleto vencido', index, { ...DEFAULT_SETTINGS, provider: 'gemini', geminiKey: 'x' }, ctx)
    expect(a).toMatchObject({ provider: 'gemini', text: 'Resposta da IA' })
    const body = JSON.parse((fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1].body)
    expect(JSON.stringify(body)).toContain('fin-boleto-juros')
  })
  it('busca semântica sem os vetores segue com BM25', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false }))
    const a = await answer('boleto vencido', index, { ...DEFAULT_SETTINGS, semantic: true }, ctx)
    expect(a.mode).toBe('bm25')
  })
  it('rascunho usa o Gemini e cai para o modelo se ele falhar', async () => {
    const g = guides[0]
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    expect(await draftReply('oi', g, { ...DEFAULT_SETTINGS, provider: 'gemini', geminiKey: 'x' })).toMatch(/^Oi!/)
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: 'Olá da IA' }] } }] }) }),
    )
    expect(await draftReply('oi', g, { ...DEFAULT_SETTINGS, provider: 'gemini', geminiKey: 'x' })).toBe('Olá da IA')
  })
})

describe('armazenamento local', () => {
  it('guarda configurações, eventos e observações', () => {
    localStorage.clear()
    store.saveSettings({ ...DEFAULT_SETTINGS, theme: 'dark' })
    expect(store.settings().theme).toBe('dark')
    store.log({ type: 'ask', query: 'x', confidence: 0.5 })
    expect(store.events()).toHaveLength(1)
    store.saveNote('g1', 'nota')
    expect(store.notes()).toEqual({ g1: 'nota' })
    store.resolveStudy('x')
    expect(store.resolvedStudy()).toEqual(['x'])
  })
  it('não quebra com dado corrompido', () => {
    localStorage.setItem('corpora.events', '{quebrado')
    expect(store.events()).toEqual([])
  })
})
