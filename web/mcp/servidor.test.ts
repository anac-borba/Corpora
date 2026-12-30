// @vitest-environment node
import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { afterEach, describe, expect, it } from 'vitest'
import { guides } from '../src/data/guides'
import { criarServidor, fonte } from './servidor'

const pasta = mkdtempSync(join(tmpdir(), 'corpora-'))
const arquivo = join(pasta, 'guias.json')
const exportado = (guides: unknown[]) => JSON.stringify({ format: 'corpora-guias', version: 1, guides })
const abertos: Client[] = []
afterEach(async () => { for (const c of abertos.splice(0)) await c.close() })
process.on('exit', () => rmSync(pasta, { recursive: true, force: true }))

async function ligar(caminho?: string) {
  const [a, b] = InMemoryTransport.createLinkedPair(), cliente = new Client({ name: 'teste', version: '1' })
  await criarServidor(fonte(caminho), '0').connect(b)
  await cliente.connect(a)
  abertos.push(cliente)
  const chamar = async (name: string, args: Record<string, unknown>) => {
    const r = await cliente.callTool({ name, arguments: args }) as { content: { text: string }[]; isError?: boolean }
    return { texto: r.content[0].text, erro: !!r.isError }
  }
  return { cliente, chamar }
}

describe('conexão por MCP', () => {
  it('só oferece ferramentas de leitura', async () => {
    const { cliente } = await ligar()
    const { tools } = await cliente.listTools()
    expect(tools.map((t) => t.name).sort()).toEqual(['buscar_guias', 'ler_guia', 'listar_guias'])
    expect(tools.every((t) => t.annotations?.readOnlyHint)).toBe(true)
  })

  it('busca com as palavras do cliente e lê o guia inteiro', async () => {
    const { chamar } = await ligar()
    const busca = await chamar('buscar_guias', { pergunta: 'erro 773 vendendo ração para outro estado' })
    expect(busca.texto).toMatch(/^Guias encontrados/)
    expect(busca.texto.indexOf('nfe-cfop-773')).toBeLessThan(200)
    expect((await chamar('ler_guia', { id: 'nfe-cfop-773' })).texto).toContain('## Como resolver')
  })

  it('diz quando nenhum guia cobre a pergunta, e quando o id não existe', async () => {
    const { chamar } = await ligar()
    expect((await chamar('buscar_guias', { pergunta: 'xyzzy plugh' })).texto).toBe('Nenhum guia fala sobre isso.')
    expect(await chamar('ler_guia', { id: '../../etc/passwd' })).toMatchObject({ erro: true })
    expect((await chamar('buscar_guias', { pergunta: '' })).erro).toBe(true)
  })

  it('lista por área e oferece os guias como recursos', async () => {
    const { cliente, chamar } = await ligar()
    expect((await chamar('listar_guias', { area: 'nf' })).texto).not.toContain('age-')
    const { resources } = await cliente.listResources()
    expect(resources).toHaveLength(guides.length)
    const lido = await cliente.readResource({ uri: resources[0].uri })
    expect((lido.contents[0] as { text: string }).text).toContain(guides[0].title)
  })

  it('usa o arquivo exportado, ignora guia inválido e percebe a mudança', async () => {
    const um = { ...guides[0], id: 'meu-guia', title: 'Impressora de etiquetas' }
    writeFileSync(arquivo, exportado([um, { id: 'ruim' }]))
    const { chamar } = await ligar(arquivo)
    expect((await chamar('listar_guias', {})).texto.split('\n').filter((l) => l.startsWith('- '))).toHaveLength(1)
    writeFileSync(arquivo, exportado([um, { ...um, id: 'outro', title: 'Balança do balcão' }]))
    utimesSync(arquivo, new Date(), new Date(Date.now() + 5000))
    expect((await chamar('buscar_guias', { pergunta: 'a balança parou' })).texto).toContain('outro')
  })

  it('recusa um arquivo sem nenhum guia', () => {
    writeFileSync(join(pasta, 'vazio.json'), exportado([]))
    expect(() => fonte(join(pasta, 'vazio.json'))()).toThrow(/Nenhum guia válido/)
  })
})
