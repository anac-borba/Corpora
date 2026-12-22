import { describe, expect, it } from 'vitest'
import { guides } from '../data/guides'
import { confidence, SearchIndex } from './search'
import { normalize, queryTerms, stem, tokenize } from './text'

const index = new SearchIndex(guides)

describe('texto', () => {
  it('normaliza acento e caixa', () => {
    expect(normalize('Sincronização NÃO')).toBe('sincronizacao nao')
  })
  it('faz stemming de plural e -ções', () => {
    expect(stem('notas')).toBe('nota')
    expect(stem('configuracoes')).toBe('configuracao')
  })
  it('junta check-in/check-out e tira palavras vazias', () => {
    expect(tokenize('não consigo fazer o check-out')).toEqual(['checkout'])
  })
  it('expande sinônimos do domínio', () => {
    expect(queryTerms('robô')).toEqual(expect.arrayContaining(['robo', 'bot', 'chatbot']))
  })
})

describe('busca', () => {
  it('acha o guia certo pela mensagem do cliente', () => {
    expect(index.search('Rejeição: Duplicidade de NF-e')[0].guide.id).toBe('nfe-duplicidade')
    expect(index.search('o app não deixa abrir outra OS')[0].guide.id).toBe('app-tarefa-em-andamento')
  })
  it('usa sinônimos: "robô" encontra o guia de chatbot', () => {
    expect(index.search('robô respondendo sem parar')[0].guide.id).toBe('chat-bot-loop')
  })
  it('explica quais termos bateram', () => {
    expect(index.search('boleto vencido com juros')[0].matched).toEqual(expect.arrayContaining(['boleto', 'juro']))
  })
  it('retorna vazio para pergunta sem termos úteis', () => {
    expect(index.search('o que é isso?')).toEqual([])
  })
  it('respeita o limite', () => {
    expect(index.search('nota', 2)).toHaveLength(2)
  })
})

describe('confiança', () => {
  it('é alta quando a pergunta bate bem num guia', () => {
    const q = 'boleto vencido saiu com juros e multa'
    expect(confidence(q, index.search(q))).toBeGreaterThan(0.6)
  })
  it('é zero sem resultados', () => {
    expect(confidence('xyz', [])).toBe(0)
  })
})
