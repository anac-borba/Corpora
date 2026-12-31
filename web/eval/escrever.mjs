import { writeFileSync } from 'node:fs'

const MODELO = process.env.MODELO ?? 'gemma3:12b'
const PESSOAS = [
  'recepcionista com pressa, com cliente esperando no balcão',
  'veterinária que não gosta de computador e não sabe o nome das coisas no sistema',
  'dono da clínica, irritado, escrevendo pelo celular',
  'funcionário na primeira semana de trabalho, sem saber os termos',
]
const COM_GUIA = {
  'nfe-duplicidade': 'ao vender um produto, o governo recusou o documento fiscal porque aquele número já tinha sido usado',
  'nfse-cpf-tutor': 'o documento fiscal de um serviço foi recusado porque os dados do dono do animal estavam errados',
  'nfse-codigo-servico': 'o documento fiscal de um serviço não sai porque falta dizer ao município que tipo de serviço é',
  'nfe-cfop-773': 'não dá para emitir o documento fiscal de um produto vendido a alguém que mora em outra parte do país',
  'fin-boleto-juros': 'uma cobrança paga depois do dia certo ficou com valor diferente',
  'fin-estorno-cartao': 'é preciso devolver a alguém o que foi pago com cartão',
  'app-notificacoes': 'o celular não mostra nada quando alguém agenda',
  'app-sincronizacao': 'o atendimento foi registrado num lugar sem conexão e não chegou ao sistema da clínica',
  'app-exame-pesado': 'não dá para colocar o arquivo de um exame pelo celular',
  'age-horario-duplo': 'dois animais ficaram agendados para a mesma hora',
  'age-vacina-lembrete': 'o sistema não programou a próxima aplicação de uma vacina',
  'age-retorno-gratis': 'o animal volta por causa do mesmo atendimento, e isso não deveria ser cobrado',
  'perm-perfis': 'dúvida sobre o que cada tipo de funcionário consegue ver ou mudar no sistema',
  'perm-nova-senha': 'alguém da equipe não consegue mais entrar no sistema',
  'est-lote-vencido': 'o sistema não deixa vender um produto que já passou do prazo de uso',
  'est-dose-fracionada': 'foi usada só uma parte de um produto, e o sistema descontou o produto inteiro',
  'chat-fora-horario': 'quem escreve quando a clínica está fechada não recebe o recado que deveria sair sozinho',
  'chat-conversa-sem-dono': 'pessoas escrevem para a clínica e ninguém da equipe responde, porque não se sabe de quem é a vez',
  'atd-resposta-boa': 'a pessoa quer escrever melhor para os clientes',
  'atd-copia-dados': 'um dono de animal quer receber tudo o que a clínica guarda sobre ele',
}
const SEM_GUIA = ['internação de animais', 'comissão de vendedores e veterinários', 'impressora e etiquetas', 'plano de saúde para animais', 'compra de produtos com fornecedores', 'relatório de faturamento do mês', 'trocar o logotipo ou as cores', 'banho e tosa em pacote mensal', 'preço e contrato do próprio sistema', 'doses e tratamento de um animal doente', 'receitas de cozinha', 'esportes, cinema ou notícias']

async function perguntar(prompt, semente) {
  const r = await fetch('http://127.0.0.1:11434/api/generate', {
    method: 'POST',
    body: JSON.stringify({ model: MODELO, prompt, stream: false, options: { temperature: 0.9, seed: semente, num_predict: 90 } }),
  })
  if (!r.ok) throw new Error(await r.text())
  return (await r.json()).response
}
const limpar = (t) => t.trim().split('\n')[0].replace(/^["“'\-\d.\s]+|["”'\s]+$/g, '').replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim()
const pedido = (pessoa, assunto) => `Você é ${pessoa}, numa clínica veterinária brasileira. Escreva UMA mensagem curta de WhatsApp, de no máximo 20 palavras, para o suporte do sistema da clínica.
Situação: ${assunto}.
Escreva em português do Brasil, do jeito que se fala, sem cumprimento e sem emoji. Conte o problema com as suas palavras, sem repetir as da situação. Responda só com a mensagem.`

let semente = +(process.env.SEMENTE ?? 2026)
const dentro = [], fora = []
for (const [expected, assunto] of Object.entries(COM_GUIA)) for (const p of PESSOAS) dentro.push({ q: limpar(await perguntar(pedido(p, assunto), semente++)), expected, split: 'modelo' })
for (const assunto of SEM_GUIA) for (const p of PESSOAS) fora.push({ q: limpar(await perguntar(pedido(p, `uma dúvida qualquer sobre ${assunto}`), semente++)), split: 'modelo' })
writeFileSync('modelo.json', JSON.stringify({ modelo: MODELO, dentro, fora }, null, 1))
for (const x of dentro) console.log('PERGUNTA', JSON.stringify(x))
for (const x of fora) console.log('FORA', JSON.stringify(x))
