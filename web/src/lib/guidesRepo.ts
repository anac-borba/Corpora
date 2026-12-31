import { categories, guides as seed } from '../data/guides'
import type { Guide } from '../types'
import { diaLocal } from './metrics'
import { GuideSchema, validItems } from './schema'

interface Overlay {
  saved: Record<string, Guide>
  deleted: string[]
  /** Quando cada guia mudou neste aparelho, inclusive os apagados. */
  quando: Record<string, string>
}

const KEY = 'corpora.guides'
const ImportSchema = GuideSchema.omit({ updatedAt: true }).extend({ id: GuideSchema.shape.id.optional().catch(undefined), keywords: GuideSchema.shape.keywords.nullish().transform((k) => k ?? []) })

function readOverlay(): Overlay {
  try {
    const raw = localStorage.getItem(KEY)
    const o = raw ? (JSON.parse(raw) as { saved?: unknown; deleted?: unknown; quando?: unknown }) : {}
    const saved = validItems(GuideSchema, Object.values((o.saved as object) ?? {})) as Guide[]
    const deleted = Array.isArray(o.deleted) ? o.deleted.filter((d): d is string => typeof d === 'string') : []
    const quando = Object.fromEntries(Object.entries((o.quando as object) ?? {}).filter(([, v]) => typeof v === 'string')) as Record<string, string>
    return { saved: Object.fromEntries(saved.map((g) => [g.id, g])), deleted, quando }
  } catch {
    return { saved: {}, deleted: [], quando: {} }
  }
}

function writeOverlay(o: Overlay) {
  try {
    localStorage.setItem(KEY, JSON.stringify(o))
  } catch {
    throw new Error('Não consegui salvar: acabou o espaço deste navegador. Exporte os guias e apague os que não usa.')
  }
}

export function listGuides(): Guide[] {
  const o = readOverlay()
  const merged = new Map(seed.map((g) => [g.id, g]))
  for (const g of Object.values(o.saved)) merged.set(g.id, g)
  return [...merged.values()].filter((g) => !o.deleted.includes(g.id))
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60)
}

export function validateGuide(g: Partial<Guide>): string[] {
  const errors: string[] = []
  if (!g.title?.trim()) errors.push('Dê um título ao guia.')
  else if (g.title.trim().length > 160) errors.push('O título passa de 160 letras.')
  if (!g.summary?.trim()) errors.push('Escreva um resumo de uma ou duas frases.')
  else if (g.summary.trim().length > 600) errors.push('O resumo passa de 600 letras.')
  if (!g.body?.trim()) errors.push('O guia precisa de conteúdo.')
  else if (g.body.trim().length > 20000) errors.push('O conteúdo passa de 20 mil letras: divida em dois guias.')
  if ((g.keywords?.length ?? 0) > 40 || g.keywords?.some((k) => k.length > 60)) errors.push('Use até 40 palavras-chave, com até 60 letras cada.')
  if ((g.falas?.length ?? 0) > 20 || g.falas?.some((k) => k.length > 160)) errors.push('Use até 20 falas de cliente, com até 160 letras cada.')
  if (!categories.some((c) => c.id === g.category)) errors.push('Escolha uma área.')
  return errors
}

type Entrada = Omit<Guide, 'id' | 'updatedAt'> & { id?: string }

export function saveGuide(input: Entrada): Guide {
  return saveGuides([input])[0]
}

function saveGuides(inputs: Entrada[]): Guide[] {
  const o = readOverlay()
  const existing = new Set([...seed.map((g) => g.id).filter((id) => !o.deleted.includes(id)), ...Object.keys(o.saved)])
  const today = diaLocal(new Date())
  const guides = inputs.map((input) => {
    let id = (input.id && /^[a-z0-9-]{1,80}$/.test(input.id) ? input.id : '') || slugify(input.title) || `guia-${Date.now()}`
    if (!input.id) {
      const base = id
      for (let i = 2; existing.has(id); i++) id = `${base}-${i}`
    }
    existing.add(id)
    return GuideSchema.parse({ ...input, id, updatedAt: today }) as Guide
  })
  const agora = new Date().toISOString()
  for (const g of guides) { o.saved[g.id] = g; o.quando[g.id] = agora }
  const ids = new Set(guides.map((g) => g.id))
  o.deleted = o.deleted.filter((d) => !ids.has(d))
  writeOverlay(o)
  return guides
}

export function deleteGuide(id: string) {
  const o = readOverlay()
  delete o.saved[id]
  o.quando[id] = new Date().toISOString()
  if (seed.some((g) => g.id === id)) o.deleted = [...new Set([...o.deleted, id])]
  writeOverlay(o)
}

/** Voltar aos guias de exemplo também é uma mudança, e chega aos outros aparelhos. */
export function resetGuides() {
  const o = readOverlay(), agora = new Date().toISOString()
  const quando = Object.fromEntries([...Object.keys(o.quando), ...Object.keys(o.saved), ...o.deleted].map((id) => [id, agora]))
  writeOverlay({ saved: {}, deleted: [], quando })
}

export function retratoDosGuias(): Record<string, { quando: string; guia: Guide | null }> {
  const o = readOverlay(), original = new Map(seed.map((g) => [g.id, g]))
  const ids = new Set([...Object.keys(o.saved), ...o.deleted, ...Object.keys(o.quando)])
  return Object.fromEntries([...ids].map((id) => {
    const guia = o.deleted.includes(id) ? null : (o.saved[id] ?? original.get(id) ?? null)
    return [id, { quando: o.quando[id] ?? guia?.updatedAt ?? '', guia }]
  }))
}
export function aplicarGuias(r: Record<string, { quando: string; guia: Guide | null }>) {
  const o: Overlay = { saved: {}, deleted: [], quando: {} }, original = new Map(seed.map((g) => [g.id, JSON.stringify(g)]))
  for (const [id, { quando, guia }] of Object.entries(r)) {
    o.quando[id] = quando
    if (!guia) { if (original.has(id)) o.deleted.push(id) } else if (original.get(id) !== JSON.stringify(guia)) o.saved[id] = guia
  }
  writeOverlay(o)
}

export function exportGuides(): string {
  return JSON.stringify({ format: 'corpora-guias', version: 1, guides: listGuides() }, null, 2)
}

const conteudo = (g: Pick<Guide, 'title' | 'body'>) => `${g.title.trim()}\n${g.body.trim()}`

/**
 * Importa um arquivo exportado pelo Corpora. Diz quantos guias entraram, quantos ficaram de fora por estarem incompletos
 * e quantos vinham repetidos no arquivo. Um guia sem id que já existe com o mesmo texto é atualizado, e não copiado.
 */
export function importGuides(text: string): { importados: number; ignorados: number; repetidos: number } {
  let data: { format?: string; guides?: (Partial<Guide> | null)[] }
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('O arquivo não é um JSON válido.')
  }
  if (!['corpora-guias', 'vellum-guias', 'sabi-guias'].includes(data?.format ?? '') || !Array.isArray(data.guides)) throw new Error('Arquivo não é uma exportação do Corpora.')
  if (data.guides.length > 2000) throw new Error('Arquivo grande demais (máximo de 2000 guias).')
  const existentes = new Map(listGuides().map((g) => [conteudo(g), g.id]))
  const lidos = data.guides.flatMap((g): Entrada[] => {
    const r = ImportSchema.safeParse(g)
    if (!r.success) return []
    const guia = r.data as Entrada
    return [{ ...guia, id: guia.id ?? existentes.get(conteudo(guia)) }]
  })
  const entradas = [...new Map(lidos.map((g) => [g.id ?? conteudo(g), g])).values()]
  if (entradas.length) saveGuides(entradas)
  return { importados: entradas.length, ignorados: data.guides.length - lidos.length, repetidos: lidos.length - entradas.length }
}
