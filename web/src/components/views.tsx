import { useMemo, useState, type FormEvent } from 'react'
import { categories } from '../data/guides'
import { answer } from '../lib/ai'
import { anonymize } from '../lib/anonymize'
import { computeMetrics } from '../lib/metrics'
import type { SearchIndex } from '../lib/search'
import { store, type Settings } from '../lib/store'
import type { Answer, Category, Guide } from '../types'
import { Markdown } from './Markdown'

const catOf = (g: Guide): Category | undefined => categories.find((c) => c.id === g.category)

export function Glyph({ cat, size = 20 }: { cat?: Category; size?: number }) {
  return (
    <span className="glyph" style={{ width: size, height: size, fontSize: size * 0.62, color: cat?.color }}>
      {cat?.glyph ?? '·'}
    </span>
  )
}

function greeting(): string {
  const h = new Date().getHours()
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'
}

export function Home({ index, settings }: { index: SearchIndex; settings: Settings }) {
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Answer | null>(null)
  const [asked, setAsked] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const query = q.trim()
    if (!query || busy) return
    setBusy(true)
    const res = await answer(query, index, settings)
    store.log({ type: 'ask', query: anonymize(query).text, confidence: res.confidence, guideId: res.sources[0]?.guide.id })
    setAsked(query)
    setResult(res)
    setQ('')
    setBusy(false)
  }

  return (
    <section className="home">
      <h1 className="hello">
        <span className="hello-ic">光</span> {greeting()}
      </h1>
      <form className="composer" onSubmit={submit}>
        <textarea
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) submit(e)
          }}
          placeholder="Cole a mensagem do cliente ou descreva o problema…"
          rows={3}
          aria-label="Pergunta"
        />
        <div className="composer-foot">
          <span className="muted small">{settings.provider === 'gemini' && settings.geminiKey ? 'IA: Gemini (grátis)' : 'IA: local, offline'}</span>
          <button className="send" type="submit" disabled={busy || !q.trim()} aria-label="Enviar">
            {busy ? '…' : '↑'}
          </button>
        </div>
      </form>

      {result && (
        <article className="card answer">
          <p className="muted small">Você perguntou: {asked}</p>
          <Markdown source={result.text} />
          <div className="conf">
            <span>Confiança</span>
            <span className="meter">
              <i style={{ width: `${Math.round(result.confidence * 100)}%` }} className={result.confidence < settings.studyThreshold ? 'low' : ''} />
            </span>
            <b>{Math.round(result.confidence * 100)}%</b>
          </div>
          {result.sources.length > 0 && (
            <div className="sources">
              <span className="muted small">Guias usados</span>
              {result.sources.map((h) => (
                <a key={h.guide.id} href={`#g/${h.guide.id}`} className="chip">
                  <Glyph cat={catOf(h.guide)} size={16} /> {h.guide.title}
                </a>
              ))}
            </div>
          )}
        </article>
      )}
    </section>
  )
}

export function GuideList({ guides, index, category }: { guides: Guide[]; index: SearchIndex; category?: string }) {
  const [q, setQ] = useState('')
  const cat = categories.find((c) => c.id === category)
  const list = useMemo(() => {
    const base = q.trim() ? index.search(q, 30).map((h) => h.guide) : guides
    return cat ? base.filter((g) => g.category === cat.id) : base
  }, [q, guides, index, cat])

  return (
    <section className="page">
      <h1 className="title">
        {cat ? (
          <>
            <Glyph cat={cat} size={28} /> {cat.name}
          </>
        ) : (
          'Todos os guias'
        )}
      </h1>
      <input className="search" placeholder="Buscar nos guias…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar" />
      <div className="list">
        {list.map((g) => (
          <a key={g.id} className="row" href={`#g/${g.id}`}>
            <b>{g.title}</b>
            <span>{g.summary}</span>
          </a>
        ))}
        {!list.length && <p className="muted">Nenhum guia encontrado.</p>}
      </div>
    </section>
  )
}

export function GuideView({ guide }: { guide?: Guide }) {
  const [note, setNote] = useState(() => (guide ? store.notes()[guide.id] ?? '' : ''))
  const [saved, setSaved] = useState(false)
  if (!guide) return <section className="page"><h1 className="title">Guia não encontrado</h1><a href="#guias">Ver todos os guias</a></section>
  const cat = catOf(guide)
  return (
    <section className="page">
      <a className="back" href={`#a/${guide.category}`}>‹ {cat?.name}</a>
      <h1 className="title">{guide.title}</h1>
      <p className="muted small">Atualizado em {new Date(guide.updatedAt + 'T12:00').toLocaleDateString('pt-BR')}</p>
      <div className="summary">{guide.summary}</div>
      <article className="card">
        <Markdown source={guide.body} />
      </article>
      <div className="card">
        <h3>Observações</h3>
        <textarea
          className="note"
          value={note}
          onChange={(e) => {
            setNote(e.target.value)
            setSaved(false)
          }}
          placeholder="Exceções, clientes que tiveram o caso, dúvidas…"
          rows={3}
        />
        <button
          className="btn"
          type="button"
          onClick={() => {
            store.saveNote(guide.id, note)
            setSaved(true)
          }}
        >
          {saved ? 'Salvo ✓' : 'Salvar observação'}
        </button>
      </div>
    </section>
  )
}

export function MetricsView({ guides, settings }: { guides: Guide[]; settings: Settings }) {
  const [tick, setTick] = useState(0)
  const m = useMemo(
    () => computeMetrics(store.events(), guides, settings.studyThreshold, store.resolvedStudy()),
    // tick força recalcular depois de marcar um item como resolvido
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [guides, settings.studyThreshold, tick],
  )
  const max = Math.max(1, ...m.perDay.map((d) => d.count))
  return (
    <section className="page">
      <h1 className="title">Métricas</h1>
      <div className="kpis">
        <div className="card kpi"><span>Perguntas</span><b>{m.questions}</b></div>
        <div className="card kpi"><span>Confiança média</span><b>{Math.round(m.avgConfidence * 100)}%</b></div>
        <div className="card kpi"><span>Para estudar</span><b>{m.lowConfidence.length}</b></div>
      </div>
      <div className="card">
        <h3>Perguntas por dia</h3>
        {m.perDay.length ? (
          <div className="bars">
            {m.perDay.map((d) => (
              <div key={d.day} className="bar" title={`${d.day}: ${d.count}`}>
                <i style={{ height: `${(d.count / max) * 100}%` }} />
                <span>{d.day.slice(8)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">Ainda sem perguntas. Faça uma na tela inicial.</p>
        )}
      </div>
      <div className="card">
        <h3>Para estudar</h3>
        <p className="muted small">Perguntas com confiança abaixo de {Math.round(settings.studyThreshold * 100)}%: lacunas que viram guias novos.</p>
        {m.lowConfidence.map((x) => (
          <div key={x.query} className="study">
            <span>{x.query}</span>
            <span className="muted small">{Math.round(x.confidence * 100)}%</span>
            <button className="btn" type="button" onClick={() => { store.resolveStudy(x.query); setTick(tick + 1) }}>Resolvido</button>
          </div>
        ))}
        {!m.lowConfidence.length && <p className="muted">Nada pendente.</p>}
      </div>
      <div className="card">
        <h3>Guias mais abertos</h3>
        {m.topGuides.length ? (
          <ol>{m.topGuides.map((t) => <li key={t.guide.id}><a href={`#g/${t.guide.id}`}>{t.guide.title}</a> · {t.opens}</li>)}</ol>
        ) : (
          <p className="muted">Nenhum guia aberto ainda.</p>
        )}
      </div>
    </section>
  )
}

export function SettingsView({ settings, onChange }: { settings: Settings; onChange: (s: Settings) => void }) {
  const set = <K extends keyof Settings>(k: K, v: Settings[K]) => onChange({ ...settings, [k]: v })
  return (
    <section className="page">
      <h1 className="title">Configurações</h1>
      <div className="card form">
        <label>
          Respostas
          <select value={settings.provider} onChange={(e) => set('provider', e.target.value as Settings['provider'])}>
            <option value="local">Local (offline, só com os guias)</option>
            <option value="gemini">Gemini (camada gratuita do Google)</option>
          </select>
        </label>
        {settings.provider === 'gemini' && (
          <>
            <label>
              Chave da API do Gemini
              <input type="password" value={settings.geminiKey} onChange={(e) => set('geminiKey', e.target.value)} placeholder="Cole aqui a sua chave" autoComplete="off" />
            </label>
            <p className="muted small">
              Gere grátis em aistudio.google.com. A chave fica só neste navegador e a pergunta é anonimizada antes de sair.
            </p>
          </>
        )}
        <label>
          Mandar para “Para estudar” abaixo de
          <select value={settings.studyThreshold} onChange={(e) => set('studyThreshold', Number(e.target.value))}>
            {[0.3, 0.45, 0.6, 0.75].map((v) => <option key={v} value={v}>{Math.round(v * 100)}% de confiança</option>)}
          </select>
        </label>
        <label>
          Tema
          <select value={settings.theme} onChange={(e) => set('theme', e.target.value as Settings['theme'])}>
            <option value="system">Do sistema</option>
            <option value="light">Claro</option>
            <option value="dark">Escuro</option>
          </select>
        </label>
      </div>
    </section>
  )
}
