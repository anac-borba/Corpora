# Histórico de versões

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Não lançado]
### Alterado
- Nova capa: a tela inicial mostra uma estante em que cada livro é uma área (mais grosso quanto mais guias tem) e abre os guias dela.
- No celular, os menus viram duas linhas que rolam para o lado, e a pergunta aparece logo na primeira tela.

## [2.4.0] - 2026-12-23
- Projeto renomeado de Vellum para **Corpora**. Dados salvos com os nomes antigos (Sabi e Vellum) são migrados automaticamente.

## [2.3.0] - 2026-12-22
### Alterado
- Projeto renomeado de Sabi para **Vellum**. Dados salvos com o nome antigo são migrados automaticamente.

## [2.2.0] - 2026-12-22
### Adicionado
- Tela de erro amigável: se uma parte do app quebrar, o resto continua e nada salvo se perde.
- Aviso quando a internet cai, explicando o que continua funcionando.
- Validação de tudo que vem do navegador ou de arquivo importado (zod), com migração de dados entre versões.
- Modelo de embeddings roda num Web Worker: a tela não trava enquanto a IA carrega.
- Content-Security-Policy: o app só executa código próprio.
- Teste automático de acessibilidade (axe, WCAG 2.1 AA) no desktop e no celular.
- Orçamento de tamanho do bundle no CI, CodeQL e Dependabot.
### Corrigido
- Contraste de textos secundários, botões e links abaixo do mínimo WCAG.

## [2.1.0] - 2026-12-22
### Adicionado
- Busca híbrida (BM25 + embeddings multilíngues, fusão RRF) e painel "Por que essa resposta?".
- Editor de guias, importação e exportação, paleta de comandos (Ctrl+K).
- Rascunho de resposta ao cliente e avaliação 👍/👎 nas respostas.
- Avaliação com conjuntos separados de ajuste e teste; cobertura de testes e badges.
- Testes ponta a ponta com Playwright (desktop e celular) e Lighthouse no CI.

## [2.0.0] - 2026-12-21
### Adicionado
- Versão web em React + TypeScript, publicada no GitHub Pages.
- Busca BM25F em português, respostas com fontes e confiança, Gemini opcional com anonimização.
- Passo a passo animado, métricas de uso, PWA instalável.

## [1.1.0] - 2026-12-20
### Alterado
- Projeto renomeado de Lumon para Sabi.

## [1.0.0] - 2026-12
### Adicionado
- App de desktop (Electron) para Mac e Windows.
