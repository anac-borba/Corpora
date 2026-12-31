# Corpora 光

[![web](https://github.com/anac-borba/Corpora/actions/workflows/web.yml/badge.svg)](https://github.com/anac-borba/Corpora/actions/workflows/web.yml)
![testes](https://anac-borba.github.io/Corpora/badges/tests.svg)
![cobertura](https://anac-borba.github.io/Corpora/badges/coverage.svg)
[![CodeQL](https://github.com/anac-borba/Corpora/actions/workflows/codeql.yml/badge.svg)](https://github.com/anac-borba/Corpora/actions/workflows/codeql.yml)
![WCAG 2.1 AA](https://img.shields.io/badge/acessibilidade-WCAG%202.1%20AA-2e7d32)
![licença MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-555)

*Read in English: [README.en.md](README.en.md)*

**Base de conhecimento com busca e IA para analistas de suporte.** A analista cola a mensagem do cliente e o Corpora encontra o guia certo, monta a resposta em passos e mostra o quanto confia nela. O que ele não sabe vira uma lista "Para estudar", para a base crescer com os atendimentos.

A ideia nasceu do meu estágio em suporte técnico num SaaS, onde as respostas ficavam espalhadas entre conversas, planilhas e a cabeça de quem tinha mais experiência. O conteúdo deste repositório não vem de lá: os guias e as perguntas são de um sistema inventado para clínicas veterinárias, o **Vereda**.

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
- **Busca híbrida opcional**: um modelo de embeddings (multilingual-e5-small) roda no próprio navegador e entende o sentido da frase; o resultado é fundido ao BM25 por Reciprocal Rank Fusion. Depois, uma segunda etapa compara a pergunta com cada trecho dos guias que sobraram e decide a ordem.
- **Conexão com assistentes de IA (MCP)**: o Claude e outros programas consultam os seus guias, só para leitura. Veja [como ligar](#ligar-ao-claude-por-mcp).
- **Busca BM25 por campos**, com normalização de português (acentos, plurais, `check-in`), sinônimos do domínio ("robô" → chatbot, "reembolso" → estorno) e explicação de quais termos bateram.
- **Diz quando não sabe**: se nenhum guia cobre a pergunta, ele mostra o mais parecido sem afirmar nada e anota em "Para estudar". [Veja o quanto ele acerta nisso](#quando-ele-diz-que-não-sabe).
- **Sincronia entre aparelhos, sem servidor**: guias, notas e métricas vão num arquivo cifrado, que só abre com a senha. No Chrome e no Edge, basta deixar o arquivo numa pasta que os aparelhos veem.
- **Resposta com fontes e confiança**: cita os guias usados e calcula a confiança pela cobertura da pergunta e pela distância entre o 1º e o 2º resultado.
- **Duas formas de responder, ambas grátis**: local (offline, só com os guias) ou com a camada gratuita do Gemini, usando a chave da própria pessoa. Se a IA falhar, cai para a local e diz o motivo.
- **Aviso de erro sem dados**: se a versão web quebrar, ela manda ao meu [monitor de erros](https://github.com/anac-borba/monitor-de-erros) só o tipo do erro, a mensagem sem os trechos entre aspas e o ponto do código. Perguntas, guias e cliques não vão.
- **Anonimização antes de tudo**: CPF, CNPJ (inclusive o novo, com letras), e-mail, telefone, cartão, linha digitável, chave de acesso de nota e senhas saem do texto antes de ser salvo ou enviado.
- **Passo a passo interativo**: qualquer lista com 3 ou mais passos vira um cartão navegável (teclado e leitor de tela incluídos).
- **Métricas de uso**: perguntas por dia, confiança média, guias mais abertos e lacunas da base.
- **Instalável e offline (PWA)**: vira app no celular ou no computador e continua funcionando sem internet.

## Como sei que a busca funciona

`web/eval/` tem 90 perguntas fictícias, escritas para este projeto, com o guia esperado. O script mede **Top-1**, **Top-3** e **MRR** a cada commit, compara a busca por palavras com a híbrida e publica o resultado na aba **Avaliação da IA** da demo. Se o Top-3 da busca por palavras cair abaixo de 75%, o build falha.

As perguntas são divididas em três conjuntos:

- **Ajuste (24):** usadas para escolher sinônimos e palavras vazias.
- **Pesos (40):** usadas só para escolher quanto vale cada parte da segunda etapa.
- **Teste (26):** escritas antes de rodar a busca, com palavras diferentes das que estão nos guias, e **nunca usadas para ajustar nada**.

Conjunto de **teste** (26 perguntas novas):

| Busca | Top-1 | Top-3 | MRR |
|---|---|---|---|
| Por palavras (BM25 + sinônimos) | 69,2% | 80,8% | 0,751 |
| Só por significado (embeddings) | 80,8% | **96,2%** | 0,865 |
| Híbrida (as duas juntas) | 76,9% | 88,5% | 0,844 |
| Duas etapas (híbrida e reordenação por trecho) | **80,8%** | 92,3% | **0,873** |

No conjunto de ajuste, as quatro ficam entre 95,8% e 100% no Top-1 e acertam 100% no Top-3.

A diferença entre os conjuntos é esperada: as perguntas de teste foram escritas com palavras que não estão nos guias, como "maquininha" no lugar de "cartão". Nelas, a parte por palavras da híbrida empurra para cima guias errados, e a segunda etapa corrige isso. Nas 40 perguntas dos pesos, ainda mais difíceis, o acerto em 1º lugar foi de 50% na híbrida para 60% com as duas etapas. O modelo dá resultados um pouco diferentes em cada computador: em outra rodada, a híbrida ficou em 73,1% e as duas etapas em 76,9%. Nas duas, a diferença no teste foi de uma pergunta. Mesmo assim, a busca por palavras continua sendo o padrão, porque é instantânea e não baixa nada. Com 26 perguntas, uma pergunta vale 3,8 pontos, então as diferenças são indicativas, não definitivas. Números gerados no CI em 30/12/2026, também na aba **Avaliação da IA**.

### Com perguntas que não são minhas

Quem escreve a pergunta sabendo o que está no guia usa as mesmas palavras, e a nota sai melhor do que seria. Por isso, outro modelo de IA escreve as perguntas de teste ([`web/eval/escrever.mjs`](web/eval/escrever.mjs), no GitHub Actions). Ele recebe só a situação, sem ver os guias, e faz o papel de uma recepcionista com pressa, uma veterinária, o dono da clínica ou alguém na primeira semana. Entram todas as perguntas, até as confusas.

A primeira leva, do Gemma 3, mostrou o que faltava: os guias não tinham as palavras de quem pergunta, e "tá", "urgente" e "me ajuda" contavam como parte do problema. Cada guia ganhou um campo com o jeito como o cliente fala, e essas palavras deixaram de pesar. Congelei os limites e só então medi com uma segunda leva, do Qwen 2.5, com 80 perguntas que têm guia e 48 que não têm:

| Busca | Responde e acerta | Responde e erra | "Parece ser isto", e era | Responde sem ter guia |
|---|---|---|---|---|
| Por palavras, antes | 17 de 80 | 2 de 80 | não existia | 0 de 48 |
| Por palavras, agora | 40 de 80 | 2 de 80 | 7 | 5 de 48 |
| Duas etapas, agora | 35 de 80 | 1 de 80 | 21 | 0 de 48 |

A resposta de meio-termo mostra os passos e pede para conferir. Ela também aparece em perguntas sem guia: 5 de 48 por palavras e 10 de 48 com duas etapas. O custo da mudança está na última coluna: por palavras, ele passou a responder algumas coisas que não estão nos guias, como relatório de faturamento.

O guia certo aparece em 1º lugar em 71% das 80 perguntas por palavras e em 81% com duas etapas. São perguntas de um modelo, e não de pessoas, então mostram uma tendência, não o uso real. Há também um [roteiro para pedir perguntas a pessoas](web/eval/PERGUNTAS.md).

## Qualidade

- **115 testes de unidade** cobrindo busca, conexão MCP, anonimização, respostas, rascunho, editor, métricas, validação de dados e tela de erro (~86% das linhas da camada de lógica; o selo mostra o número atual).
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
  F --> P[Reordenação por trecho]
  P --> C{Provedor}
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
  src/lib/semantic.ts  embeddings, fusão RRF e segunda etapa
  src/lib/sabe.ts      quando responder e quando dizer que não sabe
  src/lib/sincronia.ts junção e cifra do arquivo entre aparelhos
  src/lib/anonymize.ts remoção de dados pessoais
  src/lib/ai.ts        provedores de resposta (local / Gemini)
  src/lib/store.ts     persistência local atrás de uma interface
  src/components/      telas, Markdown seguro e passo a passo
  mcp/                 servidor MCP, só para leitura
  eval/                casos de avaliação e script de métricas
desktop/             App de desktop (Electron) para Mac e Windows
```

### Segurança

O [modelo de ameaças](docs/ameacas.md) lista o que pode dar errado, o que responde e o que continua em aberto.

### Decisões

- **BM25 primeiro, embeddings como opção.** O BM25 roda em milissegundos, é determinístico e não baixa nada. Os embeddings entram como busca híbrida opcional, porque pesam ~120 MB; a avaliação diz se vale a pena, com números.
- **Vetores dos guias calculados no build.** No navegador só a pergunta vira vetor, então a busca semântica responde rápido depois do primeiro carregamento.
- **Markdown renderizado como elementos React**, sem `innerHTML`: o conteúdo dos guias nunca vira código na página.
- **Persistência atrás de uma interface** (`store.ts`): hoje é `localStorage`; trocar por um banco não mexe nas telas.
- **Zero custo**: GitHub Pages para hospedar, GitHub Actions para CI e IA opcional na camada gratuita.

## Rodar localmente

```bash
cd web
npm install
npm run dev      # http://localhost:5173
npm run check    # lint + tipos + testes + avaliação
```

## Ligar ao Claude por MCP

O servidor é um arquivo só e roda no seu computador, sem internet. Precisa do Node 20 ou mais novo.

1. Baixe o [`corpora-mcp.mjs`](https://anac-borba.github.io/Corpora/corpora-mcp.mjs).
2. No Corpora, abra **Guias** e use **Exportar** para salvar os seus guias.
3. No Claude para computador, abra as configurações de desenvolvedor, edite o arquivo de configuração e acrescente:

```json
{
  "mcpServers": {
    "corpora": { "command": "node", "args": ["/caminho/corpora-mcp.mjs", "/caminho/guias.json"] }
  }
}
```

Sem o arquivo de guias, ele usa os de exemplo. Quando você exporta de novo por cima, a próxima pergunta já usa os guias novos. As ferramentas são `buscar_guias`, `ler_guia` e `listar_guias`: nenhuma muda nada.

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

- Aumentar o conjunto de teste com perguntas escritas por outras pessoas
- Sincronização entre dispositivos
- Prévia com link por pull request (exige conta gratuita em Netlify ou Cloudflare Pages)

Leia o [estudo de caso](docs/estudo-de-caso.md) para a história completa do projeto.

## Análise dos dados

O uso entra no meu [armazém de dados](https://github.com/anac-borba/armazem-de-dados), sem o texto das perguntas, para mostrar onde falta guia e quais resolvem mais. O significado, a origem e o prazo de cada campo estão no catálogo de lá.

Por enquanto ele usa um cenário simulado, que roda o código deste projeto.

## Licença

MIT
