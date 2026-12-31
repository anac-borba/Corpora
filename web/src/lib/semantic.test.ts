import { describe, expect, it } from 'vitest'
import { guides } from '../data/guides'
import { SearchIndex } from './search'
import { cosine, hybridSearch, rrf, type GuideEmbeddings } from './semantic'

describe('busca semântica', () => {
  it('cosseno: iguais = 1, ortogonais = 0', () => {
    expect(cosine([1, 0], [1, 0])).toBeCloseTo(1)
    expect(cosine([1, 0], [0, 1])).toBeCloseTo(0)
  })

  it('RRF premia quem aparece bem nas duas listas', () => {
    const fused = rrf([['a', 'b', 'c'], ['b', 'a', 'd']])
    const order = [...fused.entries()].sort((x, y) => y[1] - x[1]).map(([id]) => id)
    expect(order.slice(0, 2).sort()).toEqual(['a', 'b'])
    expect(order.indexOf('d')).toBeGreaterThan(1)
  })

  it('híbrida sobe o guia que a busca por sentido aponta', () => {
    const vectors: GuideEmbeddings['vectors'] = {}
    for (const g of guides) vectors[g.id] = g.id === 'app-exame-pesado' ? [1, 0] : [0, 1]
    const semFalas = guides.map((g) => ({ ...g, falas: [] })), index = new SearchIndex(semFalas)
    const q = 'foto escura no aparelho da apple'
    expect(index.search(q)[0]?.guide.id).not.toBe('app-exame-pesado')
    const hits = hybridSearch(q, [1, 0], index, semFalas, { model: 'teste', vectors })
    expect(hits[0].guide.id).toBe('app-exame-pesado')
    expect(hits[0].semantic).toBeCloseTo(1)
  })
})
