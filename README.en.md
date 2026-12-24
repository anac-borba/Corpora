# Corpora 光

[![web](https://github.com/anac-borba/Corpora/actions/workflows/web.yml/badge.svg)](https://github.com/anac-borba/Corpora/actions/workflows/web.yml)
[![CodeQL](https://github.com/anac-borba/Corpora/actions/workflows/codeql.yml/badge.svg)](https://github.com/anac-borba/Corpora/actions/workflows/codeql.yml)
![WCAG 2.1 AA](https://img.shields.io/badge/accessibility-WCAG%202.1%20AA-2e7d32)

*Leia em português: [README.md](README.md)*

**A knowledge base with search and AI for support analysts.** The analyst pastes the customer's message and Corpora finds the right guide, builds the answer in steps and shows how confident it is. What it does not know goes to a "To study" list.

It started from my day-to-day as a support intern at a field-service SaaS: answers were scattered across Discord, spreadsheets and the heads of the most experienced analysts.

**[Try the demo](https://anac-borba.github.io/Corpora/)** · installable as an app · works offline · fictional data

![Corpora demo](docs/demo.gif)

## What it does

- **Reply draft** in a support tone (greeting, cause, steps, confirmation), ready to review and copy.
- **"Why this answer?" panel:** shows what Corpora understood, the synonyms used, how much each word added to each guide's score and how confidence was computed.
- **Hybrid search:** BM25 by fields with Portuguese normalization and domain synonyms, plus optional embeddings (multilingual-e5-small) running in the browser, merged with Reciprocal Rank Fusion.
- **Answers with sources and confidence**, from local guides only (offline) or with the free Gemini tier using the user's own key, falling back to local if the AI fails.
- **Anonymization first:** tax IDs, emails, phone numbers, invoice keys and passwords are removed before anything is saved or sent.
- **Guide editor**, interactive step-by-step cards, 👍/👎 feedback, usage metrics, Ctrl/⌘ + K search, and an installable offline PWA.

## How I know the search works

`web/eval/` has 50 customer questions (rewritten and anonymized) with the expected guide, split into two sets: **tuning (24)**, used to choose synonyms and stop words, and **test (26)**, written before running the search and never used to tune anything.

**Test** set (26 new questions):

| Search | Top-1 | Top-3 | MRR |
|---|---|---|---|
| Keywords (BM25 + synonyms) | 80.8% | 96.2% | 0.879 |
| Meaning only (embeddings) | **88.5%** | 96.2% | **0.922** |
| Hybrid (both) | 80.8% | **100%** | 0.897 |

On the tuning set, all three score between 91.7% and 95.8% Top-1 and 100% Top-3.

The gap between sets is expected and is what the split is for. BM25's test errors are vocabulary mismatches ("form" instead of "questionnaire"). Semantic search fixes several of them and is right first more often; hybrid is the only one that puts the right guide in the top three for every question, which is what matters for the analyst, since the app shows three. With 26 questions, one question is worth 3.8 points, so the differences are indicative, not final. Numbers generated in CI on 2026-12-23.

## Quality

- 47 unit tests, plus end-to-end tests with Playwright on desktop and mobile, and an accessibility check with axe (WCAG 2.1 AA) on every push.
- Lint, type checking, search evaluation and Lighthouse in CI; a size budget fails CI if the initial code passes 130 kB (gzip).
- CodeQL and Dependabot; strict CSP; Markdown rendered as React elements, never `innerHTML`; data validated with zod.

## Architecture and decisions

React + TypeScript + Vite. BM25 first, embeddings optional (they weigh ~120 MB, and the evaluation says whether they are worth it). Guide vectors are computed at build time, so only the question is embedded in the browser. Persistence sits behind an interface (`store.ts`), so swapping `localStorage` for a database does not touch the screens. Zero cost: GitHub Pages, GitHub Actions and the free AI tier.

```bash
cd web && npm install && npm run dev   # http://localhost:5173
npm run check                          # lint + types + tests + evaluation
```

Read the [case study](docs/estudo-de-caso.md) (Portuguese) for the full story. MIT license.
