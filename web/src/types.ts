export type CategoryId =
  | 'nf'
  | 'financeiro'
  | 'app'
  | 'tarefas'
  | 'permissoes'
  | 'chat'
  | 'estoque'
  | 'atendimento'

export interface Category {
  id: CategoryId
  name: string
  glyph: string
  color: string
}

export interface Guide {
  id: string
  title: string
  category: CategoryId
  summary: string
  /** Markdown leve: `## título`, listas `1.` e `-`, **negrito** e `código`. */
  body: string
  keywords: string[]
  /** Como o cliente conta o problema, com as palavras dele. */
  falas?: string[]
  updatedAt: string
}

export interface SearchHit {
  guide: Guide
  score: number
  /** Termos da pergunta que bateram no guia, para explicar o resultado. */
  matched: string[]
  /** Quanto cada termo somou na pontuação BM25 (para o painel de explicação). */
  contributions: { term: string; score: number }[]
  /** Similaridade de sentido (0 a 1), quando a busca semântica está ligada. */
  semantic?: number
  /** Quanto o sentido deste guia está mais perto da pergunta que a média dos outros. */
  destaque?: number
}

export interface Answer {
  text: string
  sources: SearchHit[]
  /** 0 a 1: quão bem os guias cobrem a pergunta. */
  confidence: number
  provider: 'local' | 'gemini'
  mode: 'bm25' | 'hibrida'
  /** Nenhum guia cobre a pergunta o bastante para responder. */
  naoSei?: boolean
  /** O guia parece ser o certo, mas a pergunta não dá certeza. */
  talvez?: boolean
  /** Por que a resposta não veio da IA escolhida. */
  aviso?: string
}
