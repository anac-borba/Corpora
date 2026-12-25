import { beforeEach, describe, expect, it } from 'vitest'
import { deleteGuide, exportGuides, importGuides, listGuides, resetGuides, saveGuide, slugify, validateGuide } from './guidesRepo'

const base = { title: 'Novo guia de teste', category: 'app' as const, summary: 'Resumo.', body: '1. a\n2. b', keywords: ['x'] }

describe('editor de guias', () => {
  beforeEach(() => {
    localStorage.clear()
    resetGuides()
  })
  it('cria com id a partir do título, sem repetir', () => {
    expect(slugify('Ação rápida: NF-e!')).toBe('acao-rapida-nf-e')
    const a = saveGuide(base)
    const b = saveGuide(base)
    expect(a.id).toBe('novo-guia-de-teste')
    expect(b.id).toBe('novo-guia-de-teste-2')
    expect(listGuides().some((g) => g.id === a.id)).toBe(true)
  })
  it('edita e apaga guias de exemplo', () => {
    const n = listGuides().length
    saveGuide({ ...base, id: 'app-exame-pesado', title: 'Editado' })
    expect(listGuides().find((g) => g.id === 'app-exame-pesado')?.title).toBe('Editado')
    deleteGuide('app-exame-pesado')
    expect(listGuides()).toHaveLength(n - 1)
  })
  it('valida campos obrigatórios', () => {
    expect(validateGuide({ ...base, title: ' ' })).toContain('Dê um título ao guia.')
    expect(validateGuide(base)).toEqual([])
  })
  it('exporta e importa', () => {
    saveGuide(base)
    const file = exportGuides()
    resetGuides()
    localStorage.clear()
    expect(importGuides(file).importados).toBeGreaterThan(0)
    expect(listGuides().some((g) => g.id === 'novo-guia-de-teste')).toBe(true)
    expect(() => importGuides('{"a":1}')).toThrow()
  })
})
