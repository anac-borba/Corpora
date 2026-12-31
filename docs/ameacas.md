# Modelo de ameaças do Corpora

O que pode dar errado, quem faria isso e o que responde. Vale para a versão web, que roda inteira no navegador e não tem servidor meu.

## O que está em jogo

| O quê | Onde fica | Se der errado |
|---|---|---|
| Mensagem do cliente colada na busca | Só na memória da página, até ser anonimizada | Pode ter nome, CPF, telefone ou senha |
| Perguntas, avaliações e guias próprios | Navegador da pessoa | Mostra o que o suporte atende |
| Chave do Gemini, para quem usa | Navegador da pessoa | Alguém gastar a cota dela |

## Ameaças

| Ameaça | O que responde | Onde é testado |
|---|---|---|
| Dado do cliente ir para fora | A anonimização roda antes de salvar e antes de chamar o Gemini. No modo local, nada sai do aparelho | `anonymize.test.ts`, `ai.test.ts` |
| Um guia importado trazer código | O texto vira elementos do React, sem HTML. Links e scripts do guia aparecem como texto | `robust.test.tsx` |
| Um arquivo importado quebrar o app | Todo guia passa por um esquema antes de entrar, e o que não serve é recusado | `guidesRepo.test.ts`, `schema.test.ts` |
| Um guia mandar a IA mentir (*prompt injection*) | A IA só escreve texto: não abre telas, não chama ferramentas e não envia nada. A resposta mostra os guias usados, para conferir | Conferência de quem atende |
| Um programa ligado por MCP mexer nos guias | O servidor só tem ferramentas de leitura, não acessa a internet e só abre o arquivo que você indicou | `mcp/servidor.test.ts` |
| Alguém pegar o arquivo da sincronia na nuvem | Cifrado com AES-GCM e uma chave tirada da senha com 600 mil rodadas de PBKDF2. Um arquivo alterado é recusado. A chave do Gemini não vai junto | `sincronia.test.ts` |
| Script de fora ler a chave do Gemini | Política de conteúdo com lista fechada de endereços. A chave vai no cabeçalho, nunca no endereço | `index.html` |
| Biblioteca com falha conhecida | Verificação a cada envio e toda segunda, com lista de componentes e selo de origem nas versões | `seguranca.yml`, `release.yml` |

## O que continua em aberto

- **Anonimização por padrões.** Nome de pessoa e endereço escritos no meio da frase não são reconhecidos. Em caso de dúvida, use o modo local.
- **Quem usa o aparelho vê tudo.** Não há senha no app, e a chave do Gemini fica legível no navegador.
- **A mesma origem.** Os meus sites dividem `anac-borba.github.io`, então uma falha de script em outro deles alcançaria o que o Corpora guarda. Num uso real, ele ficaria num endereço só dele.
- **Senha fraca na sincronia.** Quem tiver o arquivo pode tentar senhas sem limite. O app pede 12 letras, mas não julga se é uma senha óbvia.
- **Resposta errada com confiança alta.** O app recusa a maior parte do que não está nos guias, mas não tudo: no teste, 4 de 30 passaram. A nota de confiança e a aba de avaliação ajudam, mas quem responde ao cliente é a pessoa.

Revisado em dezembro de 2026.
