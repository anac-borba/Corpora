import type { Guide } from '../types'
import { EventSchema, GuideSchema, validItems } from './schema'
import type { UsageEvent } from './store'

/** Tudo o que passa de um aparelho para outro. A chave do Gemini e as configurações ficam de fora. */
export interface Retrato {
  guias: Record<string, { quando: string; guia: Guide | null }>
  notas: Record<string, { quando: string; texto: string }>
  resolvidas: string[]
  eventos: UsageEvent[]
}

const MAX_EVENTOS = 500
const RODADAS = 600_000
export const MIN_SENHA = 12

const maisNovo = <T extends { quando: string }>(a: T | undefined, b: T): T => {
  if (!a) return b
  if (a.quando !== b.quando) return a.quando > b.quando ? a : b
  return JSON.stringify(a) >= JSON.stringify(b) ? a : b
}
const juntarPorItem = <T extends { quando: string }>(a: Record<string, T>, b: Record<string, T>) => {
  const r: Record<string, T> = { ...a }
  for (const [k, v] of Object.entries(b)) r[k] = maisNovo(Object.hasOwn(r, k) ? r[k] : undefined, v)
  return Object.fromEntries(Object.entries(r).sort(([x], [y]) => (x < y ? -1 : 1)))
}

/**
 * Junta o que dois aparelhos têm. Em cada guia e em cada nota vale a mudança mais nova, e apagar também é uma mudança.
 * A ordem não importa: juntar A com B ou B com A dá o mesmo resultado, quantas vezes for.
 */
export function juntar(a: Retrato, b: Retrato): Retrato {
  const eventos = new Map([...a.eventos, ...b.eventos].map((e) => [JSON.stringify([e.at, e.type, e.query ?? '', e.guideId ?? '', e.value ?? '']), e]))
  return {
    guias: juntarPorItem(a.guias, b.guias),
    notas: juntarPorItem(a.notas, b.notas),
    resolvidas: [...new Set([...a.resolvidas, ...b.resolvidas])].sort(),
    eventos: [...eventos.entries()].sort(([x], [y]) => (x < y ? -1 : 1)).map(([, e]) => e).slice(-MAX_EVENTOS),
  }
}

const objeto = (x: unknown): Record<string, unknown> => (x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : {})

/** O arquivo pode ter sido escrito por outra versão do app, então cada item é conferido de novo. */
export function lerRetrato(dados: unknown): Retrato {
  const d = objeto(dados), guias: Retrato['guias'] = {}, notas: Retrato['notas'] = {}
  for (const [id, x] of Object.entries(objeto(d.guias))) {
    const { quando, guia } = objeto(x), certo = GuideSchema.safeParse(guia)
    if (typeof quando === 'string' && (guia === null || (certo.success && certo.data.id === id))) guias[id] = { quando, guia: guia === null ? null : (certo.data as Guide) }
  }
  for (const [id, x] of Object.entries(objeto(d.notas))) {
    const { quando, texto } = objeto(x)
    if (typeof quando === 'string' && typeof texto === 'string') notas[id] = { quando, texto }
  }
  return { guias, notas, resolvidas: Array.isArray(d.resolvidas) ? d.resolvidas.filter((r): r is string => typeof r === 'string') : [], eventos: validItems(EventSchema, d.eventos) as UsageEvent[] }
}

interface Envelope { format: 'corpora-sincronia'; version: 1; sal: string; iv: string; dados: string }
export interface Chave { chave: CryptoKey; sal: string }

const paraTexto = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s) }
const paraBytes = (t: string) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0))
const novoSal = () => paraTexto(crypto.getRandomValues(new Uint8Array(16)))

/** A senha vira uma chave que não pode ser lida de volta, nem por este app. */
export async function chaveDaSenha(senha: string, sal = novoSal(), rodadas = RODADAS): Promise<Chave> {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha.normalize('NFC')), 'PBKDF2', false, ['deriveKey'])
  const chave = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: paraBytes(sal), iterations: rodadas }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  return { chave, sal }
}

export async function cifrar(r: Retrato, { chave, sal }: Chave): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const dados = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(sal) }, chave, new TextEncoder().encode(JSON.stringify(r))))
  return JSON.stringify({ format: 'corpora-sincronia', version: 1, sal, iv: paraTexto(iv), dados: paraTexto(dados) } satisfies Envelope)
}

export function lerEnvelope(texto: string): Envelope {
  let e: Partial<Envelope>
  try { e = JSON.parse(texto) as Partial<Envelope> } catch { throw new Error('Este arquivo não é do Corpora.') }
  if (e?.format !== 'corpora-sincronia' || ![e.sal, e.iv, e.dados].every((x) => typeof x === 'string')) throw new Error('Este arquivo não é do Corpora.')
  if (e.version !== 1) throw new Error('Este arquivo é de uma versão mais nova do Corpora. Atualize o app aqui.')
  return e as Envelope
}

export async function decifrar(texto: string, { chave }: Chave): Promise<Retrato> {
  const e = lerEnvelope(texto)
  let claro: ArrayBuffer
  try {
    claro = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: paraBytes(e.iv), additionalData: new TextEncoder().encode(e.sal) }, chave, paraBytes(e.dados))
  } catch {
    throw new Error('A senha não abre este arquivo, ou ele foi alterado.')
  }
  return lerRetrato(JSON.parse(new TextDecoder().decode(claro)))
}
