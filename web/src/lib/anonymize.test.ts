import { describe, expect, it } from 'vitest'
import { anonymize } from './anonymize'

describe('anonymize', () => {
  it('remove CNPJ, CPF, e-mail e telefone', () => {
    const { text, removed } = anonymize(
      'CNPJ 12.345.678/0001-90, CPF 123.456.789-09, joao@empresa.com, (62) 99999-1234',
    )
    expect(text).toBe('CNPJ [CNPJ], CPF [CPF], [e-mail], [telefone]')
    expect(removed).toEqual({ cnpj: 1, cpf: 1, email: 1, telefone: 1 })
  })
  it('nunca deixa passar senha', () => {
    expect(anonymize('minha senha: Abc@123 não funciona').text).toBe('minha senha [removida] não funciona')
  })
  it('remove chave de acesso de nota', () => {
    expect(anonymize('chave 52261211111111000111550010000001231000000017').text).toBe('chave [chave de acesso]')
  })
  it('não mexe em texto sem dados pessoais', () => {
    const t = 'A nota 1234 foi recusada'
    expect(anonymize(t)).toEqual({ text: t, removed: {} })
  })
})
