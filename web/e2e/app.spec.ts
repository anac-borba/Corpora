import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => localStorage.clear())
  await page.goto('./')
})

test('pergunta de exemplo responde com guia, passos e confiança', async ({ page }) => {
  await page.getByRole('button', { name: /tarefa em andamento/ }).click()
  await expect(page.getByText('App não deixa abrir nova OS: tarefa em andamento').first()).toBeVisible()
  await expect(page.getByText(/Passo 1 de \d/)).toBeVisible()
  await page.getByRole('button', { name: 'Próximo' }).click()
  await expect(page.getByText(/Passo 2 de \d/)).toBeVisible()
  await expect(page.getByText('Confiança', { exact: true })).toBeVisible()
})

test('painel "Por que essa resposta?" mostra termos e pontuação', async ({ page }) => {
  await page.getByRole('button', { name: /robô do cliente/ }).click()
  await page.getByText('Por que essa resposta?').click()
  await expect(page.getByText('+ chatbot')).toBeVisible()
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
  await page.getByLabel('Título', { exact: true }).fill('Impressora térmica não imprime a OS')
  await page.getByLabel('Resumo', { exact: true }).fill('Configurar a impressora padrão no celular.')
  await page.getByRole('button', { name: 'Salvar' }).click()
  await expect(page.getByRole('heading', { name: 'Impressora térmica não imprime a OS' })).toBeVisible()
  await page.keyboard.press('Control+k')
  await page.getByPlaceholder('Buscar guias e telas…').fill('impressora')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#g\/impressora-termica/)
})

test('aba de avaliação mostra os números do conjunto de teste', async ({ page }) => {
  await page.goto('./#avaliacao')
  await expect(page.getByText('Perguntas avaliadas')).toBeVisible()
  await expect(page.getByText(/Teste \(\d+\)/).first()).toBeVisible()
})

test('a estante da capa abre os guias da área', async ({ page }) => {
  await page.getByRole('navigation', { name: 'Guias por área' }).getByRole('link', { name: 'Estoque' }).click()
  await expect(page).toHaveURL(/#a\/estoque/)
  await expect(page.getByText('Estoque da empresa negativo com peças no técnico')).toBeVisible()
})
