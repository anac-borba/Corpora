import { useState, type KeyboardEvent, type ReactNode } from 'react'

export function Stepper({ steps }: { steps: ReactNode[] }) {
  const [i, setI] = useState(0)
  const [dir, setDir] = useState<'fwd' | 'back'>('fwd')
  const [all, setAll] = useState(false)
  const n = steps.length
  const last = i === n - 1

  const go = (k: number) => {
    if (k < 0 || k >= n) return
    setDir(k < i ? 'back' : 'fwd')
    setI(k)
  }
  const next = () => (last ? setAll(true) : go(i + 1))
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') next()
    if (e.key === 'ArrowLeft') go(i - 1)
  }

  return (
    <div className="stp" tabIndex={0} onKeyDown={onKey} aria-roledescription="passo a passo">
      <div className="stp-top">
        <span>{all ? `${n} passos` : `Passo ${i + 1} de ${n}`}</span>
        <button type="button" className="link" onClick={() => setAll(!all)}>
          {all ? 'Ver em passos' : 'Ver todos'}
        </button>
      </div>
      {all ? (
        <ol className="stp-list">
          {steps.map((s, k) => (
            <li key={k}>{s}</li>
          ))}
        </ol>
      ) : (
        <>
          <div className="stp-bar">
            <i style={{ width: `${((i + 1) / n) * 100}%` }} />
          </div>
          <div className={`stp-slide ${dir}`} key={i} aria-live="polite">
            <span className="stp-n">{i + 1}</span>
            <div>{steps[i]}</div>
          </div>
          <div className="stp-foot">
            <div className="stp-dots">
              {steps.map((_, k) => (
                <button
                  key={k}
                  type="button"
                  aria-label={`Passo ${k + 1}`}
                  className={k === i ? 'on' : ''}
                  onClick={() => go(k)}
                />
              ))}
            </div>
            <div className="stp-btns">
              <button type="button" className="btn" disabled={i === 0} onClick={() => go(i - 1)}>
                Anterior
              </button>
              <button type="button" className="btn primary" onClick={next}>
                {last ? 'Concluído ✓' : 'Próximo'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
