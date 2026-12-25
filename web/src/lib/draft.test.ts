import { describe, expect, it } from 'vitest'
import { guides } from '../data/guides'
import { guessName, templateDraft } from './draft'

const guide = guides.find((g) => g.id === 'app-notificacoes')!

describe('rascunho de resposta', () => {
  it('acha o nome de quem escreveu', () => {
    expect(guessName('Boa tarde, aqui é a Maria da empresa X')).toBe('Maria')
    expect(guessName('sou o João')).toBe('João')
    expect(guessName('o app não abre')).toBeUndefined()
  })
  it('monta cumprimento, causa, passos e confirmação', () => {
    const d = templateDraft('Oi, sou a Paula, o app não avisa dos agendamentos', guide)
    expect(d.startsWith('Oi, Paula!')).toBe(true)
    expect(d).toContain('Para resolver:')
    expect(d).toContain('1. Pedir para a pessoa')
    expect(d).toMatch(/deu certinho/)
    expect(d).not.toContain('**')
  })
})
