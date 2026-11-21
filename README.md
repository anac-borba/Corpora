# skunk.

App de desktop (Mac e Windows) do **skunk.**, a base de conhecimento do suporte, com guias por área, balão de IA, mensagens padrão, retornos e análise de tom.

O app é uma janela própria, com o ícone do gambá, que abre o skunk publicado no claude.ai. Guias, IA e dados continuam morando lá, então **tudo se atualiza sozinho**: não precisa reinstalar quando o skunk muda.

## Instalar

1. Vá em **Releases** (coluna da direita do repositório) e baixe:
   - Mac: `skunk-x.y.z-arm64.dmg` (Apple Silicon, M1–M4) ou `-x64.dmg` (Intel)
   - Windows: `skunk-Setup-x.y.z.exe`
2. Na primeira abertura, faça login no claude.ai dentro do app. O login fica salvo.

**Mac:** o app não é assinado pela Apple, então na primeira vez clique com o botão direito no skunk > **Abrir** > **Abrir**. Se aparecer "está danificado", rode no Terminal:

```bash
xattr -cr "/Applications/skunk.app"
```

**Windows:** se o SmartScreen avisar, clique em **Mais informações > Executar assim mesmo**.

### Sem instalar nada (PC do trabalho bloqueado)

Abra o link do skunk no Chrome ou Edge, logada no claude.ai, e use:
- Chrome: menu ⋮ > **Transmitir, salvar e compartilhar > Instalar página como app**
- Edge: menu ⋯ > **Apps > Instalar este site como um app**

## Desenvolver

```bash
npm install
npm start          # abre o app em modo dev
npm run dist:mac   # gera o .dmg em dist/
npm run dist:win   # gera o .exe em dist/
```

## Publicar uma versão nova do app

Só é preciso quando mudar algo **do app** (ícone, nome, endereço em `config.json`), não do conteúdo do skunk:

```bash
# suba o "version" no package.json, depois:
git commit -am "v1.0.1"
git tag v1.0.1
git push && git push --tags
```

O GitHub Actions gera os instaladores e publica em Releases em uns 10 minutos.

## Arquivos

| Arquivo | O que é |
|---|---|
| `config.json` | Endereço do skunk e título da janela |
| `main.js` | A janela: login persistente, links externos abrem no navegador |
| `build/icon.*` | Ícone do gambá |
| `.github/workflows/release.yml` | Gera os instaladores de Mac e Windows |
