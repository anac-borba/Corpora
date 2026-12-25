# Avaliação da busca

Casos: **50** · gerado em 2026-12-25

**Teste** = perguntas nunca usadas para ajustar a busca (medem generalização). **Ajuste** = perguntas usadas para escolher sinônimos e palavras vazias.

| Versão | Conjunto | Top-1 | Top-3 | MRR |
|---|---|---|---|---|
| BM25 + sinônimos | Teste (26) | 69.2% | 80.8% | 0.751 |
| BM25 + sinônimos | Ajuste (24) | 95.8% | 100.0% | 0.979 |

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
