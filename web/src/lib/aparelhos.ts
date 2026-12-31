import { aplicarGuias, retratoDosGuias } from './guidesRepo'
import { chaveDaSenha, cifrar, decifrar, juntar, lerEnvelope, type Chave, type Retrato } from './sincronia'
import { store } from './store'

interface Arquivo { getFile(): Promise<File>; createWritable(): Promise<{ write(t: string): Promise<void>; close(): Promise<void> }>; name: string; queryPermission(o: { mode: 'readwrite' }): Promise<PermissionState>; requestPermission(o: { mode: 'readwrite' }): Promise<PermissionState> }
interface Seletor { showSaveFilePicker?(o: object): Promise<Arquivo>; showOpenFilePicker?(o: object): Promise<Arquivo[]> }
interface Ligacao extends Chave { arquivo: Arquivo }

const NOME = 'corpora.sincronia', TIPOS = { types: [{ description: 'Corpora', accept: { 'application/json': ['.sincronia'] } }] }
const seletor = () => window as unknown as Seletor
/** No Chrome e no Edge do computador, o app pode guardar o arquivo e atualizar sozinho. Nos outros, a pessoa leva o arquivo. */
export const guardaArquivo = () => !!seletor().showSaveFilePicker

export function retrato(): Retrato {
  return { guias: retratoDosGuias(), notas: store.notasComData(), resolvidas: store.resolvedStudy(), eventos: store.events() }
}
function aplicar(r: Retrato) {
  aplicarGuias(r.guias)
  store.aplicarSincronia(r)
}

/** Junta o texto de um arquivo com o que está aqui e devolve o arquivo novo. */
async function encontrar(texto: string, chave: Chave): Promise<string> {
  const junto = juntar(retrato(), texto.trim() ? await decifrar(texto, chave) : { guias: {}, notas: {}, resolvidas: [], eventos: [] })
  aplicar(junto)
  return cifrar(junto, chave)
}

export async function baixar(senha: string): Promise<File> {
  return new File([await cifrar(retrato(), await chaveDaSenha(senha))], NOME, { type: 'application/json' })
}
export async function receber(arquivo: File, senha: string): Promise<void> {
  const texto = await arquivo.text()
  await encontrar(texto, await chaveDaSenha(senha, lerEnvelope(texto).sal))
}

function banco<T>(modo: IDBTransactionMode, fazer: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((ok, falha) => {
    const abrir = indexedDB.open('corpora', 1)
    abrir.onupgradeneeded = () => abrir.result.createObjectStore('sincronia')
    abrir.onerror = () => falha(abrir.error)
    abrir.onsuccess = () => {
      const pedido = fazer(abrir.result.transaction('sincronia', modo).objectStore('sincronia'))
      pedido.onsuccess = () => { ok(pedido.result); abrir.result.close() }
      pedido.onerror = () => { falha(pedido.error); abrir.result.close() }
    }
  })
}
const ligacao = () => banco<Ligacao | undefined>('readonly', (s) => s.get('ligacao'))
export const desligar = () => banco('readwrite', (s) => s.delete('ligacao'))
export async function ligado(): Promise<string | null> {
  try { return (await ligacao())?.arquivo.name ?? null } catch { return null }
}

async function trocar(l: Ligacao) {
  const novo = await encontrar(await (await l.arquivo.getFile()).text(), l)
  const w = await l.arquivo.createWritable()
  await w.write(novo)
  await w.close()
}

export async function ligarNovo(senha: string) {
  const arquivo = await seletor().showSaveFilePicker!({ ...TIPOS, suggestedName: NOME })
  const texto = await (await arquivo.getFile()).text()
  const l = { arquivo, ...(await chaveDaSenha(senha, texto.trim() ? lerEnvelope(texto).sal : undefined)) }
  await trocar(l)
  await banco('readwrite', (s) => s.put(l, 'ligacao'))
}
export async function ligarExistente(senha: string) {
  const [arquivo] = await seletor().showOpenFilePicker!(TIPOS)
  const l = { arquivo, ...(await chaveDaSenha(senha, lerEnvelope(await (await arquivo.getFile()).text()).sal)) }
  if ((await arquivo.requestPermission({ mode: 'readwrite' })) !== 'granted') throw new Error('Sem permissão para gravar no arquivo.')
  await trocar(l)
  await banco('readwrite', (s) => s.put(l, 'ligacao'))
}

/** Sincroniza com o arquivo já escolhido. Sem clique, só quando o navegador ainda lembra da permissão. */
export async function sincronizar(comClique: boolean): Promise<boolean> {
  const l = await ligacao()
  if (!l) return false
  const permissao = comClique ? await l.arquivo.requestPermission({ mode: 'readwrite' }) : await l.arquivo.queryPermission({ mode: 'readwrite' })
  if (permissao !== 'granted') return false
  await trocar(l)
  return true
}

