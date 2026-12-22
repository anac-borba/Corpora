// Normalização de texto em português para a busca: minúsculas, sem acento,
// sem palavras vazias, com um stemming leve e sinônimos do domínio.

const STOPWORDS = new Set(
  (
    'que com para por uma uns umas dos das nos nas num numa nao sim mas mais tem ter esta esse essa isso ' +
    'este estou ele ela eles elas voce voces meu minha seu sua aqui ali como onde quando qual quais porque ' +
    'pois entao tambem ainda ja sao foi era ser estar fazer faz feito pode posso consigo preciso quero ' +
    'cliente clientes dele dela deles delas ao aos pelo pela pelos pelas sobre muito pouco todo toda todos ' +
    'em no na de da do um se me te eu ou oi ai diz disse fica ficou esta estao nosso nossa sem com'
  ).split(' '),
)

/** Sinônimos e siglas que o cliente usa no lugar do termo do guia. */
export const SYNONYMS: Record<string, string[]> = {
  nf: ['nota', 'fiscal'],
  nota: ['nf'],
  nfe: ['nota', 'produto', 'sefaz'],
  nfse: ['nota', 'servico', 'prefeitura'],
  rps: ['dps', 'nfse'],
  dps: ['rps', 'nfse'],
  boleto: ['cobranca'],
  cobranca: ['boleto', 'fatura'],
  app: ['aplicativo', 'celular'],
  aplicativo: ['app'],
  celular: ['app'],
  sync: ['sincronizacao'],
  sincronizar: ['sincronizacao'],
  checkout: ['finalizar'],
  os: ['tarefa'],
  tarefa: ['os'],
  checklist: ['questionario'],
  questionario: ['checklist'],
  senha: ['login', 'acesso'],
  robo: ['bot', 'chatbot'],
  bot: ['chatbot', 'robo'],
  zap: ['whatsapp'],
  maquina: ['equipamento'],
  motor: ['equipamento'],
  tecnico: ['colaborador'],
  colaborador: ['tecnico'],
  licenca: ['usuario'],
  bloqueado: ['travado'],
  travado: ['bloqueado'],
  internet: ['offline', 'sincronizacao'],
  avaliacao: ['csat'],
  respondido: ['resposta'],
}

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/** Stemming leve: plurais e "-ções" → "-ção" (sem acento). */
export function stem(word: string): string {
  if (word.length > 4 && /(oes|aes)$/.test(word)) return word.slice(0, -3) + 'ao'
  if (word.length > 4 && word.endsWith('s')) return word.slice(0, -1)
  return word
}

export function tokenize(text: string): string[] {
  return normalize(text)
    .replace(/check[\s-]?in/g, 'checkin')
    .replace(/check[\s-]?out/g, 'checkout')
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w))
    .map(stem)
}

/** Tokens da pergunta, já com os sinônimos expandidos (sem repetir). */
export function queryTerms(text: string): string[] {
  const base = tokenize(text)
  const out = new Set(base)
  for (const w of base) for (const s of SYNONYMS[w] ?? []) out.add(stem(s))
  return [...out]
}
