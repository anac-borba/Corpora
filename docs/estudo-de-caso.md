# Estudo de caso: Corpora

**Base de conhecimento com busca e IA para analistas de suporte.**
Ana Clara Alcântara · Engenharia de Computação · 2026

## Contexto

A ideia veio do meu estágio em suporte técnico num SaaS. O cliente chega pelo chat com problemas de áreas muito diferentes, e a resposta certa nem sempre está escrita em algum lugar.

Este repositório é um projeto pessoal e não usa conteúdo da empresa. Os guias, as perguntas e o sistema que eles descrevem, o Vereda, são inventados.

## O problema

- As respostas ficam espalhadas entre conversas, planilhas e a memória de quem tem mais experiência.
- Casos já resolvidos voltam a ser investigados do zero.
- Quem está começando depende de perguntar para alguém, e isso atrasa o atendimento.

## O que construí

Comecei com uma página simples para guardar guias, que virou esta ferramenta:

1. **Guias por área**, com o caminho das telas em passos.
2. **Busca que entende o jeito que o cliente escreve**: "marcaram dois cachorros no mesmo horário" encontra o guia de conflito na agenda.
3. **Resposta em passos, com fontes e confiança**, para saber quando confiar e quando investigar mais.
4. **Rascunho de resposta ao cliente**, pronto para revisar e copiar.
5. **👍 / 👎** em cada resposta, alimentando a lista de lacunas.
6. **"Para estudar"**: o que a busca não cobre bem vira uma lista de lacunas, e cada lacuna resolvida vira um guia novo.

## Decisões técnicas

| Decisão | Por quê |
|---|---|
| BM25 por campos em vez de começar com embeddings | Rápido, determinístico, testável e sem custo. Serviu de base para medir qualquer melhoria. |
| Avaliação automática antes de otimizar | Sem números, "ficou melhor" é opinião. Com Top-1, Top-3 e MRR no CI, cada mudança é medida. |
| Embeddings no navegador como busca híbrida opcional | Ganho de entendimento sem servidor nem custo; os vetores dos guias são calculados no build. |
| Anonimização antes de salvar ou enviar | Mensagens de suporte trazem CPF, CNPJ, telefone e até senhas. |
| Markdown renderizado como elementos React | O conteúdo dos guias nunca vira código na página. |

## Resultados

- **Busca por palavras:** 95,8% em 1º lugar no conjunto de ajuste. No conjunto de **teste**, com perguntas nunca usadas para ajuste, 69,2% em 1º e 80,8% entre os 3 primeiros. A diferença mostra onde a busca por palavras para.
- **Busca em duas etapas:** no teste, a híbrida acertou 76,9% em 1º lugar. Com a segunda etapa, que compara a pergunta com cada trecho dos guias, foram 80,8% em 1º e 92,3% entre os 3 primeiros, uma pergunta a mais. Os números são gerados no CI e publicados na aba "Avaliação da IA" da demo.

## O que aprendi

- Medir antes de otimizar: a maior melhoria veio de uma lista de palavras vazias, não de um modelo maior.
- Projetar para o usuário real: a analista cola a mensagem do cliente do jeito que veio, com erros e gírias.
- Privacidade não é detalhe: dados de cliente precisam sair do texto antes de qualquer outra etapa.

## Próximos passos

- Aumentar o conjunto de teste com perguntas escritas por outras pessoas.
- Sincronização entre dispositivos.
