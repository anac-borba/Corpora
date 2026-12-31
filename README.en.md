# Corpora 光

[![web](https://github.com/anac-borba/Corpora/actions/workflows/web.yml/badge.svg)](https://github.com/anac-borba/Corpora/actions/workflows/web.yml)
[![CodeQL](https://github.com/anac-borba/Corpora/actions/workflows/codeql.yml/badge.svg)](https://github.com/anac-borba/Corpora/actions/workflows/codeql.yml)
![WCAG 2.1 AA](https://img.shields.io/badge/accessibility-WCAG%202.1%20AA-2e7d32)

*Leia em português: [README.md](README.md)*

**A knowledge base with search and AI for support analysts.** The analyst pastes the customer's message and Corpora finds the right guide, builds the answer in steps and shows how confident it is. What it does not know goes to a "To study" list.

The idea came from my support internship at a SaaS company, where answers were scattered across chats, spreadsheets and the heads of the most experienced people. The content here does not come from there: guides and questions belong to **Vereda**, an invented system for veterinary clinics.

**[Try the demo](https://anac-borba.github.io/Corpora/)** · installable as an app · works offline · fictional data

![Corpora demo](docs/demo.gif)

## What it does

- **Reply draft** in a support tone (greeting, cause, steps, confirmation), ready to review and copy.
- **"Why this answer?" panel:** shows what Corpora understood, the synonyms used, how much each word added to each guide's score and how confidence was computed.
- **Hybrid search:** BM25 by fields with Portuguese normalization and domain synonyms, plus optional embeddings (multilingual-e5-small) running in the browser, merged with Reciprocal Rank Fusion. A second stage then compares the question with each passage of the remaining guides and sets the order.
- **Connection to AI assistants (MCP):** Claude and other programs can search and read your guides, read-only. One file, runs offline: [`corpora-mcp.mjs`](https://anac-borba.github.io/Corpora/corpora-mcp.mjs). Setup is in the [Portuguese README](README.md#ligar-ao-claude-por-mcp).
- **Says when it doesn't know**: if no guide covers the question, it shows the closest one without claiming anything. Measured on 30 held-out questions that no guide answers: it declined 26, and when it did answer, 72% were right, against 38% without the limit.
- **Encrypted sync, no server**: guides, notes and metrics travel in one password-encrypted file that you can keep in any shared folder.
- **Answers with sources and confidence**, from local guides only (offline) or with the free Gemini tier using the user's own key, falling back to local if the AI fails.
- **Anonymization first:** tax IDs, emails, phone numbers, invoice keys and passwords are removed before anything is saved or sent.
- **Guide editor**, interactive step-by-step cards, 👍/👎 feedback, usage metrics, Ctrl/⌘ + K search, and an installable offline PWA.

## How I know the search works

`web/eval/` has 90 fictional questions, written for this project, with the expected guide, split into three sets: **tuning (24)**, used to choose synonyms and stop words, **weights (40)**, used only to choose the weights of the second stage, and **test (26)**, written before running the search, with different words from the guides, and never used to tune anything.

**Test** set (26 new questions):

| Search | Top-1 | Top-3 | MRR |
|---|---|---|---|
| Keywords (BM25 + synonyms) | 69.2% | 80.8% | 0.751 |
| Meaning only (embeddings) | 80.8% | **96.2%** | 0.865 |
| Hybrid (both) | 76.9% | 88.5% | 0.844 |
| Two stages (hybrid, then reordering by passage) | **80.8%** | 92.3% | **0.873** |

On the tuning set, all four score between 95.8% and 100% Top-1 and 100% Top-3.

The gap between sets is expected: test questions use words that are not in the guides. On them, the keyword part of the hybrid search pushes wrong guides up, and the second stage fixes that. On the 40 weight questions, which are harder, Top-1 went from 50% with hybrid to 60% with two stages. The model gives slightly different results on each computer: in another run, hybrid got 73.1% and two stages 76.9%. In both, the difference on the test set was one question. Keyword search is still the default, because it is instant and downloads nothing. With 26 questions, one question is worth 3.8 points, so the differences are indicative, not final. Numbers generated in CI on 2026-12-30.

## Quality

- 97 unit tests, plus end-to-end tests with Playwright on desktop and mobile, and an accessibility check with axe (WCAG 2.1 AA) on every push.
- Lint, type checking, search evaluation and Lighthouse in CI; a size budget fails CI if the initial code passes 130 kB (gzip).
- CodeQL and Dependabot; strict CSP; Markdown rendered as React elements, never `innerHTML`; data validated with zod.

## Architecture and decisions

React + TypeScript + Vite. BM25 first, embeddings optional (they weigh ~120 MB, and the evaluation says whether they are worth it). Guide vectors are computed at build time, so only the question is embedded in the browser. Persistence sits behind an interface (`store.ts`), so swapping `localStorage` for a database does not touch the screens. Zero cost: GitHub Pages, GitHub Actions and the free AI tier.

```bash
cd web && npm install && npm run dev   # http://localhost:5173
npm run check                          # lint + types + tests + evaluation
```

Read the [case study](docs/estudo-de-caso.md) (Portuguese) for the full story. MIT license.
