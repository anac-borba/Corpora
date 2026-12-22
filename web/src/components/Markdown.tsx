import type { ReactNode } from 'react'
import { Stepper } from './Stepper'

// Markdown leve renderizado como elementos React (sem innerHTML, então sem XSS).
// Listas numeradas com 3+ itens viram o passo a passo animado.

function inline(text: string): ReactNode[] {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>
    return part
  })
}

type Block =
  | { kind: 'h'; text: string }
  | { kind: 'p'; text: string }
  | { kind: 'ol' | 'ul'; items: string[] }

function parse(source: string): Block[] {
  const blocks: Block[] = []
  for (const raw of source.split('\n')) {
    const line = raw.trim()
    const last = blocks[blocks.length - 1]
    if (!line) continue
    if (/^#{2,3}\s/.test(line)) blocks.push({ kind: 'h', text: line.replace(/^#+\s/, '') })
    else if (/^\d+[.)]\s/.test(line)) {
      const item = line.replace(/^\d+[.)]\s/, '')
      if (last?.kind === 'ol') last.items.push(item)
      else blocks.push({ kind: 'ol', items: [item] })
    } else if (/^[-•]\s/.test(line)) {
      const item = line.slice(2)
      if (last?.kind === 'ul') last.items.push(item)
      else blocks.push({ kind: 'ul', items: [item] })
    } else blocks.push({ kind: 'p', text: line })
  }
  return blocks
}

export function Markdown({ source, stepper = true }: { source: string; stepper?: boolean }) {
  return (
    <div className="md">
      {parse(source).map((b, i) => {
        if (b.kind === 'h') return <h3 key={i}>{inline(b.text)}</h3>
        if (b.kind === 'p') return <p key={i}>{inline(b.text)}</p>
        if (b.kind === 'ol' && stepper && b.items.length >= 3)
          return <Stepper key={i} steps={b.items.map((s, j) => <span key={j}>{inline(s)}</span>)} />
        const List = b.kind
        return (
          <List key={i}>
            {b.items.map((it, j) => (
              <li key={j}>{inline(it)}</li>
            ))}
          </List>
        )
      })}
    </div>
  )
}
