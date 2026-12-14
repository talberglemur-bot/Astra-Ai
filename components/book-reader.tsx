'use client'

import { useState, type FormEvent, type MouseEvent, type ReactNode } from 'react'
import { ArrowLeft, BookOpen, LoaderCircle, Sparkles, X } from 'lucide-react'

type BookReaderProps = {
  title: string
  subject: string
  level: string
  description: string
  children: ReactNode
}

function getWordAtPoint(x: number, y: number) {
  const doc = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
  }
  const range = doc.caretRangeFromPoint?.(x, y)
  const caret = doc.caretPositionFromPoint?.(x, y)
  const position = range
    ? { node: range.startContainer, offset: range.startOffset }
    : caret
      ? { node: caret.offsetNode, offset: caret.offset }
      : null
  if (!position || position.node.nodeType !== Node.TEXT_NODE || !position.node.textContent) return null
  const text = position.node.textContent
  const match = [...text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}-]*/gu)].find((item) => {
    const start = item.index ?? 0
    return position.offset >= start && position.offset <= start + item[0].length
  })
  if (!match || !position.node.parentElement?.closest('.book-prose')) return null
  const selectionRange = document.createRange()
  selectionRange.setStart(position.node, match.index ?? 0)
  selectionRange.setEnd(position.node, (match.index ?? 0) + match[0].length)
  window.getSelection()?.removeAllRanges()
  window.getSelection()?.addRange(selectionRange)
  return match[0]
}

export function BookReader({ title, subject, level, description, children }: BookReaderProps) {
  const [selectedWord, setSelectedWord] = useState('')
  const [selectedContext, setSelectedContext] = useState('')
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [askOpen, setAskOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')

  function rememberSelection(word: string) {
    const selection = window.getSelection()?.toString().trim()
    const text = selection || word
    if (!text || text.length > 120) return
    const paragraph = window.getSelection()?.anchorNode?.parentElement?.closest('p')
    setSelectedWord(text)
    setSelectedContext(paragraph?.textContent?.trim().slice(0, 500) || '')
  }

  function handleWordClick(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest('button, a, input, textarea')) return
    const selection = window.getSelection()?.toString().trim()
    if (selection) {
      rememberSelection(selection)
      return
    }
    if (!event.clientX && !event.clientY) return
    const word = getWordAtPoint(event.clientX, event.clientY)
    if (word) rememberSelection(word)
  }

  function askAboutWord() {
    setQuestion(`Hva betyr «${selectedWord}» i denne teksten? Forklar det enkelt med utgangspunkt i: «${selectedContext}»`)
    setAnswer('')
    setError('')
    setAskOpen(true)
  }

  async function sendQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const prompt = question.trim()
    if (!prompt || pending) return
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: prompt,
          subject: subject.toLowerCase() === 'kjemi' || subject.toLowerCase() === 'matematikk' ? subject.toLowerCase() : 'generelt',
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Astra fikk ikke svar. Prøv igjen.')
      setAnswer(data.answer)
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Kunne ikke sende spørsmålet. Prøv igjen.')
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <article className="reader-article" onMouseUp={handleWordClick} onClick={handleWordClick}>
        <div className="reader-book-meta"><span>{subject}</span><i /> <span>{level}</span></div>
        <h1>{title}</h1>
        <p className="reader-description">{description}</p>
        <div className="reader-divider" />
        <p className="reader-word-hint"><Sparkles size={15} /> Trykk på et ord, eller marker en setning, for å spørre Astra.</p>
        <div id="introduksjon" className="book-prose">{children}</div>
        {selectedWord && <div className="reader-selection-action" role="status"><span>Valgt: <strong>{selectedWord}</strong></span><button type="button" onClick={askAboutWord}><Sparkles size={15} /> Spør Astra om ordet</button><button className="selection-clear" type="button" aria-label="Fjern ordvalg" onClick={() => setSelectedWord('')}><X size={15} /></button></div>}
        <footer className="reader-footer"><span>Du er i gang — ett steg om gangen.</span><a href="/#hjem">Tilbake til oversikten <ArrowLeft size={14} /></a></footer>
      </article>
      {askOpen && <section className="reader-ask-panel" role="dialog" aria-modal="false" aria-labelledby="reader-ask-title"><header><span className="tutor-avatar"><Sparkles size={17} /></span><div><h2 id="reader-ask-title">Spør Astra</h2><p>Vi bruker ordet fra boka som kontekst.</p></div><button type="button" className="reader-ask-close" aria-label="Lukk Astra" onClick={() => setAskOpen(false)}><X size={18} /></button></header><form onSubmit={sendQuestion}><label htmlFor="reader-question">Spørsmål</label><textarea id="reader-question" value={question} onChange={(event) => setQuestion(event.target.value)} maxLength={2000} rows={3} /><button className="reader-ask-submit" type="submit" disabled={pending || !question.trim()}>{pending ? <LoaderCircle size={16} className="reader-spinner" /> : <Sparkles size={16} />} {pending ? 'Astra tenker …' : 'Spør Astra'}</button></form>{error && <p className="reader-ask-error" role="alert">{error}</p>}{answer && <div className="reader-ask-answer" aria-live="polite"><strong><BookOpen size={15} /> Forklaring</strong><p>{answer}</p></div>}</section>}
    </>
  )
}
