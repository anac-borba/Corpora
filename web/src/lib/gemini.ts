import type { Settings } from './store'

const ESPERA = 30_000

/** Falha do Gemini já com a explicação que aparece na tela. */
export class FalhaGemini extends Error {}

const MOTIVOS: Record<number, string> = {
  400: 'O Gemini recusou o pedido. Confira a chave e o modelo em Configurações.',
  401: 'O Gemini recusou a chave. Confira em Configurações.',
  403: 'O Gemini recusou a chave. Confira em Configurações.',
  404: 'O modelo do Gemini não existe mais. Troque em Configurações.',
  429: 'O limite gratuito do Gemini acabou por enquanto.',
}

export async function pedirAoGemini(corpo: { contents: unknown; systemInstruction?: unknown }, temperatura: number, settings: Settings): Promise<string> {
  const controle = new AbortController()
  const relogio = setTimeout(() => controle.abort(), ESPERA)
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(settings.geminiModel)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.geminiKey },
      body: JSON.stringify({ ...corpo, generationConfig: { temperature: temperatura, maxOutputTokens: 4096 } }),
      signal: controle.signal,
    })
    if (!res.ok) throw new FalhaGemini(MOTIVOS[res.status] ?? `O Gemini respondeu com o erro ${res.status}.`)
    const dados = (await res.json()) as { candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[] }
    const partes = dados.candidates?.[0]?.content?.parts ?? []
    const texto = partes.filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim()
    if (!texto) throw new FalhaGemini('O Gemini não devolveu nenhum texto.')
    return texto
  } catch (e) {
    if (e instanceof FalhaGemini) throw e
    throw new FalhaGemini(controle.signal.aborted ? 'O Gemini demorou demais para responder.' : 'Não consegui falar com o Gemini.')
  } finally {
    clearTimeout(relogio)
  }
}
