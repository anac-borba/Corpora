import type { Category, Guide } from '../types'

// Dados de exemplo, fictícios. Nenhum cliente real, nenhum dado interno de empresa.
// O Vellum em produção carrega os guias do banco; estes servem para a demo pública,
// para os testes e para a avaliação automática da busca.

export const categories: Category[] = [
  { id: 'nf', name: 'Notas fiscais', glyph: '票', color: '#A4503A' },
  { id: 'financeiro', name: 'Financeiro', glyph: '财', color: '#3F7A5E' },
  { id: 'app', name: 'App e sincronização', glyph: '机', color: '#7E4766' },
  { id: 'tarefas', name: 'Tarefas e questionários', glyph: '务', color: '#3D5687' },
  { id: 'permissoes', name: 'Permissões', glyph: '权', color: '#5A5C70' },
  { id: 'estoque', name: 'Estoque', glyph: '库', color: '#8A6A2E' },
  { id: 'chat', name: 'Chat e chatbot', glyph: '聊', color: '#B0675F' },
  { id: 'atendimento', name: 'Atendimento', glyph: '客', color: '#4D6B73' },
]

export const guides: Guide[] = [
  {
    id: 'nfe-duplicidade',
    title: 'NF-e recusada por duplicidade de número',
    category: 'nf',
    summary:
      'A Sefaz recusa quando o número sequencial já foi usado, por exemplo por notas emitidas em outro sistema. Ajustar o sequencial para o último número + 1 na mesma série.',
    body: `## O que acontece
Rejeição "Duplicidade de NF-e, com diferença na chave de acesso" ao transmitir nota de produto.

## Por que acontece
A numeração é única por CNPJ e série. Se a contabilidade emitiu notas por outro emissor, o sistema não fica sabendo e tenta reusar um número.

## Como resolver
1. Pegar com a contabilidade o número e a série da última NF-e emitida.
2. Ir em **Configurações gerais > Nota fiscal > NF-e**.
3. Conferir se a série é a mesma e colocar o último número + 1 no sequencial.
4. Salvar e transmitir a nota de novo.

## Dica
A chave de acesso da rejeição traz série e número da nota que já existe: posições 23 a 25 são a série, 26 a 34 o número.`,
    keywords: ['duplicidade', 'numeração', 'sequencial', 'sefaz', 'rejeição', 'chave de acesso', 'série'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'nfse-serie-rps',
    title: 'NFS-e: série do RPS/DPS fora da faixa',
    category: 'nf',
    summary: 'A prefeitura reserva as séries 00001 a 10000. Usar uma série entre 10001 e 49999.',
    body: `## Como resolver
1. Abrir **Configurações gerais > Nota fiscal > Códigos de serviço**.
2. Editar o código e trocar a **Série do RPS** para um valor entre 10001 e 49999.
3. Emitir uma nota de teste com valor pequeno.`,
    keywords: ['rps', 'dps', 'série', 'nfse', 'prefeitura', 'nota de serviço'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'nfse-lc116',
    title: 'NFS-e: código da LC116 precisa de 6 dígitos',
    category: 'nf',
    summary: 'O item da lista de serviço deve ter 6 dígitos, como 010101. Corrigir no código de serviço.',
    body: `## Como resolver
1. Abrir o código de serviço usado na nota.
2. Preencher a **LC116** com 6 dígitos, sem pontos (ex.: 140101).
3. Salvar e reenviar a nota.`,
    keywords: ['lc116', 'código de serviço', 'item da lista', 'ctribnac', 'nfse'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'nfe-cfop-773',
    title: 'Erro 773: operação interna com destinatário de outro estado',
    category: 'nf',
    summary: 'CFOP começando com 5 é dentro do estado; com 6, fora. Quem define o CFOP certo é a contabilidade do cliente.',
    body: `## Como resolver
1. Ver a UF do destinatário.
2. Usar natureza de operação com CFOP 6.xxx para outro estado.
3. Confirmar o CFOP com a contabilidade antes de emitir.`,
    keywords: ['cfop', '773', 'natureza de operação', 'interestadual', 'uf'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'fin-boleto-juros',
    title: 'Boleto vencido sai com juros e multa',
    category: 'financeiro',
    summary: 'O boleto vencido é recalculado com a regra de atraso da forma de pagamento.',
    body: `## Por que acontece
A forma de pagamento tem juros e multa a partir de X dias. Ao gerar de novo, o valor é atualizado.

## Como resolver
1. Se a regra está errada: **Cadastros > Formas de pagamento** e editar juros e multa.
2. Cancelar o boleto antigo.
3. Gerar o documento de cobrança de novo.`,
    keywords: ['boleto', 'juros', 'multa', 'vencido', 'forma de pagamento', 'cobrança'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'fin-fatura-itens-travados',
    title: 'Não consigo editar os itens da fatura',
    category: 'financeiro',
    summary: 'Os itens travam quando algum recebimento já foi pago ou já tem boleto/Pix gerado.',
    body: `## Como resolver
1. Abrir a fatura e ver as parcelas.
2. Cancelar o documento de cobrança da parcela que ainda não foi paga.
3. Editar os itens e gerar a cobrança de novo.`,
    keywords: ['fatura', 'itens', 'travado', 'editar', 'recebimento', 'parcela'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'app-tarefa-em-andamento',
    title: 'App não deixa abrir nova OS: tarefa em andamento',
    category: 'app',
    summary: 'Existe outra tarefa com check-in sem check-out. Finalizar a antiga ou liberar o check-out com pendências.',
    body: `## O que acontece
Aviso "Você precisa finalizar a(s) tarefa(s) em andamento" ao criar ou abrir OS.

## Como resolver
1. Pedir ao técnico **Menu > Configurações > Enviar dados ao suporte**, para não perder o que ficou só no celular.
2. Abrir a tarefa antiga e fazer o check-out.
3. Se travar por pendências, o administrador libera a permissão **Check-out manual com pendências** ou finaliza pelo Web.`,
    keywords: ['tarefa em andamento', 'check-out', 'checkout', 'nova os', 'bloqueio', 'finalizar'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'app-sincronizacao',
    title: 'Dados do app não aparecem no Web',
    category: 'app',
    summary: 'Normalmente é sincronização pendente ou app desatualizado. Sincronizar, conferir a versão e enviar dados ao suporte.',
    body: `## Como resolver
1. No app, **Menu > ícone de sincronização > Sincronizar**.
2. Conferir a versão do app e atualizar se estiver antiga.
3. Se ainda faltar, **Menu > Configurações > Enviar dados ao suporte** e investigar.

## Atenção
Formatar ou limpar o celular antes de sincronizar perde os dados.`,
    keywords: ['sincronização', 'sincronizar', 'sync', 'não aparece', 'versão', 'offline'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'app-fotos-pretas',
    title: 'Fotos pretas no iPhone',
    category: 'app',
    summary: 'Ativar a câmera nativa nas configurações de performance do app.',
    body: `## Como resolver
1. Atualizar o app.
2. **Configurações > Performance > Usar câmera nativa**.
3. Tirar uma foto de teste.`,
    keywords: ['foto', 'preta', 'iphone', 'ios', 'câmera'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'tar-questionario-equipamento',
    title: 'Checklist por equipamento numa única OS',
    category: 'tarefas',
    summary: 'Marcar "Habilitar resposta para equipamento" no questionário. A tarefa define o questionário; o equipamento não.',
    body: `## Como configurar
1. **Cadastros > Questionários** e marcar **Habilitar resposta para equipamento**.
2. Cadastrar cada máquina como equipamento, associada ao cliente.
3. Na tarefa, escolher o questionário e adicionar os equipamentos.
4. Para vir automático, usar o **Questionário padrão** do tipo de tarefa.

## Assinatura
Fica no tipo de tarefa (**Colher assinatura**, **Exigir nome do assinante**), uma vez por OS.`,
    keywords: ['questionário', 'checklist', 'equipamento', 'vários equipamentos', 'assinatura', 'tipo de tarefa'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'tar-questionario-sumiu',
    title: 'Respostas do questionário sumiram da OS',
    category: 'tarefas',
    summary: 'Ver o log de eventos da tarefa: edição pela Web não salva descarta as respostas.',
    body: `## Como investigar
1. Abrir os detalhes da tarefa > **Consulta interna > Log de eventos**.
2. Procurar eventos de resposta excluída e quem fez.
3. Tentar **Recuperação de dados > Questionário**.
4. Se não houver registro, consultar a equipe antes de abrir chamado.`,
    keywords: ['questionário', 'sumiu', 'respostas', 'log de eventos', 'recuperar', 'histórico'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'tar-duplicar-com-respostas',
    title: 'Duplicar tarefa com respostas e fotos',
    category: 'tarefas',
    summary: 'Duplicar copia só a estrutura. Para registrar algo passado, criar tarefa com data antiga e finalizar pelo Web.',
    body: `## Alternativa
1. Criar uma tarefa com a data do atendimento.
2. Preencher pelo Web.
3. Finalizar em **Mais informações > Editar > Finalizar**.`,
    keywords: ['duplicar', 'copiar tarefa', 'respostas', 'fotos'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'perm-gestor-usuario',
    title: 'Diferença entre usuário, gestor e administrador',
    category: 'permissoes',
    summary: 'Usuário vê só a própria agenda; gestor vê a equipe; administrador acessa tudo, inclusive o financeiro.',
    body: `## Perfis
- **Usuário:** só as próprias tarefas.
- **Gestor:** agenda e localização da equipe.
- **Administrador:** configurações, integrações e financeiro.

## Dica
Permissões são individuais: **Cadastros > Colaboradores > aba Configurações**.`,
    keywords: ['perfil', 'gestor', 'administrador', 'usuário', 'permissão', 'acesso'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'perm-nova-senha',
    title: 'Técnico esqueceu a senha',
    category: 'permissoes',
    summary: 'Só o administrador gera nova senha. Nunca use senha enviada no chat.',
    body: `## Como resolver
1. **Controle > Usuários** e abrir o cadastro do técnico.
2. Clicar em **Gerar nova senha** e passar por um canal seguro.
3. Se o cliente mandou senha no chat, orientar a troca.`,
    keywords: ['senha', 'esqueci', 'login', 'nova senha', 'acesso'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'est-modalidades',
    title: 'Quando o estoque dá baixa: tarefa, orçamento ou fatura',
    category: 'estoque',
    summary: 'Tarefa e fatura podem ficar juntas; orçamento só sozinho. Fatura criada a partir de tarefa não baixa de novo.',
    body: `## Modalidades
- **Pela tarefa:** baixa ao inserir o produto nos valores da tarefa.
- **Por orçamento:** baixa conforme o status do orçamento.
- **Pela fatura:** baixa ao inserir o produto na fatura.

## Combinações
Tarefa + fatura juntas funcionam. Orçamento é exclusivo. A mudança só vale daqui pra frente.`,
    keywords: ['estoque', 'baixa', 'movimentação', 'fatura', 'orçamento', 'tarefa'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'est-colaborador-negativo',
    title: 'Estoque da empresa negativo com peças no técnico',
    category: 'estoque',
    summary: 'A fatura baixa do estoque da empresa, não do colaborador. Estoque total = empresa + colaboradores.',
    body: `## Como resolver
1. Abrir o produto e ver **Estoque empresa** e **Com colaboradores**.
2. Conferir a aba **Movimentações**.
3. Para o estoque do técnico baixar, ativar a movimentação **pela tarefa**.`,
    keywords: ['estoque', 'negativo', 'colaborador', 'técnico', 'movimentações'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'chat-bot-loop',
    title: 'Chatbot respondendo outro robô em loop',
    category: 'chat',
    summary: 'A pesquisa de satisfação ao encerrar acorda o bot do contato. Concluir sem pesquisa (em massa ou por inatividade).',
    body: `## Contorno
1. Criar a etiqueta **Bot** e marcar os contatos que são robô.
2. Encerrar essas conversas pela **Conclusão em massa**, que não envia pesquisa.
3. Ou deixar a **Conclusão automática por inatividade** fechar sozinha (vale para todas as conversas paradas).`,
    keywords: ['chatbot', 'bot', 'loop', 'pesquisa de satisfação', 'csat', 'robô'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'chat-whatsapp-desconectado',
    title: 'Chat parou de enviar e receber mensagens',
    category: 'chat',
    summary: 'O WhatsApp desconectou. Reconectar o canal de atendimento.',
    body: `## Como resolver
1. **Configurações > Canais de atendimento**.
2. Nos três pontinhos do WhatsApp, clicar em **Reconectar**.
3. Ler o QR Code com o celular do número.`,
    keywords: ['whatsapp', 'desconectado', 'não envia', 'não recebe', 'canal', 'reconectar'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'atd-resposta-boa',
    title: 'Como escrever uma resposta que melhora a avaliação',
    category: 'atendimento',
    summary: 'Nome do cliente, causa em linguagem simples, passos numerados e confirmação no final.',
    body: `## Estrutura
1. Cumprimentar e repetir o problema com as palavras do cliente.
2. Explicar a causa sem jargão.
3. Dar os passos com o caminho exato das telas.
4. Perguntar se deu certo antes de encerrar.`,
    keywords: ['resposta', 'avaliação', 'csat', 'atendimento', 'tom'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'atd-licenca-nova',
    title: 'Cliente quer mais um usuário (licença)',
    category: 'atendimento',
    summary: 'Quem libera licença é o comercial. Enquanto isso, só cadastra se houver vaga livre.',
    body: `## Como orientar
1. Registrar o pedido com nome, CNPJ e telefone.
2. Encaminhar ao comercial e informar o prazo.
3. Sugerir desativar um colaborador que não usa mais, se precisar da vaga já.`,
    keywords: ['licença', 'usuário', 'colaborador', 'contratar', 'comercial', 'vaga'],
    updatedAt: '2026-12-18',
  },
]
