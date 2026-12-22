import type { Guide } from '../types'
import { anonymize } from './anonymize'
import type { Settings } from './store'

// Rascunho da mensagem para o cliente, no tom do atendimento:
// cumprimento, causa em linguagem simples, passos e confirmação no final.

function steps(body: string): string[] {
  return body
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => /^\d+[.)]\s/.test(l))
    .map((l) => l.replace(/^\d+[.)]\s/, '').replace(/\*\*/g, ''))
}

/** Tenta achar o nome de quem escreveu ("Oi, aqui é a Maria", "sou o João"). */
export function guessName(message: string): string | undefined {
  const m = message.match(/\b(?:sou (?:a |o )?|aqui é (?:a |o )?|meu nome é )([A-ZÀ-Ú][a-zà-ú]+)/)
  return m?.[1]
}

export function templateDraft(message: string, guide: Guide): string {
  const name = guessName(message)
  const list = steps(guide.body)
  const cause = guide.summary.replace(/\.$/, '')
  return [
    `Oi${name ? `, ${name}` : ''}! Tudo bem? 😊`,
    '',
    `Entendi o que está acontecendo. ${cause}.`,
    ...(list.length ? ['', 'Para resolver:', ...list.map((s, i) => `${i + 1}. ${s}`)] : []),
    '',
    'Me conta se deu certinho aí? Se aparecer qualquer mensagem diferente, me manda um print que eu te ajudo. 😉',
  ].join('\n')
}

export async function geminiDraft(message: string, guide: Guide, settings: Settings): Promise<string> {
  const { text: safe } = anonymize(message)
  const prompt = `Escreva a resposta de uma analista de suporte para o cliente abaixo, em português do Brasil,
calorosa e curta: cumprimente, explique a causa em linguagem simples, dê os passos numerados com o caminho
exato das telas e termine perguntando se deu certo. Use SÓ o guia. Não invente telas.

GUIA: ${guide.title}
Resumo: ${guide.summary}
${guide.body}

MENSAGEM DO CLIENTE:
${safe}`
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(settings.geminiModel)}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': settings.geminiKey },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { temperature: 0.4, maxOutputTokens: 600 } }),
    },
  )
  if (!res.ok) throw new Error(`Gemini respondeu ${res.status}`)
  const data = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] }
  return data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? '').join('').trim() ?? ''
}

export async function draftReply(message: string, guide: Guide, settings: Settings): Promise<string> {
  if (settings.provider === 'gemini' && settings.geminiKey) {
    try {
      const text = await geminiDraft(message, guide, settings)
      if (text) return text
    } catch {
      // cai para o modelo de texto
    }
  }
  return templateDraft(message, guide)
}
