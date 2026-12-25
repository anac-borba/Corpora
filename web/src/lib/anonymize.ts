type Regra = { name: string; re: RegExp; troca: (achado: string) => string | null }

const digitos = (t: string) => t.replace(/\D/g, '')

/** Dígito de controle dos cartões (Luhn): separa um cartão de um número comprido qualquer. */
function luhn(n: string): boolean {
  let soma = 0
  for (let i = 0; i < n.length; i++) {
    let d = Number(n[n.length - 1 - i])
    if (i % 2) d = d * 2 > 9 ? d * 2 - 9 : d * 2
    soma += d
  }
  return soma % 10 === 0
}

/** Dígitos verificadores do CNPJ, que desde julho de 2026 pode ter letras. */
function cnpjValido(cnpj: string): boolean {
  const valores = [...cnpj.toUpperCase()].map((c) => c.charCodeAt(0) - 48)
  const dv = (n: number) => {
    let soma = 0
    for (let i = 0; i < n; i++) soma += valores[n - 1 - i] * (2 + (i % 8))
    return soma % 11 < 2 ? 0 : 11 - (soma % 11)
  }
  return valores[12] === dv(12) && valores[13] === dv(13)
}

const sempre = (t: string) => () => t

const NUMEROS: Regra[] = [
  {
    name: 'chave',
    re: /(?<!\d)\d(?:[\s.-]{0,2}\d){43,47}(?!\d)/g,
    troca: (t) => (digitos(t).length === 44 ? '[chave de acesso]' : digitos(t).length >= 47 ? '[linha digitável]' : null),
  },
  { name: 'cartao', re: /(?<!\d)(?:\d{4}[\s.-]?){3}\d{4}(?!\d)/g, troca: (t) => (luhn(digitos(t)) ? '[cartão]' : null) },
  { name: 'cnpj', re: /(?<!\d)\d{2}[.\s]?\d{3}[.\s]?\d{3}\s?\/?\s?\d{4}\s?-?\s?\d{2}(?!\d)/g, troca: sempre('[CNPJ]') },
  { name: 'cnpj', re: /(?<![a-z\d])[a-z\d]{2}\.[a-z\d]{3}\.[a-z\d]{3}\s?\/\s?[a-z\d]{4}\s?-\s?\d{2}(?!\d)/gi, troca: sempre('[CNPJ]') },
  { name: 'cnpj', re: /(?<![a-z\d])[a-z\d]{12}\d{2}(?![a-z\d])/gi, troca: (t) => (cnpjValido(t) ? '[CNPJ]' : null) },
  { name: 'cpf', re: /(?<!\d)\d{3}[.\s]?\d{3}[.\s]?\d{3}\s?-?\s?\d{2}(?!\d)/g, troca: sempre('[CPF]') },
  { name: 'telefone', re: /(?<!\d)0[3589]00[\s.-]?\d{3}[\s.-]?\d{4}(?!\d)/g, troca: sempre('[telefone]') },
  { name: 'telefone', re: /(?<!\d)(?:\+?55[\s-]?)?\(?0?[1-9]\d\)?[\s-]?(?:9[\s.]?)?\d{4}[\s.-]?\d{4}(?!\d)/g, troca: sempre('[telefone]') },
  { name: 'telefone', re: /(?<!\d)(?:9[\s.]?\d{4}[\s.-]|(?!(?:19|20)\d\d)[2-5]\d{3}-)\d{4}(?!\d)/g, troca: sempre('[telefone]') },
]

const NAO_E_SENHA =
  /^(?:a|o|as|os|um|uma|que|de|do|da|e|ou|se|por|para|pra|n[aã]o|nem|j[aá]|ainda|s[oó]|muito|sempre|diferente|igual|mesma|nova|antiga|atual|fraca|forte|curta|longa|obrigat[oó]ria|inv[aá]lida|incorreta|errada|correta|certa|v[aá]lida)$/i
const ANTES_DE_CODIGO = /^(?:erro|c[oó]digo|os|nota|vers[aã]o|tarefa|pedido|n[º°o.]*)$/i

/** Depois da palavra "senha", tira o que foi dito como senha e o que tem cara de senha até o fim da frase. */
function tirarSenhas(texto: string, contar: () => void): string {
  return texto.replace(/(?<![\p{L}\d])(senhas?|password|pin)(?![\p{L}\d])((?:(?![.?!]\s)[^\n]){0,100})/giu, (_, palavra: string, resto: string) => {
    let anterior = '', direto = /^\s*[:=]/.test(resto), sobra = resto
    if (direto) sobra = resto.replace(/^\s*[:=]\s*/, ' ')
    const novo = sobra.replace(/\S+/g, (bruto) => {
      const [, abre, miolo, fecha] = bruto.match(/^(["'“(]*)(.*?)([,;)"'”.]*)$/)!
      const codigo = ANTES_DE_CODIGO.test(anterior) || /^\d{1,2}[/:h]\d/.test(miolo)
      const parece = miolo.length >= 4 && !codigo && !miolo.startsWith('[') && (/\d/.test(miolo) || /[\p{L}\d][@#$%&*!]|[@#$%&*!][\p{L}\d]/u.test(miolo))
      const e = direto && miolo !== '' && !NAO_E_SENHA.test(miolo) && !miolo.startsWith('[')
      direto = /^(?:é|eh|=|:)$/i.test(miolo) || /[:=]$/.test(miolo)
      anterior = miolo
      if (!parece && !e) return bruto
      contar()
      return `${abre}[removida]${fecha}`
    })
    return palavra + novo
  })
}

export interface AnonymizeResult {
  text: string
  removed: Record<string, number>
}

export function anonymize(input: string): AnonymizeResult {
  const removed: Record<string, number> = {}
  const contar = (nome: string) => (removed[nome] = (removed[nome] ?? 0) + 1)
  let text = input.replace(/[\w.+-]+@[\w-]+\.[\w.-]*\w/g, () => (contar('email'), '[e-mail]'))
  text = tirarSenhas(text, () => contar('senha'))
  for (const { name, re, troca } of NUMEROS)
    text = text.replace(re, (achado) => {
      const novo = troca(achado)
      if (novo === null) return achado
      contar(name)
      return novo
    })
  return { text, removed }
}
