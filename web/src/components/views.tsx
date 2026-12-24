import { useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { categories } from '../data/guides'
import { answer } from '../lib/ai'
import { draftReply } from '../lib/draft'
import { anonymize } from '../lib/anonymize'
import { queryTerms, tokenize } from '../lib/text'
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

const EXAMPLES = [
  'O técnico não consegue abrir a OS nova, diz que tem tarefa em andamento',
  'Rejeição: duplicidade de NF-e com diferença na chave de acesso',
  'Nosso bot fica respondendo o robô do cliente sem parar',
  'O estoque ficou negativo mas o técnico ainda tem peças',
]

const SPINE_HEIGHTS = [208, 176, 222, 236, 168, 192, 214, 184]

function Shelf({ guides }: { guides: Guide[] }) {
  return (
    <nav className="shelf" aria-label="Guias por área">
      {categories.map((c, i) => {
        const n = guides.filter((g) => g.category === c.id).length
        return (
          <a
            key={c.id}
            href={`#a/${c.id}`}
            className="spine"
            title={`${c.name}: ${n} ${n === 1 ? 'guia' : 'guias'}`}
            style={{ '--c': c.color, height: SPINE_HEIGHTS[i % SPINE_HEIGHTS.length], flexGrow: 3 + Math.min(n, 8) } as CSSProperties}
          >
            <span className="spine-name">{c.name}</span>
            <span className="spine-glyph" aria-hidden="true">{c.glyph}</span>
          </a>
        )
      })}
    </nav>
  )
}

export function Home({ index, settings, guides }: { index: SearchIndex; settings: Settings; guides: Guide[] }) {
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const [result, setResult] = useState<Answer | null>(null)
  const [asked, setAsked] = useState('')
  const [vote, setVote] = useState<'up' | 'down' | null>(null)

  const ask = async (text: string) => {
    const query = text.trim()
    if (!query || busy) return
    setBusy(true)
    setAsked(query)
    const res = await answer(query, index, settings, { guides, onModelProgress: (p) => setProgress(p < 100 ? p : null) })
    setProgress(null)
    store.log({ type: 'ask', query: anonymize(query).text, confidence: res.confidence, guideId: res.sources[0]?.guide.id })
    setResult(res)
    setVote(null)
    setQ('')
    setBusy(false)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    ask(q)
  }

  return (
    <section className="home">
      <header className={result || busy ? 'cover small-cover' : 'cover'}>
        <div className="cover-in">
          <div className="cover-text">
            <p>{greeting()}</p>
            <h1>O que o cliente perguntou?</h1>
          </div>
          {!result && !busy && <Shelf guides={guides} />}
        </div>
      </header>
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
          <span className="muted small">
            {settings.semantic ? 'Busca híbrida' : 'Busca por palavras'} ·{' '}
            {settings.provider === 'gemini' && settings.geminiKey ? 'IA: Gemini' : 'IA: local, offline'}
          </span>
          <button className="send" type="submit" disabled={busy || !q.trim()} aria-label="Enviar">
            {busy ? '…' : '↑'}
          </button>
        </div>
      </form>

      {!result && !busy && (
        <div className="examples" role="group" aria-label="Perguntas de exemplo">
          <p className="muted small">Experimente uma destas perguntas</p>
          {EXAMPLES.map((ex) => (
            <button key={ex} type="button" className="example" onClick={() => ask(ex)}>
              {ex}
            </button>
          ))}
        </div>
      )}

      {busy && (
        <div className="card thinking">
          {progress !== null ? `Baixando o modelo de IA (só na primeira vez)… ${Math.round(progress)}%` : 'Procurando nos guias…'}
        </div>
      )}

      {result && !busy && (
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
          {result.sources[0] && <Draft message={asked} guide={result.sources[0].guide} settings={settings} />}
          <div className="vote">
            <span className="muted small">A resposta ajudou?</span>
            {(['up', 'down'] as const).map((v) => (
              <button
                key={v}
                type="button"
                className={vote === v ? 'btn on' : 'btn'}
                aria-pressed={vote === v}
                aria-label={v === 'up' ? 'Ajudou' : 'Não ajudou'}
                onClick={() => {
                  setVote(v)
                  store.log({ type: 'feedback', query: anonymize(asked).text, value: v, guideId: result.sources[0]?.guide.id })
                }}
              >
                {v === 'up' ? '👍' : '👎'}
              </button>
            ))}
            {vote === 'down' && <span className="muted small">Anotado em “Para estudar”.</span>}
          </div>
          <Explain query={asked} answer={result} />
        </article>
      )}
    </section>
  )
}

function Draft({ message, guide, settings }: { message: string; guide: Guide; settings: Settings }) {
  const [text, setText] = useState('')
  const [copied, setCopied] = useState(false)
  const [loading, setLoading] = useState(false)
  const make = async () => {
    setLoading(true)
    setText(await draftReply(message, guide, settings))
    setLoading(false)
  }
  if (!text)
    return (
      <button type="button" className="btn draft-btn" onClick={make} disabled={loading}>
        {loading ? 'Escrevendo…' : '✉ Gerar resposta para o cliente'}
      </button>
    )
  return (
    <div className="draft">
      <div className="draft-head">
        <b className="small">Rascunho para o cliente</b>
        <button
          type="button"
          className="btn"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text)
              setCopied(true)
            } catch {
              setCopied(false)
            }
          }}
        >
          {copied ? 'Copiado ✓' : 'Copiar'}
        </button>
      </div>
      <textarea className="note" value={text} onChange={(e) => setText(e.target.value)} rows={9} aria-label="Rascunho" />
      <p className="muted small">Revise antes de enviar. Dados pessoais da mensagem não saem do seu navegador.</p>
    </div>
  )
}

function Explain({ query, answer: res }: { query: string; answer: Answer }) {
  const base = tokenize(query)
  const terms = queryTerms(query)
  const synonyms = terms.filter((t) => !base.includes(t))
  const max = Math.max(1e-9, ...res.sources.map((h) => h.score))
  return (
    <details className="explain">
      <summary>Por que essa resposta?</summary>
      <div className="explain-body">
        <p className="small">
          <b>1. O que entendi da pergunta.</b> Tirei acentos, plurais e palavras vazias:
        </p>
        <div className="tokens">
          {base.map((t) => <span key={t} className="tok">{t}</span>)}
          {synonyms.map((t) => <span key={t} className="tok syn" title="sinônimo do domínio">+ {t}</span>)}
        </div>
        <p className="small">
          <b>2. Como pontuei os guias.</b>{' '}
          {res.mode === 'hibrida'
            ? 'Busca híbrida: juntei a posição de cada guia na busca por palavras (BM25) e na busca por sentido (embeddings) com Reciprocal Rank Fusion.'
            : 'BM25: termos raros e repetidos no título e nas palavras-chave valem mais.'}
        </p>
        {res.sources.map((h) => (
          <div key={h.guide.id} className="xrow">
            <div className="xhead">
              <span>{h.guide.title}</span>
              <span className="muted small">
                {res.mode === 'hibrida' ? `RRF ${h.score.toFixed(4)}` : `BM25 ${h.score.toFixed(2)}`}
                {h.semantic !== undefined && ` · sentido ${(h.semantic * 100).toFixed(0)}%`}
              </span>
            </div>
            <div className="xbar"><i style={{ width: `${(h.score / max) * 100}%` }} /></div>
            {h.contributions.length > 0 && (
              <div className="tokens">
                {h.contributions.slice(0, 6).map((c) => (
                  <span key={c.term} className="tok">{c.term} <b>+{c.score.toFixed(2)}</b></span>
                ))}
              </div>
            )}
          </div>
        ))}
        <p className="small">
          <b>3. Confiança {Math.round(res.confidence * 100)}%.</b> Calculada pela parte da pergunta que o 1º guia cobre e pela distância dele para o 2º. Abaixo do limite, a pergunta vai para “Para estudar”.
        </p>
      </div>
    </details>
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
      <div className="title-row">
        <h1 className="title">{guide.title}</h1>
        <a className="btn" href={`#editar/${guide.id}`}>Editar</a>
      </div>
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
        <div className="card kpi"><span>Aprovação 👍</span><b>{m.feedback.up + m.feedback.down ? `${Math.round((m.feedback.up / (m.feedback.up + m.feedback.down)) * 100)}%` : '—'}</b></div>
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
        <p className="muted small">Perguntas com confiança abaixo de {Math.round(settings.studyThreshold * 100)}% ou marcadas com 👎: lacunas que viram guias novos.</p>
        {m.lowConfidence.map((x) => (
          <div key={x.query} className="study">
            <span>{x.query}</span>
            <span className="muted small">{x.reason === 'marcada como errada' ? '👎' : `${Math.round(x.confidence * 100)}%`}</span>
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
        <label className="check">
          <input type="checkbox" checked={settings.semantic} onChange={(e) => set('semantic', e.target.checked)} />
          <span>
            Busca semântica (híbrida)
            <small className="muted"> Entende o sentido da frase, não só as palavras. Baixa um modelo de IA de ~120 MB uma vez e roda no seu navegador, sem custo.</small>
          </span>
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
