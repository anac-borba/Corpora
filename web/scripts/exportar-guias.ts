import { writeFileSync } from 'node:fs'
import { categories, guides } from '../src/data/guides'

const base = {
  areas: Object.fromEntries(categories.map((c) => [c.id, c.name])),
  guias: guides.map(({ id, category, title, summary, body, keywords }) => ({ id, area: category, title, summary, body, keywords })),
}

writeFileSync(new URL('../../triagem/dados/guias.json', import.meta.url), JSON.stringify(base, null, 2) + '\n')
console.log(`${base.guias.length} guias exportados`)
