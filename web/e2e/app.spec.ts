import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => localStorage.clear())
  await page.goto('./')
})

test('pergunta de exemplo responde com guia, passos e confiança', async ({ page }) => {
  await page.getByRole('button', { name: /dois cachorros/ }).click()
  await expect(page.getByText('Dois pacientes no mesmo horário').first()).toBeVisible()
  await expect(page.getByText(/Passo 1 de \d/)).toBeVisible()
  await page.getByRole('button', { name: 'Próximo' }).click()
  await expect(page.getByText(/Passo 2 de \d/)).toBeVisible()
  await expect(page.getByText('Confiança', { exact: true })).toBeVisible()
})

test('painel "Por que essa resposta?" mostra termos e pontuação', async ({ page }) => {
  await page.getByRole('button', { name: /Nosso robô/ }).click()
  await page.getByText('Por que essa resposta?').click()
  await expect(page.getByText('+ bot')).toBeVisible()
  await expect(page.getByText(/BM25 \d/).first()).toBeVisible()
})

test('gera rascunho de resposta e registra 👎 em "Para estudar"', async ({ page }) => {
  await page.getByPlaceholder(/Cole a mensagem/).fill('Oi, sou a Paula. O boleto vencido veio com valor maior')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await page.getByRole('button', { name: /Gerar resposta para o cliente/ }).click()
  await expect(page.getByLabel('Rascunho')).toHaveValue(/^Oi, Paula!/)
  await page.getByRole('button', { name: 'Não ajudou' }).click()
  await page.goto('./#metricas')
  await expect(page.getByText('O boleto vencido veio com valor maior', { exact: false })).toBeVisible()
})

test('cria um guia no editor e encontra na busca rápida (Ctrl+K)', async ({ page }) => {
  await page.goto('./#novo')
  await page.getByLabel('Título', { exact: true }).fill('Impressora térmica não imprime a etiqueta')
  await page.getByLabel('Resumo', { exact: true }).fill('Configurar a impressora padrão no celular.')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('heading', { name: 'Impressora térmica não imprime a etiqueta' })).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('Buscar guias e telas…').fill('impressora')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#g\/impressora-termica/)
})

test('aba de avaliação mostra os números do conjunto de teste', async ({ page }) => {
  await page.goto('./#avaliacao')
  await expect(page.getByText('Perguntas avaliadas')).toBeVisible()
  await expect(page.getByText("Duas etapas (híbrida e reordenação por trecho)").first()).toBeVisible()
})

test('leva os guias de um aparelho para outro num arquivo cifrado', async ({ page, browser }) => {
  const semSeletor = () => { Object.defineProperty(window, 'showSaveFilePicker', { value: undefined }); Object.defineProperty(navigator, 'canShare', { value: undefined }) }
  await page.addInitScript(semSeletor)
  await page.evaluate(() => localStorage.setItem('corpora.notes', JSON.stringify({ 'app-notificacoes': 'nota do primeiro' })))
  await page.goto('./#config')
  await page.reload()
  await page.getByLabel('Senha da sincronia').fill('senha dos dois aparelhos')
  const [arquivo] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Levar daqui' }).click()])

  const outro = await (await browser.newContext()).newPage()
  await outro.addInitScript(semSeletor)
  await outro.goto(new URL('./#config', page.url()).href)
  const trazer = async (senha: string) => {
    await outro.getByLabel('Senha da sincronia').fill(senha)
    const [escolha] = await Promise.all([outro.waitForEvent('filechooser'), outro.getByRole('button', { name: 'Trazer para cá' }).click()])
    await escolha.setFiles(await arquivo.path())
  }
  await trazer('uma senha diferente')
  await expect(outro.getByRole('alert')).toContainText('A senha não abre')
  await trazer('senha dos dois aparelhos')
  await expect(outro.getByText('O que estava no arquivo está aqui')).toBeVisible()
  expect(await outro.evaluate(() => localStorage.getItem('corpora.notes'))).toContain('nota do primeiro')
})

test('diz que não sabe quando nenhum guia responde', async ({ page }) => {
  await page.goto('./')
  await page.getByLabel('Pergunta', { exact: true }).fill('o microchip do animal não está sendo aceito no cadastro')
  await page.getByRole('button', { name: 'Enviar' }).click()
  await expect(page.getByText('não respondem isso com segurança')).toBeVisible()
  await expect(page.getByText('Confiança', { exact: true })).toHaveCount(0)
})
