// Remove dados pessoais e segredos de um texto de atendimento antes de
// guardar, logar ou mandar para uma IA externa.

const RULES: { name: string; re: RegExp; replace: string }[] = [
  { name: 'senha', re: /\b(senha|password|pin)\s*[:=é]?\s*\S+/gi, replace: '$1 [removida]' },
  { name: 'email', re: /[\w.+-]+@[\w-]+\.[\w.-]+/g, replace: '[e-mail]' },
  { name: 'cnpj', re: /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g, replace: '[CNPJ]' },
  { name: 'cpf', re: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, replace: '[CPF]' },
  { name: 'chave', re: /\b\d{44}\b/g, replace: '[chave de acesso]' },
  { name: 'telefone', re: /(?:\+?55\s?)?\(?\b\d{2}\)?\s?9?\d{4}[-\s]?\d{4}\b/g, replace: '[telefone]' },
]

export interface AnonymizeResult {
  text: string
  removed: Record<string, number>
}

export function anonymize(input: string): AnonymizeResult {
  const removed: Record<string, number> = {}
  let text = input
  for (const rule of RULES) {
    text = text.replace(rule.re, (...args) => {
      removed[rule.name] = (removed[rule.name] ?? 0) + 1
      // Reaplica o grupo $1 quando a regra usa (ex.: "senha [removida]").
      return rule.replace.replace('$1', String(args[1] ?? ''))
    })
  }
  return { text, removed }
}
