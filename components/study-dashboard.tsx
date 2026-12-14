'use client'

import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowDownLeft, ArrowRight, Atom, BookOpen, Check, ChevronDown, CircleHelp,
  Command, FlaskConical, GraduationCap, Headphones, Home, ImagePlus, Library,
  Menu, MessageCircle, MoreHorizontal, NotebookPen, PanelLeftClose, Plus,
  Search, Send, Settings2, Sparkles, SquareArrowOutUpRight, Upload, X,
} from 'lucide-react'

type Cover = 'mint' | 'blue' | 'coral' | 'violet'
export type StudyBook = {
  slug: string
  title: string
  subject: string
  level: string
  description: string
  chapters: number
  cover: Cover
  body: string
}

type Message = { role: 'assistant' | 'user'; text: string; image?: string }
const starterMessages: Message[] = [
  { role: 'assistant', text: 'Hei! Hva vil du forstå bedre i dag? Spør om kjemi, matte eller del et bilde av en oppgave.' },
]
const quickPrompts = ['Forklar mol på en enkel måte', 'Hjelp meg med en likning', 'Hva er en kovalent binding?']

const subjectStyles: Record<Cover, string> = {
  mint: 'cover-mint', blue: 'cover-blue', coral: 'cover-coral', violet: 'cover-violet',
}

function IconButton({ label, children, onClick }: { label: string; children: React.ReactNode; onClick?: () => void }) {
  return <button className="icon-button" aria-label={label} onClick={onClick}>{children}</button>
}

function BookCover({ book, compact = false }: { book: StudyBook; compact?: boolean }) {
  return (
    <div className={`book-cover ${subjectStyles[book.cover]} ${compact ? 'book-cover-compact' : ''}`}>
      <span className="cover-brand">ASTRA <span>LESEVERK</span></span>
      <span className="cover-symbol" aria-hidden="true">{book.subject === 'Kjemi' ? <Atom /> : book.subject === 'Matematikk' ? '∑' : '◌'}</span>
      <span className="cover-title">{book.title}</span>
      <span className="cover-level">{book.level}</span>
    </div>
  )
}

function Sidebar({ active, setActive, setSearch, mobileOpen, close }: { active: string; setActive: (value: string) => void; setSearch: (value: string) => void; mobileOpen: boolean; close: () => void }) {
  const links = [
    { label: 'Oversikt', icon: Home },
    { label: 'Bokhylla', icon: Library },
    { label: 'Notater', icon: NotebookPen },
  ]
  return (
    <>
      {mobileOpen && <button aria-label="Lukk meny" className="mobile-scrim" onClick={close} />}
      <aside className={`sidebar ${mobileOpen ? 'sidebar-open' : ''}`}>
        <a href="#hjem" className="brand" aria-label="Astra, gå til oversikt"><span className="brand-mark"><Sparkles /></span><span>astra<span className="brand-ai">.ai</span></span></a>
        <div className="workspace-switch"><span className="workspace-avatar"><GraduationCap size={17} /></span><span className="workspace-label"><strong>Min studieplass</strong><small>Personlig arbeidsrom</small></span><ChevronDown size={16} /></div>
        <nav className="side-nav" aria-label="Hovedmeny">
          <span className="nav-caption">ARBEIDSOMRÅDE</span>
          {links.map(({ label, icon: Icon }) => <button key={label} onClick={() => { setActive(label); setSearch(''); close() }} className={`nav-link ${active === label ? 'nav-link-active' : ''}`}><Icon size={18} /><span>{label}</span></button>)}
          <span className="nav-caption nav-caption-spaced">FAG</span>
          <button onClick={() => { setActive('Kjemi'); setSearch(''); close() }} className={`nav-link ${active === 'Kjemi' ? 'nav-link-active' : ''}`}><FlaskConical size={18} /><span>Kjemi</span><span className="subject-dot dot-mint" /></button>
          <button onClick={() => { setActive('Matematikk'); setSearch(''); close() }} className={`nav-link ${active === 'Matematikk' ? 'nav-link-active' : ''}`}><Command size={18} /><span>Matematikk</span><span className="subject-dot dot-blue" /></button>
          <button onClick={() => { setActive('Biologi'); setSearch(''); close() }} className={`nav-link ${active === 'Biologi' ? 'nav-link-active' : ''}`}><Atom size={18} /><span>Biologi</span><span className="subject-dot dot-violet" /></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="focus-card"><div className="focus-card-icon"><Sparkles size={16} /></div><strong>Fokusmodus</strong><p>20 minutter med full konsentrasjon?</p><button onClick={() => { setActive('Fokusmodus'); close() }}>Start økt <ArrowRight size={14} /></button></div>
          <button className="nav-link settings-link" onClick={() => { setActive('Innstillinger'); close() }}><Settings2 size={18} /><span>Innstillinger</span></button>
          <div className="profile"><span className="profile-avatar"><GraduationCap size={16} /></span><span className="profile-info"><strong>Studieprofil</strong><small>Ingen innlogging aktiv</small></span><MoreHorizontal size={18} /></div>
        </div>
      </aside>
    </>
  )
}

function TutorPanel({ onClose, mobile = false }: { onClose?: () => void; mobile?: boolean }) {
  const [messages, setMessages] = useState<Message[]>(starterMessages)
  const [input, setInput] = useState('')
  const [subject, setSubject] = useState('kjemi')
  const [pending, setPending] = useState(false)
  const [screenImage, setScreenImage] = useState<string | null>(null)
  const [captureStream, setCaptureStream] = useState<MediaStream | null>(null)
  const [captureReady, setCaptureReady] = useState(false)
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const video = videoRef.current
    if (video && captureStream) {
      video.srcObject = captureStream
      void video.play().catch(() => setError('Forhåndsvisningen kunne ikke startes. Avslutt delingen og prøv igjen.'))
    }
    return () => captureStream?.getTracks().forEach((track) => track.stop())
  }, [captureStream])

  async function startScreenShare() {
    setError('')
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError('Denne nettleseren støtter ikke skjermdeling. Last opp et skjermbilde i stedet.')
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
    } catch (captureError) {
      if (captureError instanceof DOMException && captureError.name === 'NotAllowedError') return
      setError('Skjermdeling ble avbrutt eller kunne ikke startes. Du kan laste opp et bilde i stedet.')
    }
  }

  function stopScreenShare() {
    captureStream?.getTracks().forEach((track) => track.stop())
    setCaptureStream(null)
    setCaptureReady(false)
  }

  function takeScreenImage() {
    const video = videoRef.current
    if (!video || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA || !video.videoWidth) {
      setError('Vent til forhåndsvisningen er klar før du tar bildet.')
      return
    }
    const scale = Math.min(1, 1280 / video.videoWidth)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(video.videoWidth * scale)
    canvas.height = Math.round(video.videoHeight * scale)
    const context = canvas.getContext('2d')
    if (!context) {
      setError('Kunne ikke behandle skjermbildet. Prøv å laste opp et bilde i stedet.')
      return
    }
    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    setScreenImage(canvas.toDataURL('image/jpeg', 0.62))
    setError('')
    stopScreenShare()
  }

  async function uploadImage(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Velg en bildefil, for eksempel PNG, JPG eller WebP.')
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
      const compressed = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.62))
      if (!compressed) throw new Error('Kunne ikke komprimere bildet.')
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result))
        reader.onerror = reject
        reader.readAsDataURL(compressed)
      })
      setScreenImage(data)
      setError('')
    } catch {
      setError('Bildet kunne ikke åpnes. Prøv et PNG- eller JPG-bilde.')
    }
  }

  async function sendMessage(event?: FormEvent, suggested?: string) {
    event?.preventDefault()
    const question = (suggested ?? input).trim()
    if ((!question && !screenImage) || pending) return
    const image = screenImage || undefined
    const userText = question || 'Kan du forklare oppgaven jeg har delt?'
    setMessages((current) => [...current, { role: 'user', text: userText, image }])
    setInput('')
    setScreenImage(null)
    setPending(true)
    setError('')
    try {
      const response = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: userText, subject, screenshot: image }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Noe gikk galt.')
      setMessages((current) => [...current, { role: 'assistant', text: data.answer }])
    } catch (requestError) {
      console.error('[Astra tutor] Request failed', requestError)
      setError(requestError instanceof Error ? requestError.message : 'Kunne ikke sende spørsmålet. Sjekk tilkoblingen og prøv igjen.')
    } finally {
      setPending(false)
      inputRef.current?.focus()
    }
  }

  return (
    <section className={`tutor-panel ${mobile ? 'tutor-mobile' : ''}`} aria-label="Astra AI-veileder">
      <header className="tutor-header"><div className="tutor-heading"><span className="tutor-avatar"><Sparkles size={18} /></span><span><strong>Astra AI</strong><small><i /> Klar til å hjelpe</small></span></div><div className="tutor-header-actions"><button className="subject-select" aria-label="Bytt fagområde" onClick={() => setSubject(subject === 'kjemi' ? 'matematikk' : subject === 'matematikk' ? 'biologi' : 'kjemi')}>{subject === 'kjemi' ? 'Kjemi' : subject === 'matematikk' ? 'Matematikk' : 'Biologi'} <ChevronDown size={14} /></button><IconButton label="Mer om Astra"><CircleHelp /></IconButton>{onClose && <IconButton label="Lukk veileder" onClick={onClose}><X /></IconButton>}</div></header>
      <div className="chat-context"><span className="context-indicator"><span /></span><span>Fagveileder for <strong>{subject === 'kjemi' ? 'kjemi' : subject === 'matematikk' ? 'matematikk' : 'biologi'}</strong></span><span className="context-separator">·</span><span>VG2</span></div>
      <div className="chat-messages" aria-live="polite" aria-label="Meldinger">
        {messages.map((message, index) => <div key={`${message.role}-${index}`} className={`message-row ${message.role === 'user' ? 'message-user' : ''}`}>
          {message.role === 'assistant' && <span className="message-avatar"><Sparkles size={14} /></span>}
          <div className="message-content"><div className={`message-bubble ${message.role === 'user' ? 'user-bubble' : ''}`}>{message.image && <img className="message-image" src={message.image} alt="Delt skjermbilde av oppgaven" />}<p>{message.text}</p></div>{message.role === 'assistant' && index === 0 && <div className="message-tools"><button aria-label="Lytt til svar"><Headphones size={14} /></button><button aria-label="Kopier svar"><SquareArrowOutUpRight size={13} /></button><span>nettopp</span></div>}</div>
        </div>)}
        {pending && <div className="message-row"><span className="message-avatar"><Sparkles size={14} /></span><div className="typing-indicator" aria-label="Astra skriver"><i /><i /><i /></div></div>}
      </div>
      {messages.length === 1 && <div className="suggestion-area"><span>PRØV Å SPØRRE</span><div className="suggestion-chips">{quickPrompts.map((prompt) => <button key={prompt} onClick={() => sendMessage(undefined, prompt)}>{prompt}<ArrowDownLeft size={13} /></button>)}</div></div>}
      {error && <p className="chat-error" role="alert">{error}</p>}
      {captureStream && <div className="screen-capture-preview"><video ref={videoRef} autoPlay muted playsInline aria-label="Forhåndsvisning av skjermen som deles" onLoadedData={() => setCaptureReady(true)} /><div className="capture-actions"><span>Forhåndsvisning · bildet sendes ikke før du velger «Ta bilde»</span><button type="button" onClick={takeScreenImage} disabled={!captureReady}><ImagePlus size={15} /> Ta bilde</button><button type="button" className="capture-stop" onClick={stopScreenShare}>Avslutt</button></div></div>}
      {screenImage && <div className="image-attachment"><img src={screenImage} alt="Forhåndsvisning av bildet som skal deles" /><span>Bildet er klart – send når du vil</span><button aria-label="Fjern bilde" onClick={() => setScreenImage(null)}><X size={14} /></button></div>}
      <form className="composer" onSubmit={(event) => sendMessage(event)}><input ref={inputRef} aria-label="Skriv spørsmålet ditt" placeholder="Spør Astra om hva som helst …" value={input} maxLength={2000} onChange={(event) => setInput(event.target.value)} /><div className="composer-actions"><div className="composer-tools"><IconButton label={captureStream ? 'Skjermdeling er aktiv' : 'Start skjermdeling og velg bilde når du er klar'} onClick={startScreenShare}><PanelLeftClose /></IconButton><label className="icon-button" aria-label="Last opp oppgavebilde"><ImagePlus /><input type="file" accept="image/*" hidden onChange={(event) => uploadImage(event.target.files?.[0])} /></label><span className="composer-divider" /><span className="privacy-label">Du velger når bildet tas</span></div><button className="send-button" disabled={pending || (!input.trim() && !screenImage)} aria-label="Send melding"><Send size={16} /></button></div></form>
      <p className="privacy-note"><span><Check size={12} /></span> Astra får bare bildet når du trykker «Ta bilde» og sender det.</p>
    </section>
  )
}

function DashboardUtilityView({ active, onBrowseBooks, onOpenTutor }: { active: string; onBrowseBooks: () => void; onOpenTutor: () => void }) {
  const [seconds, setSeconds] = useState(20 * 60)
  const [running, setRunning] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => setSeconds((value) => {
      if (value <= 1) { setRunning(false); return 0 }
      return value - 1
    }), 1000)
    return () => window.clearInterval(timer)
  }, [running])

  if (active === 'Fokusmodus') return (
    <section className="view-page" aria-labelledby="aux-title">
      <header className="view-header"><span className="section-overline">RO OG KONSENTRASJON</span><h1 id="aux-title">Fokusmodus</h1><p>Én oppgave om gangen. Ta en kort pause når tiden er ute.</p></header>
      <div className="view-card focus-timer"><span className="focus-time" aria-live="polite">{String(Math.floor(seconds / 60)).padStart(2, '0')}:{String(seconds % 60).padStart(2, '0')}</span><div className="view-actions"><button className="primary-button" onClick={() => { if (!seconds) setSeconds(20 * 60); setRunning((value) => !value) }}>{running ? 'Sett på pause' : seconds ? 'Start fokusøkt' : 'Start ny økt'}</button><button className="secondary-button" onClick={() => { setRunning(false); setSeconds(20 * 60) }}>Nullstill</button></div></div>
      <div className="view-card"><h2>Trenger du hjelp med en oppgave?</h2><p>Astra kan forklare fagstoff, regne sammen med deg og svare på spørsmål fra boka.</p><button className="secondary-button" onClick={onOpenTutor}><Sparkles size={16} /> Spør Astra</button></div>
    </section>
  )

  if (active === 'Innstillinger') return (
    <section className="view-page" aria-labelledby="aux-title">
      <header className="view-header"><span className="section-overline">ARBEIDSOMRÅDE</span><h1 id="aux-title">Innstillinger</h1><p>Tilpass studieplassen din.</p></header>
      <div className="view-card"><h2>Studieprofil</h2><div className="settings-row"><span>Innlogging</span><span className="live-badge">Ikke tilkoblet</span></div><p>Innlogging og synkronisering er ikke konfigurert ennå. Du kan fortsatt lese bøker og bruke Astra her.</p></div>
      <div className="view-card"><h2>Tilgjengelighet</h2><div className="settings-row"><span>Bevegelse</span><button className="secondary-button" aria-pressed={reduceMotion} onClick={() => { const enabled = !reduceMotion; setReduceMotion(enabled); document.documentElement.dataset.motion = enabled ? 'reduced' : 'full' }}>{reduceMotion ? 'Animasjoner redusert' : 'Reduser animasjoner'}</button></div><p>Du kan fortsatt bla i kapitlene selv om animasjoner er slått av.</p></div>
    </section>
  )

  if (active === 'Notater') return (
    <section className="view-page" aria-labelledby="aux-title">
      <header className="view-header"><span className="section-overline">DIN LÆRING</span><h1 id="aux-title">Notater</h1><p>Finn et kapittel, marker teksten og spør Astra om det du vil huske.</p></header>
      <div className="view-card"><h2>Notater og innlogging</h2><p>Notater som lagres mellom økter krever en aktiv studieprofil. Innlogging er ikke tilgjengelig ennå, men du kan lese hele kapitler og få forklaringer fra Astra.</p><div className="view-actions" style={{ justifyContent: 'flex-start', marginTop: 16 }}><button className="primary-button" onClick={onBrowseBooks}><Library size={16} /> Finn en bok</button><button className="secondary-button" onClick={onOpenTutor}><Sparkles size={16} /> Spør Astra</button></div></div>
    </section>
  )

  return <section className="view-page" aria-labelledby="aux-title"><header className="view-header"><h1 id="aux-title">{active}</h1><p>Velg en bok for å fortsette lesingen.</p></header><div className="view-card"><p>Bruk bokhylla til å finne læreboka du trenger.</p><button className="primary-button" onClick={onBrowseBooks}><Library size={16} /> Åpne bokhylla</button></div></section>
}

export function StudyDashboard({ books }: { books: StudyBook[] }) {
  const router = useRouter()
  const [active, setActive] = useState('Oversikt')
  const [search, setSearch] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileTutorOpen, setMobileTutorOpen] = useState(false)
  const [showAllBooks, setShowAllBooks] = useState(false)
  const [selectedBook, setSelectedBook] = useState<StudyBook | null>(null)
  const shownBooks = useMemo(() => books
    .filter((book) => active === 'Kjemi' || active === 'Matematikk' || active === 'Biologi' ? book.subject === active : true)
    .filter((book) => `${book.title} ${book.subject} ${book.description}`.toLowerCase().includes(search.toLowerCase()))
    .slice(0, active === 'Bokhylla' || search || showAllBooks ? books.length : 3), [books, search, showAllBooks, active])
  const chemistryBooks = books.filter((book) => book.subject === 'Kjemi')
  const chapterCounts = {
    Kjemi: books.filter((book) => book.subject === 'Kjemi').reduce((total, book) => total + book.chapters, 0),
    Matematikk: books.filter((book) => book.subject === 'Matematikk').reduce((total, book) => total + book.chapters, 0),
    Biologi: books.filter((book) => book.subject === 'Biologi').reduce((total, book) => total + book.chapters, 0),
  }
  const isOverview = active === 'Oversikt'
  const isBookView = active === 'Bokhylla' || ['Kjemi', 'Matematikk', 'Biologi'].includes(active)

  return (
    <div className="app-shell" id="hjem">
      <Sidebar active={active} setActive={setActive} setSearch={setSearch} mobileOpen={mobileMenuOpen} close={() => setMobileMenuOpen(false)} />
      <main className="main-area">
        <header className="topbar"><button className="mobile-menu-button" aria-label="Åpne meny" onClick={() => setMobileMenuOpen(true)}><Menu /></button><div className="breadcrumbs"><span>Arbeidsområde</span><span className="crumb-slash">/</span><strong>{active}</strong></div><div className="topbar-right"><label className="search-box"><Search size={16} /><input placeholder="Søk i bøker og fag …" aria-label="Søk i bøker og fag" value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label><button className="help-link"><CircleHelp size={16} /><span>Hjelp</span></button><button className="top-avatar" aria-label="Studieprofil"><GraduationCap size={16} /></button></div></header>
        <div className="main-scroll">
          <div className="page-content">
            {!isOverview && !isBookView && <DashboardUtilityView active={active} onBrowseBooks={() => setActive('Bokhylla')} onOpenTutor={() => setMobileTutorOpen(true)} />}
            {isBookView && <header className="view-header book-shelf-header"><span className="section-overline">BOKHYLLA · {active === 'Bokhylla' ? 'ALLE FAG' : active.toUpperCase()}</span><h1>{active === 'Bokhylla' ? 'Velg hvilken bok du vil lese' : `Bøker i ${active.toLowerCase()}`}</h1><p>Velg en bok for å åpne hele kapittelet og spørre Astra underveis.</p></header>}
            {isOverview && <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line" /> STUDIEVERKSTED</div><h1>Hei! <span>—</span> klar for<br className="desktop-break" /> litt <em>aha</em>-følelse?</h1><p className="welcome-subtitle">Små steg teller. Hva skal vi utforske i dag?</p></div><div className="study-streak"><span className="streak-icon"><BookOpen size={16} /></span><div><strong>Din læringsreise</strong><small>Begynn med et fag</small></div></div></section>}
            {isOverview && <section className="featured-lesson"><div className="lesson-copy"><span className="lesson-kicker"><span className="live-dot" /> UTFORSK KJEMI</span><h2>Hva skjer egentlig<br />når stoffer reagerer?</h2><p>Kjemi <span>·</span> Kjemiske reaksjoner</p><button onClick={() => setSelectedBook(chemistryBooks[0] || books[0])}>Utforsk temaet <ArrowRight size={16} /></button></div><div className="lesson-art" aria-label="Abstrakt illustrasjon av molekyler"><span className="orbit orbit-one" /><span className="orbit orbit-two" /><span className="molecule molecule-a" /><span className="molecule molecule-b" /><span className="molecule molecule-c" /><span className="molecule molecule-d" /><span className="molecule-bond bond-one" /><span className="molecule-bond bond-two" /><span className="molecule-bond bond-three" /><span className="lesson-art-label">H₂O <span>+ CO₂</span></span></div></section>}
            {isOverview && <section className="subject-section"><div className="section-heading"><div><span className="section-overline">LÆR I DITT TEMPO</span><h2>Velg et fag</h2></div><button className="text-action" onClick={() => { setActive('Bokhylla'); setSearch(''); setShowAllBooks(true) }}>Se alle fag <ArrowRight size={15} /></button></div><div className="subject-grid"><button className="subject-card subject-chemistry" onClick={() => { setActive('Kjemi'); setSearch(''); setShowAllBooks(true) }}><span className="subject-icon"><FlaskConical size={20} /></span><span className="subject-meta">{chapterCounts.Kjemi} KAPITLER <i /> VG1–VG2</span><strong>Kjemi</strong><span className="subject-description">Fra atomer til reaksjoner – forstå verden på molekylnivå.</span><span className="subject-card-footer"><span>Utforsk faget</span><ArrowRight size={16} /></span></button><button className="subject-card subject-math" onClick={() => { setActive('Matematikk'); setSearch(''); setShowAllBooks(true) }}><span className="subject-icon"><span className="math-symbol">∑</span></span><span className="subject-meta">{chapterCounts.Matematikk} KAPITLER <i /> VG1–VG2</span><strong>Matematikk</strong><span className="subject-description">Oppdag mønstrene. Ta ett regnestykke om gangen.</span><span className="subject-card-footer"><span>Utforsk faget</span><ArrowRight size={16} /></span></button><button className="subject-card subject-bio" onClick={() => { setActive('Biologi'); setSearch(''); setShowAllBooks(true) }}><span className="subject-icon"><Atom size={20} /></span><span className="subject-meta">{chapterCounts.Biologi} KAPITLER <i /> VG1</span><strong>Biologi</strong><span className="subject-description">Se sammenhengene i alt som er levende.</span><span className="subject-card-footer"><span>Utforsk faget</span><ArrowRight size={16} /></span></button></div></section>}
            {(isOverview || isBookView) && <section className="books-section"><div className="section-heading"><div><span className="section-overline">UTVALGT FOR DEG</span><h2>{search ? 'Søkeresultater' : active === 'Bokhylla' ? 'Alle bøker' : active === 'Oversikt' ? 'Bøker i bokhylla' : `Bøker i ${active.toLowerCase()}`}</h2></div><button className="text-action" onClick={() => setShowAllBooks((value) => !value)}>{showAllBooks ? 'Vis færre' : 'Se hele bokhylla'} <ArrowRight size={15} /></button></div><div className="book-grid">{shownBooks.map((book) => <button key={book.slug} className="book-card" onClick={() => setSelectedBook(book)}><BookCover book={book} /><span className="book-info"><span className="book-subject">{book.subject} <i /> {book.level}</span><strong>{book.title}</strong><small>{book.chapters} kapitler <span>·</span> Bok</small></span><span className="book-open"><BookOpen size={15} /></span></button>)}</div>{shownBooks.length === 0 && <p className="empty-search">Ingen bøker matchet søket. Prøv et fag eller et annet søkeord.</p>}</section>}
            <footer className="page-footer"><span>Ta én ting om gangen. Du er på vei.</span><span>ASTRA STUDIEVERKSTED <Sparkles size={12} /></span></footer>
          </div>
        </div>
      </main>
      <aside className="tutor-sidebar"><TutorPanel /></aside>
      <button className="mobile-tutor-fab" onClick={() => setMobileTutorOpen(true)} aria-label="Åpne Astra AI"><MessageCircle size={19} /><span>Spør Astra</span></button>
      {mobileTutorOpen && <div className="mobile-tutor-layer"><TutorPanel mobile onClose={() => setMobileTutorOpen(false)} /></div>}
      {selectedBook && <div className="book-modal-backdrop" role="presentation" onClick={() => setSelectedBook(null)}><section className="book-modal" role="dialog" aria-modal="true" aria-labelledby="book-modal-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Lukk bokdetaljer" onClick={() => setSelectedBook(null)}><X size={18} /></button><BookCover book={selectedBook} /><span className="book-subject">{selectedBook.subject} <i /> {selectedBook.level}</span><h2 id="book-modal-title">{selectedBook.title}</h2><p>{selectedBook.description}</p><div className="chapter-list"><strong>Dette lærer du</strong>{selectedBook.body.split('\n').filter((line) => /^## Kapittel \d+:/.test(line)).slice(0, 6).map((line) => <span key={line}><Check size={14} />{line.replace(/^## /, '')}</span>)}</div><button className="modal-start" onClick={() => router.push(`/books/${selectedBook.slug}`)}>Åpne boka <ArrowRight size={16} /></button></section></div>}
    </div>
  )
}
