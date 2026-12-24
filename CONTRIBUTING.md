# Como contribuir

Obrigada pelo interesse! O Corpora é um projeto pessoal de portfólio, mas ideias e correções são bem-vindas.

## Rodando localmente

```bash
cd web
npm install
npm run dev        # abre em http://localhost:5173
```

## Antes de abrir um PR

```bash
npm run check      # lint + tipos + testes + avaliação da busca
npm run build && npm run size
npx playwright install chromium && npm run e2e   # inclui teste de acessibilidade
```

O CI roda tudo isso e publica uma prévia do app como artefato do PR.

## Regras

- **Só dados fictícios.** Nada de nomes, CNPJs ou conversas reais de clientes, nem nos guias de exemplo, nem nos testes.
- Mudou a busca? Rode `npm run eval` e conte no PR se os números subiram ou caíram. A avaliação usa casos separados em *ajuste* e *teste*: não ajuste pesos olhando o conjunto de teste.
- Texto da interface em português do Brasil, curto e direto.
- Commits pequenos, com mensagem dizendo o que muda.
