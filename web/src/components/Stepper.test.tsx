import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Markdown } from './Markdown'

const src = '## Como resolver\n1. Abrir a tela\n2. Editar o campo\n3. Salvar'

describe('passo a passo', () => {
  it('lista com 3+ passos vira stepper e navega', () => {
    render(<Markdown source={src} />)
    expect(screen.getByText('Passo 1 de 3')).toBeInTheDocument()
    expect(screen.getByText('Abrir a tela')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Próximo'))
    expect(screen.getByText('Passo 2 de 3')).toBeInTheDocument()
    expect(screen.getByText('Editar o campo')).toBeInTheDocument()
  })
  it('"Ver todos" mostra a lista inteira', () => {
    render(<Markdown source={src} />)
    fireEvent.click(screen.getByText('Ver todos'))
    expect(screen.getByText('Salvar')).toBeInTheDocument()
    expect(screen.getByText('Abrir a tela')).toBeInTheDocument()
  })
  it('não renderiza HTML vindo do texto', () => {
    const { container } = render(<Markdown source={'<img src=x onerror=alert(1)>'} />)
    expect(container.querySelector('img')).toBeNull()
  })
})
