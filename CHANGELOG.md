# Histórico de versões

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Não lançado]
### Adicionado
- O Corpora diz quando não sabe, em vez de responder com o guia mais parecido. Entre responder e recusar há o "Parece ser isto, mas confira", com os passos.
- Cada guia tem um campo com o jeito como o cliente fala, que entra na busca. Com perguntas de outro modelo de IA, as respostas certas por palavras foram de 17 para 40 em 80.
- Por palavras, uma só em comum com o guia não basta mais para afirmar. As respostas a perguntas sem guia caíram de 5 para 1 em 48, e três das 40 certas viraram "parece ser isto".
- Sincronia entre aparelhos por um arquivo cifrado, sem servidor. Em cada guia vale a mudança mais nova, e apagar também passa para os outros.
- Roteiro para pedir perguntas de teste a outras pessoas (`web/eval/PERGUNTAS.md`).

## [2.6.0] - 2026-12-30
### Adicionado
- Busca em duas etapas: a híbrida separa os candidatos, e a segunda etapa compara a pergunta com cada trecho deles. O acerto em 1º lugar subiu de 50% para 60% nas perguntas dos pesos e em uma pergunta a mais (de 26) no teste.
- Servidor MCP (`corpora-mcp.mjs`) para o Claude e outros programas consultarem os guias, só para leitura.
- 40 perguntas novas na avaliação, usadas só para escolher os pesos da segunda etapa.
### Segurança
- As ferramentas que montam o site e o app para computador usam versões corrigidas de `tar`, `minimatch`, `glob` e `semver`. O código que roda para quem usa não mudou.

### Corrigido
- Importar duas vezes o mesmo arquivo copiava os guias sem id. Agora eles são atualizados, e a tela diz quantos vinham repetidos.
- Um guia com as palavras-chave nulas ficava de fora da importação.
- Uma pergunta guardada com data inválida criava o dia "NaN-NaN-NaN" nas métricas.
### Alterado
- Guias, perguntas e imagens agora são de um sistema inventado para clínicas veterinárias, o Vereda. O conjunto de teste novo é mais difícil, e os números da avaliação mudaram.
### Segurança
- App de computador 1.4.2: Electron 45 no lugar do 33, que já não recebia correções, e pedidos de câmera, microfone, localização e notificações sempre recusados.
- Os instaladores saem com uma atestação de origem do GitHub, e as dependências do app ficam fixadas e acompanhadas pelo Dependabot.

## [2.5.0] - 2026-12-25
### Segurança
- Anonimização refeita. Antes passavam inteiros: "(62) 9 9999-1234", "99999-1234", CPF e CNPJ com espaços, o CNPJ novo com letras, cartão, chave de acesso em grupos de quatro e "a senha do app é…". As perguntas já guardadas no navegador são anonimizadas de novo.
- O app de desktop só abre links http, https e mailto fora dele.
### Corrigido
- O Gemini nunca respondia: o modelo padrão (`gemini-2.0-flash`) foi desligado pelo Google em junho de 2026. O padrão agora é `gemini-3.5-flash-lite`, o modelo pode ser trocado em Configurações e, quando a IA falha, a tela diz o motivo.
- Um guia acima dos limites (como 20 mil letras) parecia salvo e sumia. Agora o editor avisa e nada se perde.
- Sem espaço no navegador, guia e observação apareciam como salvos. Agora a tela avisa.
- Apagar um guia de exemplo travava a tela inicial em "Procurando nos guias…" com a busca semântica ligada. Guias criados ou editados também entram nessa busca.
- "A senha não funciona" virava "a senha [removida] funciona" e atrapalhava a busca.
- Perguntas com mais de 2 mil letras não entravam nas métricas, e as feitas à noite contavam no dia seguinte.
- Importar muitos guias de uma vez ficou rápido e informa quantos ficaram de fora.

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
