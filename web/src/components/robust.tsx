import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from 'react'

declare global {
  interface Window {
    Monitor?: { capture: (error: unknown) => void }
  }
}

/** Se uma tela quebrar, mostra uma mensagem em vez de deixar o app em branco. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    window.Monitor?.capture(error)
    try {
      const log = JSON.parse(localStorage.getItem('corpora.errors') ?? '[]') as unknown[]
      log.push({ at: new Date().toISOString(), message: error.message, stack: info.componentStack?.slice(0, 1000) })
      localStorage.setItem('corpora.errors', JSON.stringify(log.slice(-20)))
    } catch {
    }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="crash" role="alert">
        <span className="logo">光</span>
        <h1>Algo deu errado nesta tela.</h1>
        <p className="muted">Seus guias e anotações continuam salvos. Tente recarregar.</p>
        <div className="row-btns">
          <button type="button" className="btn primary" onClick={() => location.reload()}>Recarregar</button>
          <button
            type="button"
            className="btn"
            onClick={() => {
              location.hash = ''
              this.setState({ error: null })
            }}
          >
            Voltar ao início
          </button>
        </div>
        <details className="muted small">
          <summary>Detalhes técnicos</summary>
          <code>{this.state.error.message}</code>
        </details>
      </div>
    )
  }
}

function useOnline(): boolean {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine))
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    addEventListener('online', on)
    addEventListener('offline', off)
    return () => {
      removeEventListener('online', on)
      removeEventListener('offline', off)
    }
  }, [])
  return online
}

export function OfflineBanner() {
  const online = useOnline()
  if (online) return null
  return (
    <div className="offline" role="status">
      Sem internet. A busca, os guias e o rascunho continuam funcionando; o Gemini e o primeiro download da busca semântica, não.
    </div>
  )
}
