import { readFileSync, statSync } from 'node:fs'
import { McpServer, ResourceTemplate } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import { categories, guides as exemplos } from '../src/data/guides'
import { GuideSchema, validItems } from '../src/lib/schema'
import { sabeResponder, sinais } from '../src/lib/sabe'
import { SearchIndex } from '../src/lib/search'
import type { Guide } from '../src/types'

const nomes = new Map(categories.map((c) => [c.id, c.name]))
const texto = (t: string, isError = false) => ({ content: [{ type: 'text' as const, text: t }], ...(isError && { isError }) })
const linha = (g: Guide) => `- ${g.title} (id: ${g.id}, área: ${nomes.get(g.category)})\n  ${g.summary}`
const inteiro = (g: Guide) => `# ${g.title}\n\nÁrea: ${nomes.get(g.category)}. Atualizado em ${g.updatedAt}.\n\n${g.summary}\n\n${g.body}`

/** Lê os guias exportados pelo Corpora e percebe quando o arquivo muda. Sem arquivo, usa os guias de exemplo. */
export function fonte(arquivo?: string): () => { guias: Guide[]; indice: SearchIndex } {
  let versao = -1
  let atual = { guias: exemplos, indice: new SearchIndex(exemplos) }
  return () => {
    if (!arquivo) return atual
    const { mtimeMs } = statSync(arquivo)
    if (mtimeMs !== versao) {
      const bruto = JSON.parse(readFileSync(arquivo, 'utf8')) as { guides?: unknown }
      const guias = validItems(GuideSchema, Array.isArray(bruto) ? bruto : bruto?.guides) as Guide[]
      if (!guias.length) throw new Error(`Nenhum guia válido em ${arquivo}. Use o arquivo do botão Exportar, na página Guias do Corpora.`)
      atual = { guias, indice: new SearchIndex(guias) }
      versao = mtimeMs
    }
    return atual
  }
}

/** Um servidor que só lê: nenhuma ferramenta muda guia, grava arquivo ou acessa a internet. */
export function criarServidor(ler: ReturnType<typeof fonte>, version: string): McpServer {
  const s = new McpServer({ name: 'corpora', version }, {
    instructions: 'Guias de suporte do Corpora. Busque antes de responder, leia o guia inteiro quando houver procedimento e cite o id dos guias usados. Se nada cobrir a pergunta, diga isso em vez de inventar telas ou caminhos.',
  })
  const soLeitura = { readOnlyHint: true, openWorldHint: false }

  s.registerTool('buscar_guias', {
    title: 'Buscar guias',
    description: 'Procura nos guias de suporte pela pergunta do cliente, com as palavras dele. Devolve os mais próximos, com o resumo e quanto eles cobrem a pergunta.',
    inputSchema: { pergunta: z.string().trim().min(2).max(2000).describe('A pergunta ou o problema, em português'), limite: z.number().int().min(1).max(10).default(4) },
    annotations: soLeitura,
  }, ({ pergunta, limite }) => {
    const { indice } = ler(), achados = indice.search(pergunta, limite)
    if (!achados.length) return texto('Nenhum guia fala sobre isso.')
    return texto(`${!sabeResponder(sinais(pergunta, achados, indice)) ? 'Nenhum guia cobre bem esta pergunta. Os mais próximos' : 'Guias encontrados'}:\n\n${achados.map((h) => linha(h.guide)).join('\n')}`)
  })

  s.registerTool('ler_guia', {
    title: 'Ler um guia',
    description: 'O guia inteiro, com a causa e o passo a passo.',
    inputSchema: { id: z.string().min(1).max(80).describe('O id que veio de buscar_guias ou listar_guias') },
    annotations: soLeitura,
  }, ({ id }) => {
    const g = ler().guias.find((x) => x.id === id)
    return g ? texto(inteiro(g)) : texto(`Não existe guia com o id "${id}". Use buscar_guias para achar o certo.`, true)
  })

  s.registerTool('listar_guias', {
    title: 'Listar guias',
    description: 'Todos os guias, ou só os de uma área.',
    inputSchema: { area: z.enum(categories.map((c) => c.id) as [Guide['category'], ...Guide['category'][]]).optional().describe(categories.map((c) => `${c.id}: ${c.name}`).join('; ')) },
    annotations: soLeitura,
  }, ({ area }) => {
    const lista = ler().guias.filter((g) => !area || g.category === area)
    return texto(lista.length ? lista.map(linha).join('\n') : 'Nenhum guia nesta área.')
  })

  s.registerResource('guia', new ResourceTemplate('corpora://guia/{id}', {
    list: () => ({ resources: ler().guias.map((g) => ({ uri: `corpora://guia/${g.id}`, name: g.title, description: g.summary, mimeType: 'text/markdown' })) }),
  }), { title: 'Guia de suporte', mimeType: 'text/markdown' }, (uri, { id }) => {
    const g = ler().guias.find((x) => x.id === id)
    if (!g) throw new Error(`Não existe guia com o id "${String(id)}".`)
    return { contents: [{ uri: uri.href, mimeType: 'text/markdown', text: inteiro(g) }] }
  })
  return s
}
