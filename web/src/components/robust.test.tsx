import { act, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ErrorBoundary, OfflineBanner } from './robust'

function Bomba(): never {
  throw new Error('quebrou')
}

describe('robustez', () => {
  it('tela que quebra mostra mensagem e guarda o erro', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<ErrorBoundary><Bomba /></ErrorBoundary>)
    expect(screen.getByRole('alert')).toHaveTextContent('Algo deu errado nesta tela.')
    expect(JSON.parse(localStorage.getItem('corpora.errors')!)[0].message).toBe('quebrou')
  })
  it('avisa quando fica sem internet', () => {
    render(<OfflineBanner />)
    expect(screen.queryByRole('status')).toBeNull()
    act(() => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
      dispatchEvent(new Event('offline'))
    })
    expect(screen.getByRole('status')).toHaveTextContent('Sem internet')
  })
})
