import { useEffect, useState } from 'react'

interface EvalResult {
  name: string
  split: 'tune' | 'antigo' | 'gemma' | 'pesos' | 'modelo' | 'pessoas'
  n: number
  top1: number
  top3: number
  mrr: number
  misses: { q: string; expected: string; got: string; pos: number }[]
}
interface Sabe { name: string; certas: number; dentro: number; erradas: number; recusadas: number; fora: number; semLimite: number; comLimite: number; talvezCertas: number; talvezErradas: number; talvezFora: number }
interface EvalData {
  cases: number
  generatedAt: string
  results: EvalResult[]
  sabe?: Sabe[]
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`

export function EvalView() {
  const [data, setData] = useState<EvalData | null | undefined>(undefined)
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}eval.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => setData(null))
  }, [])
  const test = data?.results.filter((r) => r.split === 'modelo')

  return (
    <section className="page">
      <h1 className="title">Avaliação da busca</h1>
      <p className="muted">
        Cada commit roda a busca contra perguntas fictícias e mede se o guia certo
        aparece. Estes números são gerados automaticamente no CI, não escritos à mão.
      </p>
      {data === undefined && <p className="muted">Carregando…</p>}
      {data === null && <p className="muted">Resultado ainda não gerado. Rode <code>npm run eval</code>.</p>}
      {data && test && (
        <>
          <div className="kpis">
            <div className="card kpi"><span>Perguntas avaliadas</span><b>{data.cases}</b></div>
            <div className="card kpi"><span>Top-1 no teste</span><b>{pct(Math.max(...test.map((r) => r.top1)))}</b></div>
            <div className="card kpi"><span>Top-3 no teste</span><b>{pct(Math.max(...test.map((r) => r.top3)))}</b></div>
          </div>
          <p className="muted small">
            Os números abaixo são das {test[0]?.n} perguntas de teste. Outro modelo de IA escreveu cada uma, sabendo só a situação e sem ver os guias. As outras
            serviram para ajustar a busca, e aparecem no relatório do projeto.
          </p>
          <div className="card">
            <h3>Comparação</h3>
            {(['top1', 'top3', 'mrr'] as const).map((m) => (
              <div key={m} className="cmp">
                <span className="cmp-l">{m === 'top1' ? 'Acerto em 1º (Top-1)' : m === 'top3' ? 'Entre os 3 primeiros (Top-3)' : 'MRR'}</span>
                {test.map((r) => (
                  <div key={r.name + r.split} className="cmp-row">
                    <span className="muted small">{r.name}</span>
                    <span className="cmp-bar"><i className={r.name.startsWith('Duas') ? 'alt' : ''} style={{ width: `${r[m] * 100}%` }} /></span>
                    <b>{m === 'mrr' ? r[m].toFixed(3) : pct(r[m])}</b>
                  </div>
                ))}
              </div>
            ))}
            <p className="muted small">Gerado em {new Date(data.generatedAt).toLocaleString('pt-BR')}.</p>
          </div>
          {data.sabe && (
            <div className="card">
              <h3>Quando ele diz que não sabe</h3>
              <p className="muted small">
                Outras {data.sabe[0].fora} perguntas de teste não têm resposta em nenhum guia. O limite para responder foi escolhido com perguntas diferentes destas.
              </p>
              <table className="tbl">
                <thead><tr><th>Busca</th><th>Acerto quando responde</th><th>Respondeu errado</th><th>“Parece ser isto”</th><th>Recusou o que não tem</th></tr></thead>
                <tbody>
                  {data.sabe.map((s) => (
                    <tr key={s.name}><td>{s.name}</td><td>{pct(s.comLimite)}</td><td>{s.erradas} de {s.dentro}</td><td>{s.talvezCertas} de {s.talvezCertas + s.talvezErradas + s.talvezFora} certas</td><td>{s.recusadas} de {s.fora}</td></tr>
                  ))}
                </tbody>
              </table>
              <p className="muted small">O custo: das {data.sabe[0].dentro} perguntas com guia, ele respondeu {data.sabe.map((s) => `${s.certas} (${s.name.toLowerCase()})`).join(' e ')}. “Parece ser isto” mostra os passos e pede para conferir. No resto, ele só lista os guias mais parecidos.</p>
            </div>
          )}
          {test.map((r) => (
            <div key={r.name + r.split} className="card">
              <h3>Onde errou: {r.name}</h3>
              {r.misses.length ? (
                <table className="tbl">
                  <thead><tr><th>Pergunta</th><th>Esperado</th><th>Veio primeiro</th><th>Posição</th></tr></thead>
                  <tbody>
                    {r.misses.map((x) => (
                      <tr key={x.q}><td>{x.q}</td><td><code>{x.expected}</code></td><td><code>{x.got}</code></td><td>{x.pos < 0 ? '—' : x.pos}</td></tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="muted">Acertou todas em 1º lugar.</p>
              )}
            </div>
          ))}
        </>
      )}
    </section>
  )
}

export function AboutView() {
  return (
    <section className="page about">
      <h1 className="title">Sobre o Corpora</h1>
      <div className="card">
        <h3>O problema</h3>
        <p>
          No suporte de um SaaS, as respostas costumam ficar espalhadas entre conversas, planilhas e a memória de quem tem
          mais experiência. Vivi isso como estagiária: cada caso novo começa do zero, e quem está chegando depende de
          perguntar para alguém. Os guias e as perguntas desta demonstração são de um sistema inventado, o Vereda.
        </p>
      </div>
      <div className="card">
        <h3>O que o Corpora faz</h3>
        <ul>
          <li>A analista cola a mensagem do cliente e recebe o guia certo, em passos, com a confiança da resposta.</li>
          <li>O que ele não sabe vira “Para estudar”: a base cresce com os próprios atendimentos.</li>
          <li>Dados pessoais (CPF, CNPJ, telefone, senhas) saem do texto antes de qualquer coisa.</li>
        </ul>
      </div>
      <div className="card">
        <h3>Como funciona</h3>
        <ul>
          <li><b>Busca BM25 por campos</b> com português normalizado e sinônimos do domínio.</li>
          <li><b>Busca híbrida opcional</b>: embeddings (multilingual-e5-small) rodando no navegador, fundidos ao BM25 por Reciprocal Rank Fusion.</li>
          <li><b>Avaliação automática</b> no CI com Top-1, Top-3 e MRR, publicada na aba Avaliação.</li>
          <li><b>Zero custo</b>: GitHub Pages, GitHub Actions e IA opcional na camada gratuita.</li>
        </ul>
      </div>
      <div className="card">
        <h3>Feito por</h3>
        <p>
          Ana Clara Alcântara, estudante de Engenharia de Computação e analista de suporte técnico. Código em{' '}
          <a href="https://github.com/anac-borba/Corpora">github.com/anac-borba/Corpora</a>.
        </p>
      </div>
    </section>
  )
}
