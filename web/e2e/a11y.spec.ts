import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

// Acessibilidade automática (WCAG 2.1 AA) nas telas principais.
const pages = [
  { name: 'início com resposta', path: './', ask: true },
  { name: 'guia', path: './#g/nfe-duplicidade' },
  { name: 'avaliação', path: './#avaliacao' },
  { name: 'métricas', path: './#metricas' },
  { name: 'editor', path: './#novo' },
  { name: 'configurações', path: './#config' },
]

for (const p of pages) {
  test(`acessibilidade: ${p.name}`, async ({ page }) => {
    await page.goto(p.path)
    if (p.ask) await page.getByRole('button', { name: /tarefa em andamento/ }).click()
    await page.waitForTimeout(300)
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
    const serious = result.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
    expect(serious.map((v) => `${v.id}: ${v.nodes.length}x ${v.nodes[0]?.target}`)).toEqual([])
  })
}

test('nada quebra com o CSP ligado', async ({ page }) => {
  const errors: string[] = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('./')
  await page.getByRole('button', { name: /duplicidade/ }).click()
  await expect(page.getByText('Confiança', { exact: true })).toBeVisible()
  expect(errors.filter((e) => /Content Security Policy|Refused/.test(e))).toEqual([])
})
