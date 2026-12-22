import { useEffect, useMemo, useState } from 'react'
import { categories, guides } from './data/guides'
import { SearchIndex } from './lib/search'
import { store, type Settings } from './lib/store'
import { Glyph, GuideList, GuideView, Home, MetricsView, SettingsView } from './components/views'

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
  const index = useMemo(() => new SearchIndex(guides), [])
  const [route, param] = hash.split('/')

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
  }, [settings.theme])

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
    { href: '#metricas', label: 'Métricas', ic: '数', on: route === 'metricas' },
    { href: '#config', label: 'Configurações', ic: '设', on: route === 'config' },
  ]

  let view
  if (route === 'g') view = <GuideView key={param} guide={guides.find((g) => g.id === param)} />
  else if (route === 'a') view = <GuideList key={param} guides={guides} index={index} category={param} />
  else if (route === 'guias') view = <GuideList guides={guides} index={index} />
  else if (route === 'metricas') view = <MetricsView guides={guides} settings={settings} />
  else if (route === 'config') view = <SettingsView settings={settings} onChange={saveSettings} />
  else view = <Home index={index} settings={settings} />

  return (
    <div className="shell">
      <aside className="side">
        <a className="brand" href="#">
          <span className="logo">光</span> Sabi
        </a>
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
      <main className="main">{view}</main>
    </div>
  )
}
