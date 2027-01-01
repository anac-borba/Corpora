import { expect, it } from 'vitest'
import { guides } from '../data/guides'
import { localAnswer } from './ai'
import { computeMetrics } from './metrics'
import { certeza, sabeResponder, sinais } from './sabe'
import { SearchIndex } from './search'

const index = new SearchIndex(guides)
const sabe = (q: string) => sabeResponder(sinais(q, index.search(q), index))

it('responde o que está nos guias e recusa o que não está', () => {
  for (const q of ['Rejeição: duplicidade de NF-e com diferença na chave de acesso', 'Nosso robô não responde quem escreve fora do horário', 'Não deixa vender o remédio porque o lote está vencido']) expect(sabe(q), q).toBe(true)
  for (const q of ['previsão do tempo para amanhã em goiânia', 'como configuro o e-mail de aniversário dos pets', 'xyz', '']) expect(sabe(q), q).toBe(false)
})

it('uma palavra que nenhum guia tem pesa contra', () => {
  const id = index.search('lote vencido')[0].guide.id
  expect(index.cobertura('lote vencido', id)).toBe(1)
  expect(index.cobertura('lote vencido helicóptero', id)).toBeLessThan(0.75)
  expect(index.cobertura('lote vencido', 'não existe')).toBe(0)
})

it('palavra comum no meio do texto de um guia não basta, sem nenhuma do título ou das palavras-chave', () => {
  for (const q of ['como começo a correr sem me machucar', 'que hora o sol nasce amanhã']) expect(sabe(q), q).toBe(false)
})

it('na híbrida, palavras e sentido somam', () => {
  const limites = { cobertura: 0.3, talvez: 0.6, hibrida: { cobertura: 0.4, destaque: 0.1, talvez: 0.6 } }
  expect(sabeResponder({ cobertura: 0.2, destaque: 0.05 }, limites)).toBe(true)
  expect(sabeResponder({ cobertura: 0.2, destaque: 0.02 }, limites)).toBe(false)
  expect(sabeResponder({ cobertura: 0.2, destaque: -1 }, limites)).toBe(false)
})

it('quando não sabe, mostra o parecido sem os passos e manda estudar', () => {
  const q = 'o microchip do animal não está sendo aceito no cadastro', a = localAnswer(q, index.search(q), 'bm25', 'nao')
  expect(a.naoSei).toBe(true)
  expect(a.text).toMatch(/não respondem/)
  expect(a.text).not.toMatch(/^1\./m)
  const m = computeMetrics([{ type: 'ask', at: new Date().toISOString(), query: q, confidence: 0.9, semGuia: true }], guides, 0.45, [])
  expect(m.lowConfidence[0].reason).toBe('sem guia')
})

it('no meio-termo, mostra os passos e pede para conferir', () => {
  expect(certeza({ cobertura: 0.25 }, { cobertura: 0.3, talvez: 0.6, hibrida: { cobertura: 0.3, destaque: 0.2, talvez: 0.6 } })).toBe('talvez')
  const q = 'lote vencido', a = localAnswer(q, index.search(q), 'bm25', 'talvez')
  expect(a.talvez).toBe(true)
  expect(a.naoSei).toBeUndefined()
  expect(a.text).toMatch(/^Parece ser isto, mas confira/)
  expect(a.text).toMatch(/^1\. /m)
  expect(a.confidence).toBeLessThan(0.45)
})

it('a fala do cliente leva ao guia, mesmo sem nenhuma palavra do título', () => {
  expect(index.search('a maquininha passou duas vezes')[0].guide.id).toBe('fin-estorno-cartao')
})

it('só com palavras, uma em comum entre várias não basta para afirmar', () => {
  for (const q of ['me conta uma piada', 'como imprimo a carteirinha de vacinação']) expect(certeza(sinais(q, index.search(q), index)), q).not.toBe('sim')
  expect(certeza({ cobertura: 0.9, umaSo: true })).toBe('talvez')
  expect(certeza({ cobertura: 0.9, umaSo: true, destaque: 0 })).toBe('sim')
  expect(index.emComum('lote vencido', index.search('lote vencido')[0].guide.id).umaSo).toBe(false)
})
