# Sabi 光

[![web](https://github.com/anac-borba/Sabi/actions/workflows/web.yml/badge.svg)](https://github.com/anac-borba/Sabi/actions/workflows/web.yml)

**Base de conhecimento com busca e IA para analistas de suporte.** A analista cola a mensagem do cliente e o Sabi encontra o guia certo, monta a resposta em passos e mostra o quanto confia nela. O que ele não sabe vira uma lista "Para estudar", para a base crescer com os atendimentos.

Nasceu do meu dia a dia como estagiária de suporte técnico num SaaS de gestão de equipes de campo: as respostas estavam espalhadas entre Discord, planilhas e a cabeça dos analistas mais experientes.

**Demo:** https://anac-borba.github.io/Sabi/ (dados fictícios)

| Início | Guia | Métricas |
|---|---|---|
| ![Início](docs/inicio.png) | ![Guia](docs/guia.png) | ![Métricas](docs/metricas.png) |

## O que ele faz

- **Busca BM25 por campos**, com normalização de português (acentos, plurais, `check-in`), sinônimos do domínio ("robô" → chatbot, "máquina" → equipamento) e explicação de quais termos bateram.
- **Resposta com fontes e confiança**: cita os guias usados e calcula a confiança pela cobertura da pergunta e pela distância entre o 1º e o 2º resultado.
- **Duas formas de responder, ambas grátis**: local (offline, só com os guias) ou com a camada gratuita do Gemini, usando a chave da própria pessoa. Se a IA falhar, cai para a local.
- **Anonimização antes de tudo**: CPF, CNPJ, e-mail, telefone, chave de acesso de nota e senhas saem do texto antes de ser salvo ou enviado.
- **Passo a passo interativo**: qualquer lista com 3 ou mais passos vira um cartão navegável (teclado e leitor de tela incluídos).
- **Métricas de uso**: perguntas por dia, confiança média, guias mais abertos e lacunas da base.

## Como sei que a busca funciona

`web/eval/` tem perguntas reais de clientes (reescritas e anonimizadas) com o guia esperado. O script mede **Top-1**, **Top-3** e **MRR** e roda no CI a cada commit. Se o Top-3 cair abaixo de 90%, o build falha.

| Versão | Top-1 | Top-3 | MRR |
|---|---|---|---|
| BM25 + normalização | 83,3% | 100% | 0,910 |
| + sinônimos do domínio | 87,5% | 100% | 0,938 |

O relatório completo, com os casos em que ela errou, fica em [`web/eval/report.md`](web/eval/report.md).

## Arquitetura

```mermaid
flowchart LR
  Q[Mensagem do cliente] --> A[Anonimização]
  A --> T[Tokenização PT-BR + sinônimos]
  T --> S[Índice BM25F]
  S --> C{Provedor}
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
  src/lib/anonymize.ts remoção de dados pessoais
  src/lib/ai.ts        provedores de resposta (local / Gemini)
  src/lib/store.ts     persistência local atrás de uma interface
  src/components/      telas, Markdown seguro e passo a passo
  eval/                casos de avaliação e script de métricas
desktop/             App de desktop (Electron) para Mac e Windows
```

### Decisões

- **BM25 em vez de embeddings, por enquanto.** Roda no navegador, sem servidor e sem custo, é determinístico e dá para testar e medir. Com a avaliação pronta, trocar por busca híbrida vira uma comparação de números, não de opinião.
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

## Próximos passos

- Busca híbrida (BM25 + embeddings no navegador) comparada na mesma avaliação
- Editor de guias e importação em lote
- Sincronização entre dispositivos

## Licença

MIT
