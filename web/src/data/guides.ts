import type { Category, Guide } from '../types'

export const categories: Category[] = [
  { id: 'nf', name: 'Notas fiscais', glyph: '票', color: '#A4503A' },
  { id: 'financeiro', name: 'Financeiro', glyph: '财', color: '#3F7A5E' },
  { id: 'app', name: 'App e sincronização', glyph: '机', color: '#7E4766' },
  { id: 'tarefas', name: 'Agenda e fichas', glyph: '约', color: '#3D5687' },
  { id: 'permissoes', name: 'Permissões', glyph: '权', color: '#5A5C70' },
  { id: 'estoque', name: 'Estoque', glyph: '库', color: '#8A6A2E' },
  { id: 'chat', name: 'Conversas', glyph: '聊', color: '#B0675F' },
  { id: 'atendimento', name: 'Atendimento', glyph: '客', color: '#4D6B73' },
]

export const guides: Guide[] = [
  {
    id: 'nfe-duplicidade',
    title: 'NF-e recusada por duplicidade de número',
    category: 'nf',
    summary:
      'A Sefaz recusa quando o número já foi usado na mesma série. Ajustar a numeração para o último número + 1.',
    body: `## O que acontece
Rejeição "Duplicidade de NF-e, com diferença na chave de acesso" ao emitir a nota de um produto.

## Por que acontece
A numeração é única por CNPJ e série. Uma nota emitida fora do Vereda ocupa um número que o sistema não conhece.

## Como resolver
1. Pedir à contabilidade o número e a série da última nota emitida.
2. Abrir **Fiscal > Numeração**.
3. Conferir a série e informar o último número + 1.
4. Emitir a nota de novo.

## Dica
Na chave de acesso, as posições 23 a 25 são a série e as posições 26 a 34 são o número.`,
    keywords: ['duplicidade', 'numeração', 'sefaz', 'rejeição', 'chave de acesso', 'série'],
    falas: ['já existe uma nota com esse número', 'a sequência das notas pulou', 'diz que o número já foi usado', 'emiti nota em outro programa', 'qual é o próximo número da nota'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'nfse-cpf-tutor',
    title: 'NFS-e recusada por CPF ou CNPJ do tomador',
    category: 'nf',
    summary:
      'A prefeitura confere o documento do tutor. Corrigir o cadastro e emitir de novo.',
    body: `## Como resolver
1. Abrir **Tutores** e procurar o cadastro.
2. Corrigir o CPF ou o CNPJ e salvar.
3. Em **Fiscal > Recusadas**, clicar em **Emitir de novo**.`,
    keywords: ['nfse', 'tomador', 'cpf', 'cnpj', 'documento inválido', 'prefeitura', 'nota de serviço'],
    falas: ['a prefeitura recusou a nota do serviço', 'o documento da pessoa está errado', 'faltou um dígito no CPF', 'nota do banho voltou', 'CNPJ da empresa não é aceito'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'nfse-codigo-servico',
    title: 'NFS-e sem código de serviço',
    category: 'nf',
    summary:
      'Cada serviço da clínica precisa de um código da lista de serviços. Quem confirma o código é a contabilidade.',
    body: `## Como resolver
1. Pedir à contabilidade o código de cada serviço.
2. Abrir **Fiscal > Serviços** e preencher o campo **Código**.
3. Emitir uma nota de valor baixo para testar.`,
    keywords: ['código de serviço', 'lista de serviços', 'nfse', 'banho', 'consulta', 'imposto'],
    falas: ['qual código eu coloco no serviço', 'a cidade pede classificação do serviço', 'pede um número para a consulta', 'tributação do banho e tosa', 'campo do serviço está vazio'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'nfe-cfop-773',
    title: 'Erro 773: operação interna com destinatário de outro estado',
    category: 'nf',
    summary:
      'CFOP que começa com 5 vale dentro do estado; com 6, para outro estado. Quem define o certo é a contabilidade.',
    body: `## Como resolver
1. Ver o estado do endereço do tutor.
2. Trocar o CFOP da venda por um que comece com 6.
3. Confirmar com a contabilidade antes de emitir.`,
    keywords: ['cfop', '773', 'interestadual', 'outro estado', 'uf'],
    falas: ['cliente mora em outro estado', 'enviei ração para fora do estado', 'venda pelo correio ou transportadora', 'nota para São Paulo não sai', 'erro de operação interna'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'fin-boleto-juros',
    title: 'Boleto vencido sai com juros e multa',
    category: 'financeiro',
    summary:
      'Ao gerar a segunda via, o valor é recalculado com a regra de atraso da clínica.',
    body: `## Por que acontece
A clínica pode cobrar juros e multa depois do vencimento. A segunda via já sai com o valor atualizado.

## Como resolver
1. Para mudar a regra, abrir **Caixa > Regras de atraso**.
2. Cancelar o boleto antigo.
3. Gerar a segunda via.`,
    keywords: ['boleto', 'juros', 'multa', 'vencido', 'segunda via', 'cobrança'],
    falas: ['o valor aumentou depois do vencimento', 'pagou com atraso', 'quero tirar a multa', 'cobrou a mais', 'acréscimo por dia'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'fin-estorno-cartao',
    title: 'Devolver um pagamento feito no cartão',
    category: 'financeiro',
    summary:
      'O estorno é pedido no Vereda, mas o prazo para aparecer na fatura é da operadora do cartão.',
    body: `## Como resolver
1. Abrir **Caixa > Recebimentos** e escolher o pagamento.
2. Clicar em **Estornar** e informar o motivo.
3. Enviar o comprovante ao tutor.

## Atenção
Estorno parcial só funciona no crédito à vista.`,
    keywords: ['estorno', 'cartão', 'devolver', 'reembolso', 'cancelar pagamento', 'operadora'],
    falas: ['passou duas vezes na maquininha', 'cobrei em dobro', 'cobrei o valor errado', 'a pessoa quer o dinheiro de volta', 'desfazer uma venda no débito ou crédito'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'app-notificacoes',
    title: 'App não avisa sobre novos agendamentos',
    category: 'app',
    summary:
      'Quase sempre é a permissão de notificações do celular ou o modo de economia de bateria.',
    body: `## Como resolver
1. Pedir para a pessoa abrir os ajustes do celular e permitir as notificações do Vereda.
2. Tirar o app da economia de bateria.
3. No app, abrir **Perfil > Avisos** e tocar em **Enviar teste**.`,
    keywords: ['notificação', 'aviso', 'alerta', 'push', 'celular', 'bateria'],
    falas: ['o telefone não toca', 'o celular fica mudo', 'não chega mensagem de consulta nova', 'só vejo quando abro', 'parou de avisar a agenda'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'app-sincronizacao',
    title: 'Atendimento feito sem internet não aparece no computador',
    category: 'app',
    summary:
      'O app guarda o que foi feito offline e envia quando a conexão volta. Abrir o app com internet e aguardar o envio.',
    body: `## Como resolver
1. Conectar o celular ao wi-fi e abrir o app.
2. Conferir em **Perfil > Pendências** se ainda há itens para enviar.
3. Atualizar a página no computador.

## Atenção
Desinstalar o app antes do envio apaga o que estava guardado.`,
    keywords: ['sincronização', 'offline', 'sem internet', 'não aparece', 'pendências', 'envio'],
    falas: ['sem sinal no sítio', 'sumiu o que eu lancei', 'não subiu para o sistema', 'atendi na rua e não salvou', 'tablet e computador diferentes'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'app-exame-pesado',
    title: 'Imagem de exame não carrega no app',
    category: 'app',
    summary:
      'Arquivos acima de 20 MB não são aceitos. Reduzir o arquivo ou enviar pelo computador.',
    body: `## Como resolver
1. Conferir o tamanho do arquivo.
2. Se passar de 20 MB, exportar a imagem em qualidade menor.
3. Arquivos maiores podem ser enviados pelo computador, em **Prontuário > Exames**.`,
    keywords: ['exame', 'imagem', 'raio-x', 'arquivo', 'tamanho', 'carregar'],
    falas: ['a foto fica girando', 'não consigo anexar', 'ultrassom ou radiografia não sobe', 'o vídeo não envia', 'PDF do laboratório dá erro'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'age-horario-duplo',
    title: 'Dois pacientes no mesmo horário',
    category: 'tarefas',
    summary:
      'A agenda permite encaixe quando a opção está ligada. Desligar o encaixe impede novos conflitos.',
    body: `## Como resolver
1. Remarcar um dos pacientes, arrastando o horário na agenda.
2. Abrir **Agenda > Regras** e desligar **Permitir encaixe**.
3. Se só um profissional aceita encaixe, ligar a opção apenas no perfil dele.`,
    keywords: ['agenda', 'horário', 'conflito', 'encaixe', 'duplicado', 'remarcar'],
    falas: ['marcaram dois ao mesmo tempo', 'o sistema deixou encaixar', 'bateu o horário', 'duas pessoas chegaram juntas', 'agendaram em cima de outro'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'age-vacina-lembrete',
    title: 'Lembrete de vacina não foi criado',
    category: 'tarefas',
    summary:
      'O lembrete nasce do protocolo da vacina. Sem protocolo, a ficha não calcula a próxima dose.',
    body: `## Como resolver
1. Abrir a ficha do paciente e ver a aba **Vacinas**.
2. Escolher o **Protocolo** da vacina aplicada.
3. Salvar e conferir a data da próxima dose.`,
    keywords: ['vacina', 'lembrete', 'próxima dose', 'protocolo', 'reforço', 'ficha'],
    falas: ['não avisou que a vacina ia vencer', 'quando é a segunda dose', 'o reforço não aparece', 'antirrábica do ano que vem', 'a carteirinha não mostra a data'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'age-retorno-gratis',
    title: 'Marcar retorno sem cobrar nova consulta',
    category: 'tarefas',
    summary:
      'Usar o tipo Retorno, que fica ligado à consulta original e não gera cobrança dentro do prazo.',
    body: `## Como fazer
1. Abrir a consulta original.
2. Clicar em **Marcar retorno** e escolher a data.
3. Conferir se o valor ficou zerado.

## Prazo
O padrão é de 15 dias. Para mudar, abrir **Agenda > Regras**.`,
    keywords: ['retorno', 'consulta', 'cobrança', 'gratuito', 'prazo', 'revisão'],
    falas: ['voltou para mostrar o exame', 'tirar os pontos sem pagar', 'não era para cobrar de novo', 'reavaliação depois da cirurgia', 'segunda visita do mesmo problema'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'perm-perfis',
    title: 'Diferença entre recepção, veterinário e administrador',
    category: 'permissoes',
    summary:
      'Recepção cuida da agenda e do caixa do dia; veterinário acessa prontuários; administrador vê tudo.',
    body: `## Perfis
- **Recepção:** agenda, tutores e caixa do dia.
- **Veterinário:** agenda própria e prontuários.
- **Administrador:** relatórios, equipe, fiscal e todo o caixa.

## Dica
Dá para criar um perfil próprio em **Equipe > Perfis**.`,
    keywords: ['perfil', 'recepção', 'veterinário', 'administrador', 'permissão', 'acesso'],
    falas: ['o que cada um pode ver', 'quem pode mexer no dinheiro', 'estagiário não pode abrir isso', 'a secretária vê os relatórios', 'limitar funcionário'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'perm-nova-senha',
    title: 'Pessoa da equipe esqueceu a senha',
    category: 'permissoes',
    summary:
      'Cada pessoa troca a própria senha pelo link enviado por e-mail. Nunca pedir senha pelo chat.',
    body: `## Como resolver
1. Na tela de entrada, clicar em **Esqueci minha senha**.
2. Abrir o link recebido por e-mail em até 30 minutos.
3. Se o e-mail estiver errado, o administrador corrige em **Equipe**.`,
    keywords: ['senha', 'esqueci', 'login', 'entrar', 'link', 'e-mail'],
    falas: ['não consigo entrar', 'não lembro como acessa', 'diz usuário ou senha inválida', 'trocou de aparelho e perdeu a conta', 'funcionário novo não entra'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'est-lote-vencido',
    title: 'Produto com lote vencido bloqueia a venda',
    category: 'estoque',
    summary:
      'O Vereda impede a saída de lote vencido. Dar baixa no lote e usar outro dentro da validade.',
    body: `## Como resolver
1. Abrir **Estoque > Lotes** e filtrar por **Vencidos**.
2. Dar baixa com o motivo **Validade**.
3. Escolher outro lote na venda.`,
    keywords: ['lote', 'validade', 'vencido', 'remédio', 'bloqueio', 'baixa'],
    falas: ['o caixa não deixa passar o remédio', 'passou da data', 'venceu na prateleira', 'jogar fora medicamento', 'travou na hora de vender'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'est-dose-fracionada',
    title: 'Baixar do estoque só a dose usada',
    category: 'estoque',
    summary:
      'Produtos fracionados saem em ml ou comprimidos, não em caixas. É preciso informar quanto vem em cada embalagem.',
    body: `## Como configurar
1. Abrir o produto e marcar **Vender fracionado**.
2. Informar a unidade e quanto vem na embalagem.
3. No atendimento, lançar a quantidade usada.`,
    keywords: ['dose', 'fracionado', 'ml', 'comprimido', 'quantidade', 'frasco'],
    falas: ['usei meio frasco', 'usei uma parte da ampola', 'descontou a caixa inteira', 'vendo comprimido solto', 'a contagem do estoque não bate'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'chat-fora-horario',
    title: 'Mensagem automática fora do horário não é enviada',
    category: 'chat',
    summary:
      'A resposta automática depende do horário de funcionamento cadastrado e do fuso da clínica.',
    body: `## Como resolver
1. Abrir **Conversas > Horários** e conferir os dias e as horas.
2. Conferir o fuso horário da clínica.
3. Ligar **Responder fora do horário** e mandar uma mensagem de teste.`,
    keywords: ['resposta automática', 'robô', 'fora do horário', 'noite', 'fim de semana', 'ausência'],
    falas: ['escrevem de madrugada e não respondemos', 'domingo ninguém responde', 'avisar que estamos fechados', 'feriado', 'o recado automático não sai'],
    updatedAt: '2026-12-18',
  },
  {
    id: 'chat-conversa-sem-dono',
    title: 'Conversas paradas sem ninguém responsável',
    category: 'chat',
    summary:
      'Conversa nova fica na fila até alguém assumir. A distribuição automática resolve quando a equipe esquece.',
    body: `## Como resolver
1. Abrir **Conversas > Fila** e clicar em **Assumir**.
2. Para distribuir sozinho, ligar **Distribuição automática**.
3. Marcar quem está disponível em cada turno.`,
    keywords: ['fila', 'conversa', 'responsável', 'distribuição', 'assumir', 'atendente'],
    falas: ['ninguém atende a mensagem', 'cliente esperando há horas', 'cada um acha que é do outro', 'dividir as mensagens entre a equipe', 'ninguém viu o WhatsApp'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'atd-resposta-boa',
    title: 'Como escrever uma resposta clara',
    category: 'atendimento',
    summary:
      'Nome da pessoa, causa em linguagem simples, passos numerados e confirmação no final.',
    body: `## Estrutura
1. Cumprimentar e repetir o problema com as palavras da pessoa.
2. Explicar a causa sem jargão.
3. Dar os passos na ordem em que aparecem na tela.
4. Perguntar se deu certo antes de encerrar.`,
    keywords: ['resposta', 'avaliação', 'csat', 'atendimento', 'tom', 'clareza'],
    falas: ['minha mensagem soa grossa', 'não entendem o que escrevo', 'como explicar melhor', 'texto pronto para responder', 'ser mais educado'],
    updatedAt: '2026-11-27',
  },
  {
    id: 'atd-copia-dados',
    title: 'Tutor pede uma cópia dos próprios dados',
    category: 'atendimento',
    summary:
      'É um direito da LGPD. Confirmar a identidade e gerar o arquivo pelo cadastro do tutor.',
    body: `## Como resolver
1. Confirmar a identidade de quem pediu.
2. Abrir o cadastro em **Tutores** e clicar em **Exportar dados**.
3. Enviar o arquivo ao e-mail cadastrado.`,
    keywords: ['lgpd', 'dados pessoais', 'cópia', 'exportar', 'privacidade', 'prontuário'],
    falas: ['quer tudo que temos dele', 'pediu o histórico inteiro', 'mudou de clínica e quer os papéis', 'quais informações guardamos', 'mandar o cadastro para a pessoa'],
    updatedAt: '2026-12-18',
  },
]
