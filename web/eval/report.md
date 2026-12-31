# Avaliação da busca

Casos: **90** · gerado em 2026-12-31

**Teste** = perguntas nunca usadas para ajustar a busca (medem generalização). **Ajuste** = perguntas usadas para escolher sinônimos e palavras vazias. **Pesos** = perguntas usadas para escolher os pesos da segunda etapa.

| Versão | Conjunto | Top-1 | Top-3 | MRR |
|---|---|---|---|---|
| BM25 + sinônimos | Teste (26) | 69.2% | 80.8% | 0.751 |
| BM25 + sinônimos | Ajuste (24) | 95.8% | 100.0% | 0.979 |
| BM25 + sinônimos | Pesos (40) | 35.0% | 50.0% | 0.430 |

## Quando ele diz que não sabe

As 30 perguntas de teste sem resposta nos guias, junto com as de teste que têm.

| Busca | Certas entre as que respondeu | Respondeu certo | Respondeu errado | Recusou o que não tem nos guias |
|---|---|---|---|---|
| Por palavras | 88.9% (seria 32.1% respondendo tudo) | 8 de 26 | 0 de 26 | 29 de 30 |

**Por palavras.** Respondeu sem ter o guia: quando começa o carnaval. Tinha o guia certo e não confiou: emiti pelo emissor gratuito e agora a numeração bate com uma nota antiga; o tutor pagou atrasado e reclamou que o valor do boleto aumentou; passei o valor errado na maquininha e quero devolver o dinheiro; o celular da doutora não toca quando entra um agendamento; a agenda aceitou dois atendimentos às 10h para a mesma veterinária; o sistema não avisou a data da segunda dose do filhote; quem trabalha no balcão pode abrir os relatórios?; a funcionária nova não consegue entrar, perdeu o acesso; a validade do antibiótico passou e o caixa travou na venda; usei meia ampola e o estoque descontou a caixa inteira.

## Onde errou: BM25 + sinônimos · teste

| Pergunta | Esperado | Veio primeiro | Posição |
|---|---|---|---|
| vendi uma coleira para Minas e a nota deu problema de cfop | nfe-cfop-773 | nfe-duplicidade | 3 |
| fiz a consulta em casa sem sinal e o prontuário não subiu | app-sincronizacao | age-retorno-gratis | não achou |
| a foto do ultrassom fica rodando e não envia | app-exame-pesado | app-sincronizacao | não achou |
| não quero mais que encaixem paciente em cima de outro | age-horario-duplo | nfe-cfop-773 | 2 |
| o cachorro volta semana que vem só para tirar os pontos, não pode cobrar de novo | age-retorno-gratis | age-horario-duplo | 5 |
| quem escreve de madrugada fica sem retorno nenhum | chat-fora-horario | age-retorno-gratis | não achou |
| os clientes mandam mensagem e nenhum atendente pega | chat-conversa-sem-dono | chat-fora-horario | 2 |
| um cliente quer saber tudo que guardamos sobre ele | atd-copia-dados | perm-perfis | não achou |

## Onde errou: BM25 + sinônimos · ajuste

| Pergunta | Esperado | Veio primeiro | Posição |
|---|---|---|---|
| como faço para o retorno não gerar cobrança | age-retorno-gratis | fin-boleto-juros | 2 |

## Onde errou: BM25 + sinônimos · pesos

| Pergunta | Esperado | Veio primeiro | Posição |
|---|---|---|---|
| o sistema antigo soltou umas notinhas e agora a sequência não casa | nfe-duplicidade | fin-boleto-juros | 2 |
| o município pede um número que classifica a consulta e eu não sei qual é | nfse-codigo-servico | nfe-duplicidade | 4 |
| a tosa não tem classificação tributária preenchida | nfse-codigo-servico | — | não achou |
| mandei um pacote de petisco para o Paraná e a emissão travou | nfe-cfop-773 | — | não achou |
| venda pelo correio para fora de Goiás não passa | nfe-cfop-773 | chat-fora-horario | 3 |
| o tutor atrasou quatro dias e reclamou que o valor mudou | fin-boleto-juros | age-retorno-gratis | 3 |
| dá para tirar o acréscimo de quem paga atrasado? | fin-boleto-juros | app-notificacoes | não achou |
| debitou em dobro na maquininha do balcão | fin-estorno-cartao | — | não achou |
| só descubro que tenho paciente quando abro o programa | app-notificacoes | age-horario-duplo | não achou |
| preenchi tudo no sítio e na clínica não tem nada | app-sincronizacao | perm-perfis | não achou |
| a radiografia gira, gira e não entra | app-exame-pesado | — | não achou |
| tentei anexar o vídeo do ultrassom e deu falha | app-exame-pesado | atd-resposta-boa | não achou |
| duas famílias chegaram juntas para as dez horas | age-horario-duplo | chat-fora-horario | não achou |
| apliquei a antirrábica e o tutor não vai ser avisado ano que vem | age-vacina-lembrete | est-dose-fracionada | não achou |
| o sistema quer cobrar de novo de quem veio mostrar o resultado | age-retorno-gratis | nfe-duplicidade | 2 |
| a moça do balcão pode abrir prontuário? | perm-perfis | atd-copia-dados | 2 |
| quero que o estagiário não mexa no dinheiro | perm-perfis | — | não achou |
| o doutor trocou de celular e não lembra como acessa | perm-nova-senha | app-notificacoes | não achou |
| o antibiótico passou da data e o caixa não finaliza | est-lote-vencido | perm-perfis | não achou |
| preciso jogar fora umas ampolas antigas e tirar do sistema | est-lote-vencido | chat-fora-horario | não achou |
| usei metade da ampola e descontou uma inteira | est-dose-fracionada | — | não achou |
| de domingo as pessoas escrevem e ninguém avisa que estamos fechados | chat-fora-horario | app-notificacoes | 6 |
| tem gente esperando há horas e cada um acha que o outro vai responder | chat-conversa-sem-dono | chat-fora-horario | 8 |
| como divido os contatos entre a equipe sozinho? | chat-conversa-sem-dono | perm-perfis | 2 |
| minhas mensagens parecem grosseiras, como melhoro? | atd-resposta-boa | — | não achou |
| o dono do cachorro quer o histórico completo que temos dele | atd-copia-dados | age-horario-duplo | não achou |
