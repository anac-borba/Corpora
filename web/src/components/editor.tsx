import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { categories } from '../data/guides'
import { deleteGuide, exportGuides, importGuides, resetGuides, saveGuide, validateGuide } from '../lib/guidesRepo'
import type { SearchIndex } from '../lib/search'
import type { CategoryId, Guide } from '../types'
import { Markdown } from './Markdown'

const mensagem = (e: unknown) => (e instanceof Error ? e.message : 'Não deu certo.')

export function Editor({ guide, onSaved }: { guide?: Guide; onSaved: () => void }) {
  const [title, setTitle] = useState(guide?.title ?? '')
  const [category, setCategory] = useState<CategoryId>(guide?.category ?? 'atendimento')
  const [summary, setSummary] = useState(guide?.summary ?? '')
  const [body, setBody] = useState(guide?.body ?? '## O que acontece\n\n## Como resolver\n1. \n2. \n3. ')
  const [keywords, setKeywords] = useState(guide?.keywords.join(', ') ?? '')
  const [falas, setFalas] = useState(guide?.falas?.join('\n') ?? '')
  const [errors, setErrors] = useState<string[]>([])
  const [preview, setPreview] = useState(false)

  const tentar = (acao: () => void) => {
    try {
      acao()
    } catch (e) {
      setErrors([mensagem(e)])
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const data = { title, category, summary, body, keywords: keywords.split(',').map((k) => k.trim()).filter(Boolean), falas: falas.split('\n').map((k) => k.trim()).filter(Boolean) }
    const errs = validateGuide(data)
    setErrors(errs)
    if (errs.length) return
    tentar(() => {
      const saved = saveGuide({ ...data, id: guide?.id })
      onSaved()
      location.hash = `g/${saved.id}`
    })
  }

  return (
    <section className="page">
      <h1 className="title">{guide ? 'Editar guia' : 'Novo guia'}</h1>
      <form className="card form" onSubmit={submit}>
        <label>Título<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: NF-e recusada por duplicidade" /></label>
        <label>
          Área
          <select value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Resumo<input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="A causa e a solução em uma ou duas frases" /></label>
        <label>
          <span className="lab-row">
            Conteúdo
            <button type="button" className="link" onClick={() => setPreview(!preview)}>{preview ? 'Editar texto' : 'Ver prévia'}</button>
          </span>
          {preview ? (
            <div className="preview"><Markdown source={body} /></div>
          ) : (
            <textarea className="note mono" rows={12} value={body} onChange={(e) => setBody(e.target.value)} />
          )}
          <small className="muted">Use “## ” para títulos e “1. ” para passos (3 ou mais viram o passo a passo).</small>
        </label>
        <label>Palavras-chave<input value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="separadas por vírgula" /></label>
        <label>
          Como o cliente fala
          <textarea className="note" rows={4} value={falas} onChange={(e) => setFalas(e.target.value)} placeholder="Uma frase por linha. Ex.: passou duas vezes na maquininha" />
        </label>
        {errors.length > 0 && <ul className="errors" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul>}
        <div className="row-btns">
          <button type="submit" className="btn primary">Salvar</button>
          <a className="btn" href={guide ? `#g/${guide.id}` : '#guias'}>Cancelar</a>
          {guide && (
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                if (!confirm('Apagar este guia?')) return
                tentar(() => {
                  deleteGuide(guide.id)
                  onSaved()
                  location.hash = 'guias'
                })
              }}
            >
              Apagar
            </button>
          )}
        </div>
      </form>
    </section>
  )
}

export function GuideTools({ onChanged }: { onChanged: () => void }) {
  const [msg, setMsg] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const download = () => {
    const url = URL.createObjectURL(new Blob([exportGuides()], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'corpora-guias.json' })
    a.click()
    URL.revokeObjectURL(url)
  }
  return (
    <div className="card form">
      <h3>Guias</h3>
      <div className="row-btns">
        <a className="btn primary" href="#novo">+ Novo guia</a>
        <button type="button" className="btn" onClick={download}>Exportar</button>
        <button type="button" className="btn" onClick={() => input.current?.click()}>Importar</button>
        <button
          type="button"
          className="btn"
          onClick={() => {
            if (!confirm('Voltar para os guias de exemplo? Suas edições serão apagadas.')) return
            try {
              resetGuides()
              onChanged()
              setMsg('Guias restaurados.')
            } catch (e) {
              setMsg(mensagem(e))
            }
          }}
        >
          Restaurar exemplos
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="application/json"
        hidden
        onChange={async (e) => {
          const file = e.target.files?.[0]
          if (!file) return
          try {
            const { importados, ignorados, repetidos } = importGuides(await file.text())
            onChanged()
            setMsg(`${importados} guias importados.${ignorados ? ` ${ignorados} ficaram de fora por estarem incompletos.` : ''}${repetidos ? ` ${repetidos} vinham repetidos no arquivo e entraram uma vez só.` : ''}`)
          } catch (err) {
            setMsg(mensagem(err))
          }
          e.target.value = ''
        }}
      />
      {msg && <p className="muted small" role="status">{msg}</p>}
    </div>
  )
}

const PAGES = [
  { label: 'Início', href: '#' },
  { label: 'Todos os guias', href: '#guias' },
  { label: 'Novo guia', href: '#novo' },
  { label: 'Avaliação da IA', href: '#avaliacao' },
  { label: 'Métricas', href: '#metricas' },
  { label: 'Sobre o projeto', href: '#sobre' },
  { label: 'Configurações', href: '#config' },
]

/** Busca rápida (Ctrl/⌘ + K) por guias e telas. */
export function Palette({ index }: { index: SearchIndex }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState(0)

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((o) => !o)
        setQ('')
        setSel(0)
      } else if (e.key === 'Escape') setOpen(false)
    }
    addEventListener('keydown', on)
    return () => removeEventListener('keydown', on)
  }, [])

  const items = useMemo(() => {
    const pages = PAGES.filter((p) => !q || p.label.toLowerCase().includes(q.toLowerCase())).map((p) => ({ ...p, kind: 'Tela' }))
    const guides = q.trim() ? index.search(q, 6).map((h) => ({ label: h.guide.title, href: `#g/${h.guide.id}`, kind: 'Guia' })) : []
    return [...guides, ...pages].slice(0, 9)
  }, [q, index])

  if (!open) return null
  const go = (href: string) => {
    location.hash = href.slice(1)
    setOpen(false)
  }
  return (
    <div className="palette-bg" onClick={() => setOpen(false)}>
      <div className="palette" role="dialog" aria-label="Busca rápida" onClick={(e) => e.stopPropagation()}>
        <input
          autoFocus
          value={q}
          placeholder="Buscar guias e telas…"
          onChange={(e) => {
            setQ(e.target.value)
            setSel(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') setSel((s) => Math.min(s + 1, items.length - 1))
            if (e.key === 'ArrowUp') setSel((s) => Math.max(s - 1, 0))
            if (e.key === 'Enter' && items[sel]) go(items[sel].href)
          }}
        />
        <ul>
          {items.map((it, i) => (
            <li key={it.href}>
              <button type="button" className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onClick={() => go(it.href)}>
                <span>{it.label}</span>
                <span className="muted small">{it.kind}</span>
              </button>
            </li>
          ))}
          {!items.length && <li className="muted small pad">Nada encontrado.</li>}
        </ul>
        <p className="muted small pad">↑↓ para escolher · Enter para abrir · Esc para fechar</p>
      </div>
    </div>
  )
}
