'use client'

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, ImagePlus, LoaderCircle, MessageCircleQuestion, Monitor, Send, Sparkles, X } from 'lucide-react'

type BookReaderProps = {
  title: string
  subject: string
  level: string
  description: string
  chapterTotal: number
  children: ReactNode
}

type Turn = { role: 'user' | 'assistant'; text: string; error?: boolean }
type Toolbar = { text: string; context: string; top: number; left: number }
type Mode = 'word' | 'selection'

function getWordAtPoint(x: number, y: number) {
  const doc = document as Document & {
    caretRangeFromPoint?: (x: number, y: number) => Range | null
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
  }
  const range = doc.caretRangeFromPoint?.(x, y)
  const caret = range ? null : doc.caretPositionFromPoint?.(x, y)
  const node = range?.startContainer ?? caret?.offsetNode
  const offset = range?.startOffset ?? caret?.offset ?? 0
  if (!node || node.nodeType !== Node.TEXT_NODE || !node.textContent) return null
  if (!node.parentElement?.closest('.book-prose')) return null
  const match = [...node.textContent.matchAll(/[\p{L}\p{N}][\p{L}\p{N}-]*/gu)].find((item) => {
    const start = item.index ?? 0
    return offset >= start && offset <= start + item[0].length
  })
  if (!match) return null
  const wordRange = document.createRange()
  wordRange.setStart(node, match.index ?? 0)
  wordRange.setEnd(node, (match.index ?? 0) + match[0].length)
  const selection = window.getSelection()
  selection?.removeAllRanges()
  selection?.addRange(wordRange)
  return { word: match[0], context: node.parentElement.closest('p, li, h2, h3, td')?.textContent?.trim().slice(0, 900) ?? '' }
}

function apiSubject(subject: string) {
  const value = subject.toLowerCase()
  return value === 'kjemi' || value === 'matematikk' || value === 'biologi' ? value : 'generelt'
}

function readableEquation(value: string) {
  const subscripts: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' }
  const superscripts: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' }
  return value
    .replace(/\\text\{([^}]*)\}/g, '$1')
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1 / $2')
    .replace(/\\cdot/g, '×')
    .replace(/\\rightarrow/g, '→')
    .replace(/\\approx/g, '≈')
    .replace(/\\leq/g, '≤')
    .replace(/\\geq/g, '≥')
    .replace(/\\%/g, '%')
    .replace(/\\,/g, ' ')
    .replace(/\^\{([0-9]+)\}/g, (_, digits: string) => [...digits].map((digit) => superscripts[digit] ?? digit).join(''))
    .replace(/_\{?([0-9]+)\}?/g, (_, digits: string) => [...digits].map((digit) => subscripts[digit] ?? digit).join(''))
    .replace(/[{}]/g, '')
    .replace(/\\/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function BookReader({ title, subject, level, description, chapterTotal, children }: BookReaderProps) {
  const [toolbar, setToolbar] = useState<Toolbar | null>(null)
  const [panelOpen, setPanelOpen] = useState(false)
  const [focusText, setFocusText] = useState('')
  const [focusContext, setFocusContext] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const [input, setInput] = useState('')
  const [screenshot, setScreenshot] = useState<string | null>(null)
  const [captureStream, setCaptureStream] = useState<MediaStream | null>(null)
  const [captureError, setCaptureError] = useState('')
  const [captureReady, setCaptureReady] = useState(false)
  const [pending, setPending] = useState(false)
  const [chapterIndex, setChapterIndex] = useState(0)
  const [chapterCount, setChapterCount] = useState(chapterTotal)
  const [pageTurning, setPageTurning] = useState(false)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const threadRef = useRef<HTMLDivElement>(null)
  const articleRef = useRef<HTMLElement>(null)
  const screenVideoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = screenVideoRef.current
    if (video && captureStream) {
      video.srcObject = captureStream
      void video.play().catch(() => setCaptureError('Forhåndsvisningen kunne ikke startes. Avslutt delingen og prøv igjen.'))
    }
    return () => captureStream?.getTracks().forEach((track) => track.stop())
  }, [captureStream])

  useEffect(() => {
    threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight, behavior: 'smooth' })
  }, [turns, pending])

  useEffect(() => {
    const headings = articleRef.current?.querySelectorAll('.book-prose h2')
    headings?.forEach((heading, index) => { heading.id = `kapittel-${index + 1}` })
    setChapterCount(headings?.length ?? 0)
    const prose = articleRef.current?.querySelector('.book-prose')
    if (!prose) return
    const walker = document.createTreeWalker(prose, NodeFilter.SHOW_TEXT)
    const textNodes: Text[] = []
    while (walker.nextNode()) textNodes.push(walker.currentNode as Text)
    textNodes.forEach((node) => {
      const parts = (node.textContent ?? '').split(/(\$\$[\s\S]+?\$\$)/g)
      if (parts.length === 1 || !node.parentNode) return
      const fragment = document.createDocumentFragment()
      parts.forEach((part) => {
        if (part.startsWith('$$') && part.endsWith('$$')) {
          const equation = document.createElement('span')
          equation.className = 'book-equation'
          equation.setAttribute('aria-label', readableEquation(part.slice(2, -2)))
          equation.textContent = readableEquation(part.slice(2, -2))
          fragment.append(equation)
        } else fragment.append(document.createTextNode(part))
      })
      node.parentNode.replaceChild(fragment, node)
    })
  }, [children])

  function turnPage(direction: -1 | 1) {
    const headings = [...(articleRef.current?.querySelectorAll('.book-prose h2') ?? [])]
    if (!headings.length) return
    const currentIndex = headings.reduce((closest, heading, index) => heading.getBoundingClientRect().top < 180 ? index : closest, 0)
    const nextIndex = Math.min(Math.max(currentIndex + direction, 0), headings.length - 1)
    if (nextIndex === currentIndex) return
    setChapterIndex(nextIndex)
    setPageTurning(true)
    headings[nextIndex].scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => setPageTurning(false), 650)
  }

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    function onSelectionChange() {
      clearTimeout(timer)
      timer = setTimeout(() => {
        const selection = window.getSelection()
        const text = selection?.toString().replace(/\s+/g, ' ').trim() ?? ''
        if (!selection || selection.isCollapsed || text.split(' ').length < 2 || text.length > 1200) return
        const anchor = selection.anchorNode?.parentElement
        if (!anchor?.closest('.book-prose')) return
        const rect = selection.getRangeAt(0).getBoundingClientRect()
        setToolbar({
          text,
          context: anchor.closest('p, li, td')?.textContent?.trim().slice(0, 900) ?? '',
          top: Math.max(rect.top - 56, 12),
          left: Math.min(Math.max(rect.left + rect.width / 2, 150), window.innerWidth - 150),
        })
      }, 250)
    }
    function onScroll() {
      setToolbar(null)
      const headings = [...(articleRef.current?.querySelectorAll('.book-prose h2') ?? [])]
      const currentIndex = headings.reduce((closest, heading, index) => heading.getBoundingClientRect().top < 180 ? index : closest, 0)
      setChapterIndex(currentIndex)
    }
    document.addEventListener('selectionchange', onSelectionChange)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      clearTimeout(timer)
      document.removeEventListener('selectionchange', onSelectionChange)
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  async function ask(question: string, mode: Mode, context: string, history: Turn[], image?: string) {
    setTurns([...history, { role: 'user', text: question }])
    setPending(true)
    try {
      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question, subject: apiSubject(subject), context: context || undefined, mode, screenshot: image }),
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.error || 'Astra fikk ikke svar. Prøv igjen.')
      setTurns((current) => [...current, { role: 'assistant', text: data.answer }])
    } catch (requestError) {
      const message = requestError instanceof TypeError
        ? 'Fikk ikke kontakt med Astra. Sjekk nettet og prøv igjen.'
        : requestError instanceof Error ? requestError.message : 'Noe gikk galt. Prøv igjen.'
      setTurns((current) => [...current, { role: 'assistant', text: message, error: true }])
    } finally {
      setPending(false)
    }
  }

  async function startBookScreenShare() {
    setCaptureError('')
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setCaptureError('Nettleseren støtter ikke skjermdeling. Bruk «Last opp bilde» i stedet.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setCaptureStream(null)
        setCaptureReady(false)
      }, { once: true })
      setCaptureReady(false)
      setCaptureStream(stream)
    } catch (error) {
      if (error instanceof DOMException && error.name === 'NotAllowedError') return
      setCaptureError('Skjermdelingen ble avbrutt. Prøv igjen eller last opp et bilde.')
    }
  }

  function takeBookScreenshot() {
    const video = screenVideoRef.current
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) {
      setCaptureError('Vent til forhåndsvisningen er klar før du tar skjermbildet.')
      return
    }
    const scale = Math.min(1, 1280 / video.videoWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) {
      setCaptureError('Kunne ikke klargjøre skjermbildet. Prøv å laste opp et bilde.')
      return
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    setScreenshot(canvas.toDataURL('image/jpeg', 0.62))
    setCaptureStream(null)
    setCaptureReady(false)
    setCaptureError('')
  }

  async function uploadBookImage(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setCaptureError('Velg en bildefil, for eksempel PNG, JPG eller WebP.')
      return
    }
    try {
      const bitmap = await createImageBitmap(file)
      const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(bitmap.width * scale)
      canvas.height = Math.round(bitmap.height * scale)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Kunne ikke klargjøre bildet.')
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
      bitmap.close()
      setScreenshot(canvas.toDataURL('image/jpeg', 0.62))
      setCaptureError('')
    } catch {
      setCaptureError('Bildet kunne ikke åpnes. Prøv et PNG- eller JPG-bilde.')
    }
  }

  function explainWord(word: string, context: string) {
    setToolbar(null)
    setFocusText(word)
    setFocusContext(context)
    setPanelOpen(true)
    void ask(`Hva betyr «${word}»?`, 'word', context, [])
  }

  function explainSelection(text: string, context: string) {
    setToolbar(null)
    setFocusText(text)
    setFocusContext(context || text)
    setPanelOpen(true)
    void ask(`Forklar dette utdraget: «${text}»`, 'selection', context || text, [])
  }

  function askAboutSelection(text: string, context: string) {
    setToolbar(null)
    setFocusText(text)
    setFocusContext(`${text}${context && context !== text ? `\n\nAvsnittet: ${context}` : ''}`)
    setTurns([])
    setPanelOpen(true)
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  function handleArticleClick(event: MouseEvent<HTMLElement>) {
    if ((event.target as HTMLElement).closest('button, a, input, textarea')) return
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed && selection.toString().trim().includes(' ')) return
    if (!event.clientX && !event.clientY) return
    const hit = getWordAtPoint(event.clientX, event.clientY)
    if (hit && hit.word.length > 1) explainWord(hit.word, hit.context)
  }

  function sendFollowUp(event?: FormEvent) {
    event?.preventDefault()
    const question = input.trim()
    if ((!question && !screenshot) || pending) return
    const image = screenshot || undefined
    setInput('')
    setScreenshot(null)
    void ask(question || 'Kan du forklare skjermbildet jeg har delt?', 'selection', focusContext, turns, image)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return
    event.preventDefault()
    sendFollowUp()
  }

  return (
    <>
      <article ref={articleRef} className={`reader-article ${pageTurning ? 'reader-page-turning' : ''}`} onClick={handleArticleClick}>
        <div className="reader-book-meta"><span>{subject}</span><i /> <span>{level}</span></div>
        <h1>{title}</h1>
        <p className="reader-description">{description}</p>
        <div className="reader-divider" />
        <p className="reader-word-hint"><Sparkles size={15} /> Trykk på et ord for å få det forklart, eller marker tekst for å spørre Astra om den.</p>
        <nav className="reader-page-controls" aria-label="Bla mellom kapitler">
          <button type="button" onClick={() => turnPage(-1)} disabled={chapterIndex === 0}><ChevronLeft size={17} /> Forrige kapittel</button>
          <span>Kapittel {chapterIndex + 1} av {chapterCount}</span>
          <button type="button" onClick={() => turnPage(1)} disabled={chapterIndex >= chapterCount - 1}>Neste kapittel <ChevronRight size={17} /></button>
        </nav>
        <div id="introduksjon" className="book-prose">{children}</div>
        <footer className="reader-footer"><span>Du er i gang — ett steg om gangen.</span><a href="/">Tilbake til oversikten <ArrowLeft size={14} /></a></footer>
      </article>

      {toolbar && (
        <div className="selection-toolbar" style={{ top: toolbar.top, left: toolbar.left }} role="toolbar" aria-label="Spør Astra om markert tekst">
          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => explainSelection(toolbar.text, toolbar.context)}><Sparkles size={15} /> Forklar</button>
          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => askAboutSelection(toolbar.text, toolbar.context)}><MessageCircleQuestion size={15} /> Spør om dette</button>
          <button type="button" className="selection-toolbar-close" aria-label="Lukk" onClick={() => { setToolbar(null); window.getSelection()?.removeAllRanges() }}><X size={15} /></button>
        </div>
      )}

      {panelOpen && (
        <section className="reader-ask-panel" role="dialog" aria-modal="false" aria-labelledby="reader-ask-title">
          <header>
            <span className="tutor-avatar"><Sparkles size={17} /></span>
            <div><h2 id="reader-ask-title">Spør Astra</h2><p>Svarer ut fra teksten i boka</p></div>
            <button type="button" className="reader-ask-close" aria-label="Lukk Astra" onClick={() => setPanelOpen(false)}><X size={18} /></button>
          </header>
          {focusText && <blockquote className="reader-ask-quote">{focusText.length > 220 ? `${focusText.slice(0, 220)} …` : focusText}</blockquote>}
          <div ref={threadRef} className="reader-thread" aria-live="polite">
            {turns.length === 0 && !pending && <p className="reader-thread-empty">Hva lurer du på? For eksempel «Hva er denne reaksjonen?» eller «Hvorfor skjer dette?»</p>}
            {turns.map((turn, index) => (
              <div key={index} className={`reader-turn ${turn.role === 'user' ? 'reader-turn-user' : ''} ${turn.error ? 'reader-turn-error' : ''}`}>
                <p>{turn.text}</p>
              </div>
            ))}
            {pending && <div className="reader-turn reader-turn-pending"><LoaderCircle size={15} className="reader-spinner" /> Astra tenker …</div>}
          </div>
          {captureError && <p className="chat-error" role="alert">{captureError}</p>}
          {captureStream && <div className="screen-capture-preview book-capture-preview"><video ref={screenVideoRef} autoPlay muted playsInline aria-label="Forhåndsvisning av skjermen som deles" onLoadedData={() => setCaptureReady(true)} /><div className="capture-actions"><span>Velg «Ta bilde» for å sende skjermen til Astra.</span><button type="button" onClick={takeBookScreenshot} disabled={!captureReady}><ImagePlus size={15} /> Ta bilde</button><button type="button" className="capture-stop" onClick={() => { captureStream.getTracks().forEach((track) => track.stop()); setCaptureStream(null); setCaptureReady(false) }}>Avslutt</button></div></div>}
          {screenshot && <div className="image-attachment"><img src={screenshot} alt="Forhåndsvisning av skjermbildet som skal sendes" /><span>Skjermbildet er klart</span><button type="button" aria-label="Fjern skjermbilde" onClick={() => setScreenshot(null)}><X size={14} /></button></div>}
          <div className="reader-ask-tools"><button type="button" className="secondary-button" onClick={startBookScreenShare}><Monitor size={15} /> Del skjerm</button><label className="secondary-button" aria-label="Last opp oppgavebilde"><ImagePlus size={15} /> Last opp bilde<input type="file" accept="image/*" hidden onChange={(event) => uploadBookImage(event.target.files?.[0])} /></label></div>
          <form onSubmit={sendFollowUp} className="reader-ask-form">
            <label htmlFor="reader-question" className="sr-only">Still et spørsmål</label>
            <textarea id="reader-question" ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={handleKeyDown} maxLength={2000} rows={2} placeholder="Still et oppfølgingsspørsmål …" />
            <button className="reader-ask-submit" type="submit" disabled={pending || !input.trim()} aria-label="Send spørsmål"><Send size={16} /></button>
          </form>
        </section>
      )}
    </>
  )
}
