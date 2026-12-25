# Corpora 光

[![web](https://github.com/anac-borba/Corpora/actions/workflows/web.yml/badge.svg)](https://github.com/anac-borba/Corpora/actions/workflows/web.yml)
![testes](https://anac-borba.github.io/Corpora/badges/tests.svg)
![cobertura](https://anac-borba.github.io/Corpora/badges/coverage.svg)
[![CodeQL](https://github.com/anac-borba/Corpora/actions/workflows/codeql.yml/badge.svg)](https://github.com/anac-borba/Corpora/actions/workflows/codeql.yml)
![WCAG 2.1 AA](https://img.shields.io/badge/acessibilidade-WCAG%202.1%20AA-2e7d32)
![licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-555)

*Read in English: [README.en.md](README.en.md)*

**Base de conhecimento com busca e IA para analistas de suporte.** A analista cola a mensagem do cliente e o Corpora encontra o guia certo, monta a resposta em passos e mostra o quanto confia nela. O que ele não sabe vira uma lista "Para estudar", para a base crescer com os atendimentos.

Nasceu do meu dia a dia como estagiária de suporte técnico num SaaS de gestão de equipes de campo: as respostas estavam espalhadas entre Discord, planilhas e a cabeça dos analistas mais experientes.

<p align="center">
  <a href="https://anac-borba.github.io/Corpora/"><b>▶ Testar a demo</b></a> · instalável como app · funciona offline · dados fictícios
</p>

![Demonstração do Corpora](docs/demo.gif)

| Por que essa resposta? | Avaliação da IA | Guia em passos |
|---|---|---|
| ![Explicação](docs/explicacao.png) | ![Avaliação](docs/avaliacao.png) | ![Guia](docs/guia.png) |

## O que ele faz

- **Perguntas de exemplo** na tela inicial: um clique e a resposta aparece.
- **Rascunho de resposta ao cliente**: a mensagem pronta, no tom do atendimento (cumprimento, causa, passos e confirmação), para revisar e copiar.
- **👍 / 👎 em cada resposta**: o que é marcado como errado vai para "Para estudar", e as métricas mostram a aprovação real de uso.
- **Editor de guias** com prévia, importação e exportação em arquivo.
- **Busca rápida (Ctrl/⌘ + K)** por guias e telas, de qualquer lugar do app.
- **Painel "Por que essa resposta?"**: mostra o que o Corpora entendeu da pergunta, os sinônimos que usou, quanto cada palavra somou na nota de cada guia e como chegou na confiança.
- **Busca híbrida opcional**: um modelo de embeddings (multilingual-e5-small) roda no próprio navegador e entende o sentido da frase; o resultado é fundido ao BM25 por Reciprocal Rank Fusion.
- **Busca BM25 por campos**, com normalização de português (acentos, plurais, `check-in`), sinônimos do domínio ("robô" → chatbot, "máquina" → equipamento) e explicação de quais termos bateram.
- **Resposta com fontes e confiança**: cita os guias usados e calcula a confiança pela cobertura da pergunta e pela distância entre o 1º e o 2º resultado.
- **Duas formas de responder, ambas grátis**: local (offline, só com os guias) ou com a camada gratuita do Gemini, usando a chave da própria pessoa. Se a IA falhar, cai para a local e diz o motivo.
- **Aviso de erro sem dados**: se a versão web quebrar, ela manda ao meu [monitor de erros](https://github.com/anac-borba/monitor-de-erros) só o tipo do erro, a mensagem sem os trechos entre aspas e o ponto do código. Perguntas, guias e cliques não vão.
- **Anonimização antes de tudo**: CPF, CNPJ (inclusive o novo, com letras), e-mail, telefone, cartão, linha digitável, chave de acesso de nota e senhas saem do texto antes de ser salvo ou enviado.
- **Passo a passo interativo**: qualquer lista com 3 ou mais passos vira um cartão navegável (teclado e leitor de tela incluídos).
- **Métricas de uso**: perguntas por dia, confiança média, guias mais abertos e lacunas da base.
- **Instalável e offline (PWA)**: vira app no celular ou no computador e continua funcionando sem internet.

## Como sei que a busca funciona

`web/eval/` tem perguntas reais de clientes (reescritas e anonimizadas) com o guia esperado. O script mede **Top-1**, **Top-3** e **MRR** a cada commit, compara a busca por palavras com a híbrida e publica o resultado na aba **Avaliação da IA** da demo. Se o Top-3 cair abaixo de 90%, o build falha.

As 50 perguntas são divididas em dois conjuntos:

- **Ajuste (24):** usadas para escolher sinônimos e palavras vazias.
- **Teste (26):** escritas antes de rodar a busca e **nunca usadas para ajustar nada**. Medem como ela se sai com perguntas novas.

Conjunto de **teste** (26 perguntas novas):

| Busca | Top-1 | Top-3 | MRR |
|---|---|---|---|
| Por palavras (BM25 + sinônimos) | 80,8% | 96,2% | 0,879 |
| Só por significado (embeddings) | **88,5%** | 96,2% | **0,922** |
| Híbrida (as duas juntas) | 80,8% | **100%** | 0,897 |

No conjunto de ajuste, as três ficam entre 91,7% e 95,8% no Top-1 e acertam 100% no Top-3.

A diferença entre os conjuntos é esperada e é o que a divisão serve para mostrar. Os erros do BM25 no teste são de vocabulário ("formulário" no lugar de "questionário", "clonar" no lugar de "duplicar"). A busca por significado resolve vários deles e acerta mais de primeira; a híbrida é a única que coloca o guia certo entre os três primeiros em todas as perguntas, que é o que importa para quem atende, porque o app mostra os três. Com 26 perguntas, uma pergunta vale 3,8 pontos, então as diferenças são indicativas, não definitivas. Números gerados no CI em 23/12/2026, também na aba **Avaliação da IA**.

Evolução no conjunto de ajuste: 83,3% → 87,5% (sinônimos) → 95,8% (palavras vazias do português falado).

## Qualidade

- **97 testes de unidade** cobrindo busca, anonimização, respostas, rascunho, editor, métricas, validação de dados e tela de erro (~86% das linhas da camada de lógica; o selo mostra o número atual).
- **Testes de ponta a ponta com Playwright** em desktop e celular: um navegador de verdade clica nas perguntas de exemplo, gera rascunho, cria um guia e usa o Ctrl+K a cada commit.
- **Lint, checagem de tipos, avaliação da busca e Lighthouse** no CI. Em pull requests, o app buildado fica disponível para baixar como prévia.

## Arquitetura

```mermaid
flowchart LR
  Q[Mensagem do cliente] --> A[Anonimização]
  A --> T[Tokenização PT-BR + sinônimos]
  T --> S[Índice BM25F]
  Q --> E[Embeddings e5 no navegador]
  S & E --> F[Fusão RRF]
  F --> C{Provedor}
  C -->|local| L[Resposta com os guias]
  C -->|Gemini grátis| G[LLM com os guias como contexto]
  G -. erro .-> L
  L & G --> R[Resposta + fontes + confiança]
  R --> M[Métricas e Para estudar]
```

```
web/                 App React + TypeScript + Vite
  src/lib/text.ts      normalização, stemming, sinônimos
  src/lib/search.ts    índice BM25F e confiança
  src/lib/semantic.ts  embeddings, similaridade e fusão RRF
  src/lib/anonymize.ts remoção de dados pessoais
  src/lib/ai.ts        provedores de resposta (local / Gemini)
  src/lib/store.ts     persistência local atrás de uma interface
  src/components/      telas, Markdown seguro e passo a passo
  eval/                casos de avaliação e script de métricas
triagem/             Classificador em Python e função AWS Lambda
desktop/             App de desktop (Electron) para Mac e Windows
```

### Decisões

- **BM25 primeiro, embeddings como opção.** O BM25 roda em milissegundos, é determinístico e não baixa nada. Os embeddings entram como busca híbrida opcional, porque pesam ~120 MB; a avaliação diz se vale a pena, com números.
- **Vetores dos guias calculados no build.** No navegador só a pergunta vira vetor, então a busca semântica responde rápido depois do primeiro carregamento.
- **Markdown renderizado como elementos React**, sem `innerHTML`: o conteúdo dos guias nunca vira código na página.
- **Persistência atrás de uma interface** (`store.ts`): hoje é `localStorage`; trocar por um banco não mexe nas telas.
- **Zero custo**: GitHub Pages para hospedar, GitHub Actions para CI e IA opcional na camada gratuita.

## Triagem em lote com Python e AWS

A pasta [`triagem/`](triagem/README.md) classifica uma planilha de chamados por área. Ela roda no computador e está pronta para publicar na AWS, onde um CSV enviado ao S3 aciona uma função Lambda. O programa remove dados pessoais, classifica cada mensagem e separa as dúvidas para revisão humana. No conjunto de teste, acertou a área de 24 das 26 perguntas, e os 2 erros caíram na revisão.

## Rodar localmente

```bash
cd web
npm install
npm run dev      # http://localhost:5173
npm run check    # lint + tipos + testes + avaliação
```

## Robustez

- **Tela de erro amigável**: se uma parte do app quebrar, só ela cai; guias e anotações continuam salvos.
- **Dados validados** com zod: o que vem do navegador ou de um arquivo importado é conferido, e item inválido é descartado sem derrubar o resto. Há migração entre versões do armazenamento.
- **Funciona offline**, com aviso explicando o que continua disponível.
- **IA em segundo plano**: o modelo de embeddings roda num Web Worker, sem travar a tela.
- **Content-Security-Policy**: o app só executa código próprio e só fala com o modelo e o Gemini.
- **Acessibilidade testada** a cada push com axe (WCAG 2.1 AA), no desktop e no celular.
- **Orçamento de tamanho**: o CI falha se o código inicial passar de 130 kB (gzip).
- **Segurança automática**: CodeQL analisa o código e o Dependabot mantém as dependências em dia.

Veja o [histórico de versões](CHANGELOG.md) e o [guia de contribuição](CONTRIBUTING.md).

## Próximos passos

- Aumentar o conjunto de teste com mais perguntas reais anonimizadas
- Sincronização entre dispositivos
- Prévia com link por pull request (exige conta gratuita em Netlify ou Cloudflare Pages)

Leia o [estudo de caso](docs/estudo-de-caso.md) para a história completa do projeto.

## Licença

MIT
