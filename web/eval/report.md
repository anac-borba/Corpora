# Avaliação da busca

Casos: **50** · gerado em 2026-12-22

**Teste** = perguntas nunca usadas para ajustar a busca (medem generalização). **Ajuste** = perguntas usadas para escolher sinônimos e palavras vazias.

| Versão | Conjunto | Top-1 | Top-3 | MRR |
|---|---|---|---|---|
| BM25 + sinônimos | Teste (26) | 80.8% | 96.2% | 0.879 |
| BM25 + sinônimos | Ajuste (24) | 95.8% | 100.0% | 0.979 |

## Onde errou: BM25 + sinônimos · teste

| Pergunta | Esperado | Veio primeiro | Posição |
|---|---|---|---|
| o relatório que o técnico fez no app não chegou no computador | app-sincronizacao | est-colaborador-negativo | 3 |
| preciso de um formulário para cada aparelho de ar condicionado dentro da mesma ordem de serviço | tar-questionario-equipamento | nfse-lc116 | 5 |
| as respostas do formulário desapareceram da ordem de serviço | tar-questionario-sumiu | nfse-serie-rps | 2 |
| dá para clonar uma OS mantendo as fotos que o técnico tirou? | tar-duplicar-com-respostas | est-colaborador-negativo | 3 |
| em que momento o produto sai do estoque? | est-modalidades | est-colaborador-negativo | 2 |

## Onde errou: BM25 + sinônimos · ajuste

| Pergunta | Esperado | Veio primeiro | Posição |
|---|---|---|---|
| ontem o relatório estava com o questionário respondido e hoje sumiu | tar-questionario-sumiu | tar-questionario-equipamento | 2 |
