import { categories, guides as seed } from '../data/guides'
import type { CategoryId, Guide } from '../types'
import { GuideSchema, validItems } from './schema'

// Os guias de exemplo vêm do código; o que a pessoa cria, edita ou apaga fica
// guardado por cima, no navegador. Exportar/importar permite levar a base junto.

interface Overlay {
  saved: Record<string, Guide>
  deleted: string[]
}

const KEY = 'vellum.guides'

function readOverlay(): Overlay {
  try {
    const raw = localStorage.getItem(KEY)
    const o = raw ? (JSON.parse(raw) as { saved?: unknown; deleted?: unknown }) : {}
    const saved = validItems(GuideSchema, Object.values((o.saved as object) ?? {})) as Guide[]
    const deleted = Array.isArray(o.deleted) ? o.deleted.filter((d): d is string => typeof d === 'string') : []
    return { saved: Object.fromEntries(saved.map((g) => [g.id, g])), deleted }
  } catch {
    return { saved: {}, deleted: [] }
  }
}

function writeOverlay(o: Overlay) {
  try {
    localStorage.setItem(KEY, JSON.stringify(o))
  } catch {
    // Sem espaço ou bloqueado: a alteração vale só até recarregar.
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
  if (!g.summary?.trim()) errors.push('Escreva um resumo de uma ou duas frases.')
  if (!g.body?.trim()) errors.push('O guia precisa de conteúdo.')
  if (!categories.some((c) => c.id === g.category)) errors.push('Escolha uma área.')
  return errors
}

export function saveGuide(input: Omit<Guide, 'id' | 'updatedAt'> & { id?: string }): Guide {
  const o = readOverlay()
  const existing = new Set(listGuides().map((g) => g.id))
  let id = (input.id && /^[a-z0-9-]+$/.test(input.id) ? input.id : '') || slugify(input.title) || `guia-${Date.now()}`
  if (!input.id) {
    const base = id
    for (let i = 2; existing.has(id); i++) id = `${base}-${i}`
  }
  const guide: Guide = { ...input, id, updatedAt: new Date().toISOString().slice(0, 10) }
  o.saved[id] = guide
  o.deleted = o.deleted.filter((d) => d !== id)
  writeOverlay(o)
  return guide
}

export function deleteGuide(id: string) {
  const o = readOverlay()
  delete o.saved[id]
  if (seed.some((g) => g.id === id)) o.deleted = [...new Set([...o.deleted, id])]
  writeOverlay(o)
}

export function resetGuides() {
  writeOverlay({ saved: {}, deleted: [] })
}

export function exportGuides(): string {
  return JSON.stringify({ format: 'vellum-guias', version: 1, guides: listGuides() }, null, 2)
}

/** Importa um arquivo exportado pelo Vellum. Retorna quantos guias entraram. */
export function importGuides(text: string): number {
  let data: { format?: string; guides?: Partial<Guide>[] }
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error('O arquivo não é um JSON válido.')
  }
  if (!['vellum-guias', 'sabi-guias'].includes(data?.format ?? '') || !Array.isArray(data.guides)) throw new Error('Arquivo não é uma exportação do Vellum.')
  if (data.guides.length > 2000) throw new Error('Arquivo grande demais (máximo de 2000 guias).')
  let n = 0
  for (const g of data.guides) {
    if (validateGuide(g).length) continue
    if (!GuideSchema.omit({ id: true, updatedAt: true }).safeParse({ ...g, keywords: g.keywords ?? [] }).success) continue
    saveGuide({
      id: g.id,
      title: g.title!,
      category: g.category as CategoryId,
      summary: g.summary!,
      body: g.body!,
      keywords: Array.isArray(g.keywords) ? g.keywords.map(String) : [],
    })
    n++
  }
  return n
}
