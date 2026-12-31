import { beforeEach, expect, it } from 'vitest'
import type { Guide } from '../types'
import { baixar, receber, retrato } from './aparelhos'
import { deleteGuide, listGuides, resetGuides, saveGuide } from './guidesRepo'
import { chaveDaSenha, cifrar, decifrar, juntar, type Retrato } from './sincronia'
import { store } from './store'

const guia = (id: string, title: string): Guide => ({ id, title, category: 'app', summary: 'r', body: 'c', keywords: [], updatedAt: '2026-12-30' })
const sorteado = (semente: number): Retrato => {
  let s = semente * 7919 + 1
  const sorte = (n: number) => (s = (s * 48271) % 2147483647) % n
  const r: Retrato = { guias: {}, notas: {}, resolvidas: [], eventos: [] }
  for (let i = 0; i < 12; i++) {
    const id = `g${sorte(5)}`, quando = `2026-12-${10 + sorte(4)}T00:00:00Z`
    r.guias[id] = { quando, guia: sorte(4) ? guia(id, `título ${sorte(9)}`) : null }
    r.notas[`g${sorte(5)}`] = { quando, texto: `n${sorte(9)}` }
    r.resolvidas.push(`p${sorte(6)}`)
    r.eventos.push({ type: 'ask', at: quando, query: `p${sorte(6)}` })
  }
  return r
}
const outroAparelho = () => localStorage.clear()

beforeEach(() => localStorage.clear())

it('juntar dá o mesmo resultado em qualquer ordem e quantas vezes for', () => {
  for (let i = 0; i < 200; i++) {
    const [a, b, c] = [sorteado(i), sorteado(i + 1000), sorteado(i + 2000)]
    expect(juntar(a, b)).toEqual(juntar(b, a))
    expect(juntar(juntar(a, b), c)).toEqual(juntar(a, juntar(b, c)))
    expect(juntar(juntar(a, b), b)).toEqual(juntar(a, b))
  }
})

it('a senha errada e um arquivo mexido são recusados', async () => {
  const certa = await chaveDaSenha('uma senha comprida', undefined, 1000), texto = await cifrar(sorteado(1), certa)
  expect(texto).not.toContain('título')
  expect(await decifrar(texto, certa)).toEqual(JSON.parse(JSON.stringify(sorteado(1))))
  await expect(decifrar(texto, await chaveDaSenha('outra senha comprida', certa.sal, 1000))).rejects.toThrow('senha')
  const e = JSON.parse(texto)
  await expect(decifrar(JSON.stringify({ ...e, dados: `AAAA${e.dados.slice(4)}` }), certa)).rejects.toThrow('alterado')
  await expect(decifrar('{"format":"outro"}', certa)).rejects.toThrow('não é do Corpora')
})

it('guias, notas, apagados e perguntas passam de um aparelho para outro', async () => {
  const total = listGuides().length, senha = 'senha dos dois aparelhos'
  const novo = saveGuide({ title: 'Guia do primeiro', category: 'app', summary: 'r', body: 'c', keywords: [] })
  deleteGuide('est-lote-vencido')
  store.saveNote('app-notificacoes', 'ver bateria')
  store.log({ type: 'ask', query: 'pergunta um', confidence: 0.2 })
  store.saveSettings({ ...store.settings(), geminiKey: 'segredo-do-gemini' })
  const arquivo = await baixar(senha)
  expect(JSON.stringify(retrato())).not.toContain('segredo-do-gemini')

  outroAparelho()
  saveGuide({ title: 'Guia do segundo', category: 'app', summary: 'r', body: 'c', keywords: [] })
  store.log({ type: 'ask', query: 'pergunta dois', confidence: 0.9 })
  await receber(arquivo, senha)
  const ids = listGuides().map((g) => g.id)
  expect(ids).toHaveLength(total + 1)
  expect(ids).toEqual(expect.arrayContaining([novo.id, 'guia-do-segundo']))
  expect(ids).not.toContain('est-lote-vencido')
  expect(store.notes()['app-notificacoes']).toBe('ver bateria')
  expect(store.events().map((e) => e.query).sort()).toEqual(['pergunta dois', 'pergunta um'])
})

it('a mudança mais nova vence, e voltar aos exemplos também chega ao outro lado', async () => {
  const senha = 'senha dos dois aparelhos', total = listGuides().length
  const { id } = saveGuide({ title: 'Meu guia', category: 'app', summary: 'r', body: 'c', keywords: [] })
  const antes = await baixar(senha)
  await new Promise((r) => setTimeout(r, 5))
  resetGuides()
  await receber(antes, senha)
  expect(listGuides()).toHaveLength(total)
  expect(listGuides().some((g) => g.id === id)).toBe(false)
})
