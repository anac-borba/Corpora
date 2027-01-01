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

Whoever writes a question knowing what the guide says uses the same words, and the score looks better than it is. So another AI model writes the test questions ([`web/eval/escrever.mjs`](web/eval/escrever.mjs), on GitHub Actions). It gets only the situation, never the guides, and plays a receptionist in a hurry, a vet, the clinic owner or someone in their first week. Every question goes in, even the confusing ones.

The first batch (Gemma 3) showed what was missing, and became tuning data together with 90 questions of mine. I froze the limits and only then measured with a second batch (Qwen 2.5), never used to tune anything: 80 questions that have a guide and 48 that do not.

| Search | Top-1 | Top-3 | MRR |
|---|---|---|---|
| Keywords (BM25 + synonyms) | 71.3% | 87.5% | 0.787 |
| Meaning only (embeddings) | 65.0% | 85.0% | 0.750 |
| Hybrid (both) | 75.0% | 87.5% | 0.827 |
| Two stages (hybrid, then reordering by passage) | **81.3%** | **92.5%** | **0.873** |

Corpora also says when it does not know, and has a middle answer, "this seems to be it, please check", which shows the steps:

| Search | Answers, right | Answers, wrong | "Seems to be it", and it was | Answers with no guide |
|---|---|---|---|---|
| Keywords, before | 17 of 80 | 2 of 80 | did not exist | 0 of 48 |
| Keywords, now | 37 of 80 | 2 of 80 | 10 | 1 of 48 |
| Two stages, now | 35 of 80 | 1 of 80 | 21 | 0 of 48 |

The middle answer also shows up on questions with no guide: 9 of 48 with keywords and 10 of 48 with two stages. Keyword search used to answer 5 of the 48, nearly always because of a single shared word. It now needs two to be sure. The rule came from the tuning questions, and this was the second time the test set was used. Keyword search is still the default, because it is instant and downloads nothing. The questions come from a model, not from people, so they show a trend, not real use. Numbers generated in CI.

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
