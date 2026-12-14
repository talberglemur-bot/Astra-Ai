import { gateway, generateText } from 'ai'
import { NextResponse } from 'next/server'
import { z } from 'zod'

export const runtime = 'nodejs'

const requestSchema = z.object({
  question: z.string().trim().min(1).max(2000),
  subject: z.enum(['kjemi', 'matematikk', 'biologi', 'generelt']).default('kjemi'),
  screenshot: z.string().max(3_500_000).optional(),
  context: z.string().trim().max(1500).optional(),
  mode: z.enum(['chat', 'word', 'selection']).default('chat'),
  live: z.boolean().optional(),
})

const modeInstructions = {
  chat: 'Svar på spørsmålet til eleven.',
  word: 'Eleven trykket på et ord i læreboka. Forklar hva ordet betyr i denne sammenhengen med 2–4 korte setninger, og gi gjerne et enkelt eksempel. Ikke bruk overskrifter.',
  selection: 'Eleven har markert et utdrag fra læreboka og stiller et spørsmål om det. Ta utgangspunkt i utdraget og forklar tydelig og pedagogisk.',
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin')
  if (origin) {
    let originHost: string | null = null
    try {
      originHost = new URL(origin).host
    } catch {
      return NextResponse.json({ error: 'Forespørselen kom fra en ukjent adresse. Last siden på nytt og prøv igjen.' }, { status: 403 })
    }

    const allowedHosts = [request.headers.get('x-forwarded-host'), request.headers.get('host')]
      .filter((host): host is string => Boolean(host))
    const sameOriginFetch = request.headers.get('sec-fetch-site') === 'same-origin'
    if (!allowedHosts.includes(originHost) && !sameOriginFetch) {
      return NextResponse.json({ error: 'Forespørselen kom fra en ukjent adresse. Last siden på nytt og prøv igjen.' }, { status: 403 })
    }
  }

  const contentLength = Number(request.headers.get('content-length') || 0)
  if (contentLength > 4_000_000) {
    return NextResponse.json({ error: 'Bildet er for stort. Prøv et mindre skjermbilde.' }, { status: 413 })
  }

  const parsed = requestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) {
    return NextResponse.json({ error: 'Skriv et spørsmål på maks 2000 tegn.' }, { status: 400 })
  }

  const { question, subject, screenshot, context, mode, live } = parsed.data
  if (screenshot && !/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(screenshot)) {
    return NextResponse.json({ error: 'Skjermbildet har et ugyldig format.' }, { status: 400 })
  }

  try {
    const text = context ? `Utdrag fra læreboka:\n«${context}»\n\n${question}` : question
    const content = [{ type: 'text' as const, text }]
    if (screenshot) {
      content.push({ type: 'image' as const, image: Buffer.from(screenshot.split(',')[1], 'base64') } as never)
    }

    const result = await generateText({
      model: gateway('openai/gpt-4.1-mini'),
      system: `Du er Astra, en trygg og oppmuntrende norsk fagveileder. Svar på bokmål, og ikke anta eller finn på navn, alder, innlogging eller personlige opplysninger om den som spør. Fagområde: ${subject}. Forklar fagstoff steg for steg, vis utregninger med tydelige enheter, og hjelp eleven å forstå fremfor å bare gi svaret. ${live ? 'Eleven deler skjermen sin direkte med deg, og bildet viser skjermen akkurat nå. Se på det eleven jobber med og svar ut fra det.' : 'Hvis det er et skjermbilde, se etter oppgaven på bildet og kommenter bare relevant faglig innhold.'} Ikke påstå at du ser noe som ikke er synlig. Hold svaret tydelig og passe kort. ${modeInstructions[mode]}`,
      prompt: [{ role: 'user', content }],
      maxOutputTokens: 700,
    })

    return NextResponse.json({ answer: result.text })
  } catch (error) {
    console.error('[Astra tutor] AI request failed', error)
    const gatewayAuthenticationMissing = error instanceof Error && error.name === 'GatewayAuthenticationError'
    return NextResponse.json({
      error: gatewayAuthenticationMissing
        ? 'Denne forhåndsvisningen fikk ikke tilgang til Vercel AI Gateway. AI-integrasjonen må være tilgjengelig i prosjektets preview-miljø før Astra kan svare.'
        : 'Astra fikk ikke svar fra AI-tjenesten akkurat nå. Prøv igjen om litt.',
    }, { status: gatewayAuthenticationMissing ? 503 : 502 })
  }
}
