import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Home } from '../components/views'
import { Editor } from '../components/editor'
import { guides } from '../data/guides'
import { answer } from './ai'
import { anonymize } from './anonymize'
import { importGuides, listGuides, saveGuide, validateGuide } from './guidesRepo'
import { computeMetrics } from './metrics'
import { migrateStorage } from './schema'
import { SearchIndex } from './search'
import { hybridSearch } from './semantic'
import { DEFAULT_SETTINGS, store } from './store'

const base = { title: 'Guia de teste', category: 'app' as const, summary: 'Resumo.', body: 'Corpo.', keywords: ['x'] }
const gemini = { ...DEFAULT_SETTINGS, provider: 'gemini' as const, geminiKey: 'x' }
const index = new SearchIndex(guides)

beforeEach(() => localStorage.clear())
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('anonimização', () => {
  const vaza = (texto: string, segredo: RegExp) => expect(anonymize(texto).text, texto).not.toMatch(segredo)

  it.each([
    'liga no (62) 9 9999-1234', 'liga no 62 9 9999 1234', 'meu zap 99999-1234', '+55 62 99999-1234', '+55 (62) 9 9999-1234', 'tel 3221-1234', '0800 123 1234', '062 99999-1234',
  ])('telefone: %s', (t) => vaza(t, /\d{4}/))
  it.each(['cpf 123 456 789 09', 'cpf 123.456.789 - 09', 'cpf 12345678909'])('CPF: %s', (t) => vaza(t, /\d{2}/))
  it.each(['12 345 678 0001 90', '12.ABC.345/01DE-35', '12abc34501de35', '12.345.678 / 0001-90'])('CNPJ, inclusive o novo com letras: %s', (t) => {
    vaza(t, /345|01de/i)
    expect(anonymize(t).removed.cnpj).toBe(1)
  })
  it('chave de acesso escrita em grupos de quatro', () => {
    expect(anonymize('chave 5226 1211 1111 1100 0111 5500 1000 0001 2310 0000 0017 ok').text).toBe('chave [chave de acesso] ok')
  })
  it('cartão de crédito', () => {
    expect(anonymize('cobrou no 4111 1111 1111 1111 duas vezes').text).toBe('cobrou no [cartão] duas vezes')
  })
  it.each([
    'a senha do app é Abc@123', 'senha dele: Abc@123', 'senha provisória Abc@123', 'senha = Abc@123', 'SENHA:Abc@123', 'login joao senha Abc@123', 'a senha que ela usa é Abc@123', 'usuário e senha: joao / Abc@123', 'minha senha é "Abc@123"',
  ])('senha: %s', (t) => vaza(t, /Abc@123/))
  it.each(['esqueci a senha', 'a senha não funciona', 'como trocar a senha do usuário?', 'A nota 1234 foi recusada', 'erro 10061 em 25/12/2026 14:30', 'versão 3.12.45', 'pedido 2026-0012', 'paguei 1.234.567,89 na OS 123456'])('não mexe em: %s', (t) =>
    expect(anonymize(t)).toEqual({ text: t, removed: {} }))
})

describe('guias', () => {
  it('avisa o que passa do limite em vez de salvar e perder', () => {
    for (const ruim of [{ ...base, body: 'a'.repeat(20001) }, { ...base, title: 'a'.repeat(161) }, { ...base, summary: 'a'.repeat(601) }, { ...base, keywords: Array(41).fill('a') }, { ...base, keywords: ['a'.repeat(61)] }])
      expect(validateGuide(ruim)).toHaveLength(1)
    expect(() => saveGuide({ ...base, body: 'a'.repeat(20001) })).toThrow()
  })
  it('todo guia aceito continua lá depois de salvar outro', () => {
    const a = saveGuide({ ...base, body: 'a'.repeat(20000) })
    const b = saveGuide(base)
    expect(listGuides().map((g) => g.id)).toEqual(expect.arrayContaining([a.id, b.id]))
  })
  it('sem espaço no navegador, o editor avisa e mantém o texto', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('cheio', 'QuotaExceededError')
    })
    const salvo = vi.fn()
    render(<Editor onSaved={salvo} />)
    fireEvent.change(screen.getByLabelText('Título'), { target: { value: 'Meu guia' } })
    fireEvent.change(screen.getByLabelText('Resumo'), { target: { value: 'Resumo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    expect(salvo).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/espaço/)
    expect(screen.getByLabelText('Título')).toHaveValue('Meu guia')
  })
  it('importar 1500 guias é rápido e diz quantos ficaram de fora', () => {
    const muitos = Array.from({ length: 1500 }, (_, i) => ({ ...base, id: `g-${i}`, body: 'texto '.repeat(100) }))
    const t = performance.now()
    const r = importGuides(JSON.stringify({ format: 'corpora-guias', guides: [...muitos, { title: 'incompleto' }, null] }))
    expect(performance.now() - t).toBeLessThan(2000)
    expect(r).toEqual({ importados: 1500, ignorados: 2, repetidos: 0 })
  })
})

describe('busca semântica com guias alterados', () => {
  it('ignora o vetor de um guia apagado', () => {
    const restantes = guides.slice(1)
    const hits = hybridSearch('xyz', [1, 0], new SearchIndex(restantes), restantes, { model: 'm', vectors: { [guides[0].id]: [1, 0], [guides[1].id]: [0.9, 0.1] } })
    expect(hits.length).toBeGreaterThan(0)
    expect(hits.every((h) => h.guide)).toBe(true)
  })
})

describe('Gemini', () => {
  const responder = (partes: object[]) => vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ candidates: [{ content: { parts: partes } }] }) }))

  it('troca o modelo que o Google desligou, mesmo em configurações salvas', () => {
    expect(DEFAULT_SETTINGS.geminiModel).not.toMatch(/gemini-[12]\./)
    localStorage.setItem('corpora.settings', JSON.stringify({ geminiModel: 'gemini-2.0-flash' }))
    expect(store.settings().geminiModel).toBe(DEFAULT_SETTINGS.geminiModel)
  })
  it('resposta vazia cai para a local e diz por quê', async () => {
    responder([])
    const a = await answer('boleto vencido', index, gemini, { guides })
    expect(a.provider).toBe('local')
    expect(a.text).not.toBe('')
    expect(a.aviso).toMatch(/Gemini/)
  })
  it('não mostra o raciocínio interno do modelo', async () => {
    responder([{ text: 'pensando…', thought: true }, { text: 'Resposta' }])
    expect((await answer('boleto vencido', index, gemini, { guides })).text).toBe('Resposta')
  })
  it('chave recusada aparece no aviso', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 403 }))
    expect((await answer('boleto vencido', index, gemini, { guides })).aviso).toMatch(/chave/)
  })
  it('desiste depois de um tempo sem resposta', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('fetch', vi.fn((_: string, o: RequestInit) => new Promise((_ok, falha) => o.signal?.addEventListener('abort', () => falha(new DOMException('tempo', 'AbortError'))))))
    const p = answer('boleto vencido', index, gemini, { guides })
    await vi.advanceTimersByTimeAsync(60_000)
    expect((await p).aviso).toMatch(/demorou/)
  })
})

describe('uso', () => {
  it('perguntas guardadas antes desta versão são anonimizadas de novo', () => {
    localStorage.setItem('corpora.version', '2')
    localStorage.setItem('corpora.events', JSON.stringify([{ type: 'ask', at: '2026-12-01T10:00:00Z', query: 'liga no (62) 9 9999-1234' }]))
    localStorage.setItem('corpora.resolved', JSON.stringify(['liga no (62) 9 9999-1234']))
    migrateStorage()
    expect(store.events()[0].query).toBe('liga no [telefone]')
    expect(store.resolvedStudy()).toEqual(['liga no [telefone]'])
  })
  it('mensagem longa também entra nas métricas', () => {
    store.log({ type: 'ask', query: 'a'.repeat(5000), confidence: 0.1 })
    expect(store.events()).toHaveLength(1)
  })
  it('pergunta feita à noite conta no dia local', () => {
    const noite = new Date(2026, 11, 24, 23, 30)
    const m = computeMetrics([{ type: 'ask', at: noite.toISOString(), query: 'x', confidence: 1 }], guides, 0.4, [])
    expect(m.perDay).toEqual([{ day: '2026-12-24', count: 1 }])
  })
  it('se a resposta falhar, a tela avisa e aceita outra pergunta', async () => {
    const quebrado = { search: () => { throw new Error('quebrou') } } as unknown as SearchIndex
    render(<Home index={quebrado} settings={DEFAULT_SETTINGS} guides={guides} />)
    fireEvent.change(screen.getByLabelText('Pergunta'), { target: { value: 'oi' } })
    fireEvent.click(screen.getByLabelText('Enviar'))
    await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument())
    expect(screen.getByLabelText('Pergunta')).toHaveValue('oi')
    expect(screen.getByLabelText('Enviar')).toBeEnabled()
  })
})

describe('dados repetidos ou nulos', () => {
  const pacote = (guides: unknown[]) => JSON.stringify({ format: 'corpora-guias', guides })

  it('importar o mesmo arquivo duas vezes não copia os guias', () => {
    const antes = listGuides().length
    importGuides(pacote([base]))
    importGuides(pacote([base]))
    expect(listGuides()).toHaveLength(antes + 1)
  })

  it('guia repetido no arquivo entra uma vez, e a tela sabe quantos eram', () => {
    expect(importGuides(pacote([base, base, { ...base, id: 'outro' }, { ...base, id: 'outro', title: 'Outro' }]))).toEqual({ importados: 2, ignorados: 0, repetidos: 2 })
  })

  it('palavras-chave nulas não deixam o guia de fora', () => {
    expect(importGuides(pacote([{ ...base, keywords: null }])).importados).toBe(1)
  })

  it('pergunta guardada com data inválida não cria um dia sem nome', () => {
    localStorage.setItem('corpora.events', JSON.stringify([null, { type: 'ask', at: 'ontem', query: 'x' }, { type: 'ask', at: '2026-12-01T12:00:00Z', query: 'y' }]))
    expect(computeMetrics(store.events(), listGuides(), 0.4, []).perDay).toEqual([{ day: '2026-12-01', count: 1 }])
  })
})
