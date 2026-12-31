import { useEffect, useRef, useState } from 'react'
import { baixar, desligar, guardaArquivo, ligado, ligarExistente, ligarNovo, receber, sincronizar } from '../lib/aparelhos'
import { MIN_SENHA } from '../lib/sincronia'

export function Aparelhos({ onChanged }: { onChanged: () => void }) {
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState<string | null>(null)
  const [aviso, setAviso] = useState('')
  const [erro, setErro] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const entrada = useRef<HTMLInputElement>(null)
  useEffect(() => { void ligado().then(setNome) }, [])

  const fazer = async (acao: () => Promise<unknown>, pronto: string) => {
    setErro('')
    setAviso('')
    setOcupado(true)
    try {
      await acao()
      setSenha('')
      setNome(await ligado())
      setAviso(pronto)
      onChanged()
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setErro(e instanceof Error ? e.message : 'Não consegui sincronizar.')
    } finally {
      setOcupado(false)
    }
  }
  const levar = async () => {
    const arquivo = await baixar(senha)
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [arquivo] })) return navigator.share({ files: [arquivo] })
    const url = URL.createObjectURL(arquivo)
    Object.assign(document.createElement('a'), { href: url, download: arquivo.name }).click()
    URL.revokeObjectURL(url)
  }
  const curta = senha.length < MIN_SENHA

  return (
    <div className="card form">
      <h3>Outros aparelhos</h3>
      {nome ? (
        <>
          <p className="muted small">Ligado ao arquivo {nome}. Ele sincroniza quando o app abre.</p>
          <div className="row-btns">
            <button type="button" className="btn primary" disabled={ocupado} onClick={() => fazer(async () => { if (!(await sincronizar(true))) throw new Error('Sem permissão para abrir o arquivo.') }, 'Sincronizado.')}>Sincronizar agora</button>
            <button type="button" className="btn" disabled={ocupado} onClick={() => fazer(desligar, 'Desligado. O arquivo continua onde está.')}>Desligar</button>
          </div>
        </>
      ) : (
        <>
          <label>
            Senha da sincronia
            <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="off" aria-describedby="senha-dica" />
          </label>
          <p className="muted small" id="senha-dica">Use a mesma em todos, com pelo menos {MIN_SENHA} letras. Sem ela, ninguém abre o arquivo, nem eu.</p>
          <div className="row-btns">
            {guardaArquivo() ? (
              <>
                <button type="button" className="btn primary" disabled={curta || ocupado} onClick={() => fazer(() => ligarNovo(senha), 'Ligado. Guarde o arquivo numa pasta que seus aparelhos veem.')}>Criar arquivo</button>
                <button type="button" className="btn" disabled={curta || ocupado} onClick={() => fazer(() => ligarExistente(senha), 'Ligado e sincronizado.')}>Usar um que já existe</button>
              </>
            ) : (
              <>
                <button type="button" className="btn primary" disabled={curta || ocupado} onClick={() => fazer(levar, 'Pronto. Abra o arquivo no outro aparelho.')}>Levar daqui</button>
                <button type="button" className="btn" disabled={curta || ocupado} onClick={() => entrada.current?.click()}>Trazer para cá</button>
                <input ref={entrada} type="file" hidden aria-label="Arquivo da sincronia" onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (f) void fazer(() => receber(f, senha), 'Pronto. O que estava no arquivo está aqui.')
                }} />
              </>
            )}
          </div>
        </>
      )}
      {aviso && <p className="muted small" role="status">{aviso}</p>}
      {erro && <p className="errors" role="alert">{erro}</p>}
    </div>
  )
}
