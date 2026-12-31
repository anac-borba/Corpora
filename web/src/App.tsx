import { useEffect, useMemo, useState } from 'react'
import { categories } from './data/guides'
import { listGuides } from './lib/guidesRepo'
import { Editor, GuideTools, Palette } from './components/editor'
import { SearchIndex } from './lib/search'
import { store, type Settings } from './lib/store'
import { Glyph, GuideList, GuideView, Home, MetricsView, SettingsView } from './components/views'
import { AboutView, EvalView } from './components/pages'
import { Aparelhos } from './components/aparelhos'
import { ligado, sincronizar } from './lib/aparelhos'
import { ErrorBoundary, OfflineBanner } from './components/robust'

function useHash(): string {
  const [hash, setHash] = useState(() => location.hash.slice(1))
  useEffect(() => {
    const on = () => setHash(location.hash.slice(1))
    addEventListener('hashchange', on)
    return () => removeEventListener('hashchange', on)
  }, [])
  return hash
}

export default function App() {
  const hash = useHash()
  const [settings, setSettings] = useState<Settings>(() => store.settings())
  const [guides, setGuides] = useState(() => listGuides())
  const refresh = () => setGuides(listGuides())
  const index = useMemo(() => new SearchIndex(guides), [guides])
  const [route, param] = hash.split('/')

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])

  useEffect(() => {
    void ligado().then((nome) => (nome ? sincronizar(false) : false)).then((mudou) => { if (mudou) refresh() }).catch(() => {})
  }, [])

  useEffect(() => {
    if (route === 'g' && param) store.log({ type: 'open', guideId: param })
    window.scrollTo(0, 0)
  }, [route, param])

  const saveSettings = (s: Settings) => {
    setSettings(s)
    store.saveSettings(s)
  }

  const nav = [
    { href: '#', label: 'Início', ic: '家', on: !route },
    { href: '#guias', label: 'Todos os guias', ic: '书', on: route === 'guias' },
    { href: '#avaliacao', label: 'Avaliação da IA', ic: '评', on: route === 'avaliacao' },
    { href: '#metricas', label: 'Métricas', ic: '数', on: route === 'metricas' },
    { href: '#sobre', label: 'Sobre o projeto', ic: '光', on: route === 'sobre' },
    { href: '#config', label: 'Configurações', ic: '设', on: route === 'config' },
  ]

  let view
  if (route === 'g') view = <GuideView key={param} guide={guides.find((g) => g.id === param)} />
  else if (route === 'a') view = <GuideList key={param} guides={guides} index={index} category={param} />
  else if (route === 'guias') view = <GuideList guides={guides} index={index} />
  else if (route === 'metricas') view = <MetricsView guides={guides} settings={settings} />
  else if (route === 'editar') view = <Editor key={param} guide={guides.find((g) => g.id === param)} onSaved={refresh} />
  else if (route === 'novo') view = <Editor key="novo" onSaved={refresh} />
  else if (route === 'avaliacao') view = <EvalView />
  else if (route === 'sobre') view = <AboutView />
  else if (route === 'config') view = (
      <>
        <SettingsView settings={settings} onChange={saveSettings} />
        <section className="page"><GuideTools onChanged={refresh} /></section>
        <section className="page"><Aparelhos onChanged={refresh} /></section>
      </>
    )
  else view = <Home index={index} settings={settings} guides={guides} />

  return (
    <div className="shell">
      <aside className="side">
        <a className="brand" href="#">
          <span className="logo">光</span> Corpora
        </a>
        <button type="button" className="kbar" onClick={() => dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }))}>
          Buscar… <kbd>Ctrl K</kbd>
        </button>
        <nav>
          {nav.map((n) => (
            <a key={n.href} href={n.href} className={n.on ? 'nv on' : 'nv'}>
              <span className="nv-ic">{n.ic}</span>
              {n.label}
            </a>
          ))}
        </nav>
        <p className="side-h">Áreas</p>
        <nav>
          {categories.map((c) => (
            <a key={c.id} href={`#a/${c.id}`} className={route === 'a' && param === c.id ? 'nv on' : 'nv'}>
              <Glyph cat={c} size={18} />
              {c.name}
              <span className="count">{guides.filter((g) => g.category === c.id).length}</span>
            </a>
          ))}
        </nav>
      </aside>
      <main className="main">
        <OfflineBanner />
        <ErrorBoundary key={hash}>{view}</ErrorBoundary>
      </main>
      <Palette index={index} />
    </div>
  )
}
