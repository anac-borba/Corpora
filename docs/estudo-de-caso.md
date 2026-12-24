# Estudo de caso: Corpora

**Base de conhecimento com busca e IA para analistas de suporte.**
Ana Clara Alcântara · Engenharia de Computação · 2026

## Contexto

Trabalho como estagiária de suporte técnico num SaaS de gestão de equipes de campo. O cliente chega pelo chat com problemas de notas fiscais, financeiro, sincronização do app e integrações, e cada caso costuma ter uma regra própria que não está em nenhum manual.

## O problema

- As respostas estavam espalhadas entre Discord, planilhas e a memória dos analistas mais experientes.
- Casos que já tinham sido resolvidos voltavam a ser investigados do zero.
- Quem estava começando dependia de perguntar para alguém, e isso atrasava o atendimento.

## O que construí

Comecei com uma página simples para guardar guias. Ela virou uma ferramenta que eu uso todo dia:

1. **Guias por área**, escritos a partir dos atendimentos reais, com o caminho exato das telas.
2. **Busca que entende o jeito que o cliente escreve**: "o app não deixa abrir outra OS" encontra o guia de tarefa em andamento.
3. **Resposta em passos, com fontes e confiança**, para eu saber quando confiar e quando investigar mais.
4. **Rascunho de resposta ao cliente**, pronto para revisar e copiar.
5. **👍 / 👎** em cada resposta, alimentando a lista de lacunas.
6. **"Para estudar"**: o que a busca não cobre bem vira uma lista de lacunas, e cada lacuna resolvida vira um guia novo.

Depois transformei a ferramenta num projeto aberto, com dados fictícios, para mostrar a engenharia por trás.

## Decisões técnicas

| Decisão | Por quê |
|---|---|
| BM25 por campos em vez de começar com embeddings | Rápido, determinístico, testável e sem custo. Serviu de base para medir qualquer melhoria. |
| Avaliação automática antes de otimizar | Sem números, "ficou melhor" é opinião. Com Top-1, Top-3 e MRR no CI, cada mudança é medida. |
| Embeddings no navegador como busca híbrida opcional | Ganho de entendimento sem servidor nem custo; os vetores dos guias são calculados no build. |
| Anonimização antes de salvar ou enviar | Mensagens de suporte trazem CPF, CNPJ, telefone e até senhas. |
| Markdown renderizado como elementos React | O conteúdo dos guias nunca vira código na página. |

## Resultados

- **Busca por palavras:** no conjunto de ajuste, o acerto em 1º lugar subiu de 83,3% para 95,8%. No conjunto de **teste**, com perguntas nunca usadas para ajuste, ficou em 80,8% em 1º e 96,2% entre os 3 primeiros. A diferença mostra onde a busca por palavras para e por que a híbrida existe.
- **Busca híbrida:** os números são gerados no CI e publicados na aba "Avaliação da IA" da demo.
- **No dia a dia:** a base que uso no trabalho tem mais de 370 guias escritos a partir de atendimentos reais.

<!-- Preencha com números seus, se tiver: tempo médio para achar a resposta antes e depois, atendimentos por dia, nota de avaliação (CSAT). -->

## O que aprendi

- Medir antes de otimizar: a maior melhoria veio de uma lista de palavras vazias, não de um modelo maior.
- Projetar para o usuário real: a analista cola a mensagem do cliente do jeito que veio, com erros e gírias.
- Privacidade não é detalhe: dados de cliente precisam sair do texto antes de qualquer outra etapa.

## Próximos passos

- Aumentar o conjunto de teste com mais perguntas reais anonimizadas.
- Sincronização entre dispositivos.
