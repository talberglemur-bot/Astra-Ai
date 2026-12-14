'use client'

import { useMemo, useRef, useState, type FormEvent } from 'react'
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
  { role: 'assistant', text: 'Hei, Nora! Hva vil du forstå bedre i dag? Du kan spørre om kjemi, matte eller dele et bilde av en oppgave.' },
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

function Sidebar({ active, setActive, mobileOpen, close }: { active: string; setActive: (value: string) => void; mobileOpen: boolean; close: () => void }) {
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
        <div className="workspace-switch"><span className="workspace-avatar">N</span><span className="workspace-label"><strong>Nora sin skole</strong><small>Elevkonto</small></span><ChevronDown size={16} /></div>
        <nav className="side-nav" aria-label="Hovedmeny">
          <span className="nav-caption">ARBEIDSOMRÅDE</span>
          {links.map(({ label, icon: Icon }) => <button key={label} onClick={() => { setActive(label); close() }} className={`nav-link ${active === label ? 'nav-link-active' : ''}`}><Icon size={18} /><span>{label}</span>{label === 'Notater' && <span className="nav-count">4</span>}</button>)}
          <span className="nav-caption nav-caption-spaced">FAG</span>
          <button onClick={() => { setActive('Kjemi'); close() }} className={`nav-link ${active === 'Kjemi' ? 'nav-link-active' : ''}`}><FlaskConical size={18} /><span>Kjemi</span><span className="subject-dot dot-mint" /></button>
          <button onClick={() => { setActive('Matematikk'); close() }} className={`nav-link ${active === 'Matematikk' ? 'nav-link-active' : ''}`}><Command size={18} /><span>Matematikk</span><span className="subject-dot dot-blue" /></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="focus-card"><div className="focus-card-icon"><Sparkles size={16} /></div><strong>Fokusmodus</strong><p>20 minutter med full konsentrasjon?</p><button onClick={() => setActive('Fokusmodus')}>Start økt <ArrowRight size={14} /></button></div>
          <button className="nav-link settings-link" onClick={() => setActive('Innstillinger')}><Settings2 size={18} /><span>Innstillinger</span></button>
          <div className="profile"><span className="profile-avatar">N</span><span className="profile-info"><strong>Nora Berg</strong><small>VG2 · Studiespesialisering</small></span><MoreHorizontal size={18} /></div>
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
  const [error, setError] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  async function captureScreen() {
    setError('')
    if (!navigator.mediaDevices?.getDisplayMedia) {
      setError('Skjermdeling støttes ikke i denne nettleseren. Du kan laste opp et bilde i stedet.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false })
      const track = stream.getVideoTracks()[0]
      const settings = track.getSettings()
      const canvas = document.createElement('canvas')
      canvas.width = Math.min(settings.width || 1280, 1440)
      canvas.height = Math.round(canvas.width * (settings.height || 800) / (settings.width || 1280))
      const video = document.createElement('video')
      video.srcObject = stream
      video.muted = true
      await video.play()
      const context = canvas.getContext('2d')
      context?.drawImage(video, 0, 0, canvas.width, canvas.height)
      const image = canvas.toDataURL('image/jpeg', 0.72)
      track.stop()
      setScreenImage(image)
    } catch (captureError) {
      if (captureError instanceof DOMException && captureError.name === 'NotAllowedError') return
      setError('Klarte ikke å hente skjermbildet. Prøv igjen eller last opp et bilde.')
    }
  }

  async function uploadImage(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setError('Velg en bildefil, for eksempel PNG eller JPG.')
      return
    }
    if (file.size > 2_500_000) {
      setError('Bildet er stort. Velg et bilde under 2,5 MB.')
      return
    }
    const data = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.onerror = reject
      reader.readAsDataURL(file)
    })
    setScreenImage(data)
    setError('')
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
      setError(requestError instanceof Error ? requestError.message : 'Kunne ikke sende spørsmålet.')
    } finally {
      setPending(false)
      inputRef.current?.focus()
    }
  }

  return (
    <section className={`tutor-panel ${mobile ? 'tutor-mobile' : ''}`} aria-label="Astra AI-veileder">
      <header className="tutor-header"><div className="tutor-heading"><span className="tutor-avatar"><Sparkles size={18} /></span><span><strong>Astra AI</strong><small><i /> Klar til å hjelpe</small></span></div><div className="tutor-header-actions"><button className="subject-select" value={subject} onClick={() => setSubject(subject === 'kjemi' ? 'matematikk' : 'kjemi')}>{subject === 'kjemi' ? 'Kjemi' : 'Matematikk'} <ChevronDown size={14} /></button><IconButton label="Mer om Astra"><CircleHelp /></IconButton>{onClose && <IconButton label="Lukk veileder" onClick={onClose}><X /></IconButton>}</div></header>
      <div className="chat-context"><span className="context-indicator"><span /></span><span>Fagveileder for <strong>{subject === 'kjemi' ? 'kjemi' : 'matematikk'}</strong></span><span className="context-separator">·</span><span>VG2</span></div>
      <div className="chat-messages" aria-live="polite" aria-label="Meldinger">
        {messages.map((message, index) => <div key={`${message.role}-${index}`} className={`message-row ${message.role === 'user' ? 'message-user' : ''}`}>
          {message.role === 'assistant' && <span className="message-avatar"><Sparkles size={14} /></span>}
          <div className="message-content"><div className={`message-bubble ${message.role === 'user' ? 'user-bubble' : ''}`}>{message.image && <img className="message-image" src={message.image} alt="Delt skjermbilde av oppgaven" />}<p>{message.text}</p></div>{message.role === 'assistant' && index === 0 && <div className="message-tools"><button aria-label="Lytt til svar"><Headphones size={14} /></button><button aria-label="Kopier svar"><SquareArrowOutUpRight size={13} /></button><span>nettopp</span></div>}</div>
        </div>)}
        {pending && <div className="message-row"><span className="message-avatar"><Sparkles size={14} /></span><div className="typing-indicator" aria-label="Astra skriver"><i /><i /><i /></div></div>}
      </div>
      {messages.length === 1 && <div className="suggestion-area"><span>PRØV Å SPØRRE</span><div className="suggestion-chips">{quickPrompts.map((prompt) => <button key={prompt} onClick={() => sendMessage(undefined, prompt)}>{prompt}<ArrowDownLeft size={13} /></button>)}</div></div>}
      {error && <p className="chat-error" role="alert">{error}</p>}
      {screenImage && <div className="image-attachment"><img src={screenImage} alt="Forhåndsvisning av delt bilde" /><span>Oppgavebilde klart</span><button aria-label="Fjern bilde" onClick={() => setScreenImage(null)}><X size={14} /></button></div>}
      <form className="composer" onSubmit={(event) => sendMessage(event)}><input ref={inputRef} aria-label="Skriv spørsmålet ditt" placeholder="Spør Astra om hva som helst …" value={input} maxLength={2000} onChange={(event) => setInput(event.target.value)} /><div className="composer-actions"><div className="composer-tools"><IconButton label="Del skjerm for å hente et skjermbilde" onClick={captureScreen}><PanelLeftClose /></IconButton><label className="icon-button" aria-label="Last opp oppgavebilde"><ImagePlus /><input type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(event) => uploadImage(event.target.files?.[0])} /></label><span className="composer-divider" /><span className="privacy-label">Bare når du deler</span></div><button className="send-button" disabled={pending || (!input.trim() && !screenImage)} aria-label="Send melding"><Send size={16} /></button></div></form>
      <p className="privacy-note"><span><Check size={12} /></span> Astra ser bare bildet du velger å dele. Skjermen strømmes ikke.</p>
    </section>
  )
}

export function StudyDashboard({ books }: { books: StudyBook[] }) {
  const router = useRouter()
  const [active, setActive] = useState('Oversikt')
  const [search, setSearch] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [mobileTutorOpen, setMobileTutorOpen] = useState(false)
  const [showAllBooks, setShowAllBooks] = useState(false)
  const [selectedBook, setSelectedBook] = useState<StudyBook | null>(null)
  const shownBooks = useMemo(() => books.filter((book) => `${book.title} ${book.subject} ${book.description}`.toLowerCase().includes(search.toLowerCase()) && (showAllBooks || !search)).slice(0, showAllBooks || search ? 8 : 3), [books, search, showAllBooks])
  const chemistryBooks = books.filter((book) => book.subject === 'Kjemi')

  return (
    <div className="app-shell" id="hjem">
      <Sidebar active={active} setActive={setActive} mobileOpen={mobileMenuOpen} close={() => setMobileMenuOpen(false)} />
      <main className="main-area">
        <header className="topbar"><button className="mobile-menu-button" aria-label="Åpne meny" onClick={() => setMobileMenuOpen(true)}><Menu /></button><div className="breadcrumbs"><span>Arbeidsområde</span><span className="crumb-slash">/</span><strong>{active}</strong></div><div className="topbar-right"><label className="search-box"><Search size={16} /><input placeholder="Søk i bøker og fag …" aria-label="Søk i bøker og fag" value={search} onChange={(event) => setSearch(event.target.value)} /><kbd>⌘ K</kbd></label><button className="help-link"><CircleHelp size={16} /><span>Hjelp</span></button><button className="top-avatar" aria-label="Nora sin profil">N</button></div></header>
        <div className="main-scroll">
          <div className="page-content">
            <section className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line" /> MANDAG 14. DESEMBER 2026</div><h1>Hei, Nora <span>—</span> klar for<br className="desktop-break" /> litt <em>aha</em>-følelse?</h1><p className="welcome-subtitle">Små steg teller. Hva skal vi utforske i dag?</p></div><div className="study-streak"><span className="streak-icon"><Sparkles size={16} /></span><div><strong>3 dager</strong><small>på rad med læring</small></div><span className="streak-spark">✳</span></div></section>
            <section className="featured-lesson"><div className="lesson-copy"><span className="lesson-kicker"><span className="live-dot" /> FORTSETT DER DU SLAPP</span><h2>Hva skjer egentlig<br />når stoffer reagerer?</h2><p>Kapittel 4 <span>·</span> Kjemiske reaksjoner</p><button onClick={() => setSelectedBook(chemistryBooks[0] || books[0])}>Fortsett å lese <ArrowRight size={16} /></button></div><div className="lesson-art" aria-label="Abstrakt illustrasjon av molekyler"><span className="orbit orbit-one" /><span className="orbit orbit-two" /><span className="molecule molecule-a" /><span className="molecule molecule-b" /><span className="molecule molecule-c" /><span className="molecule molecule-d" /><span className="molecule-bond bond-one" /><span className="molecule-bond bond-two" /><span className="molecule-bond bond-three" /><span className="lesson-art-label">H₂O <span>+ CO₂</span></span></div><span className="lesson-progress-label">4 AV 12 KAPITLER</span><div className="lesson-progress"><span /></div></section>
            <section className="subject-section"><div className="section-heading"><div><span className="section-overline">LÆR I DITT TEMPO</span><h2>Velg et fag</h2></div><button className="text-action" onClick={() => setActive('Bokhylla')}>Se alle fag <ArrowRight size={15} /></button></div><div className="subject-grid"><button className="subject-card subject-chemistry" onClick={() => { setActive('Kjemi'); setSearch('Kjemi') }}><span className="subject-icon"><FlaskConical size={20} /></span><span className="subject-meta">12 KAPITLER <i /> VG1–VG2</span><strong>Kjemi</strong><span className="subject-description">Fra atomer til reaksjoner – forstå verden på molekylnivå.</span><span className="subject-card-footer"><span className="mini-progress"><i /></span><span>4 av 12 kapitler</span><ArrowRight size={16} /></span></button><button className="subject-card subject-math" onClick={() => { setActive('Matematikk'); setSearch('Matematikk') }}><span className="subject-icon"><span className="math-symbol">∑</span></span><span className="subject-meta">10 KAPITLER <i /> VG1–VG2</span><strong>Matematikk</strong><span className="subject-description">Oppdag mønstrene. Ta ett regnestykke om gangen.</span><span className="subject-card-footer"><span className="mini-progress"><i /></span><span>2 av 10 kapitler</span><ArrowRight size={16} /></span></button><button className="subject-card subject-bio" onClick={() => { setActive('Biologi'); setSearch('Biologi') }}><span className="subject-icon"><Atom size={20} /></span><span className="subject-meta">9 KAPITLER <i /> VG1</span><strong>Biologi</strong><span className="subject-description">Se sammenhengene i alt som er levende.</span><span className="subject-card-footer"><span className="mini-progress"><i /></span><span>1 av 9 kapitler</span><ArrowRight size={16} /></span></button></div></section>
            <section className="books-section"><div className="section-heading"><div><span className="section-overline">UTVALGT FOR DEG</span><h2>{search ? `Søkeresultater` : 'Bøker i bokhylla'}</h2></div><button className="text-action" onClick={() => setShowAllBooks((value) => !value)}>{showAllBooks ? 'Vis færre' : 'Se hele bokhylla'} <ArrowRight size={15} /></button></div><div className="book-grid">{shownBooks.map((book) => <button key={book.slug} className="book-card" onClick={() => setSelectedBook(book)}><BookCover book={book} /><span className="book-info"><span className="book-subject">{book.subject} <i /> {book.level}</span><strong>{book.title}</strong><small>{book.chapters} kapitler <span>·</span> Bok</small></span><span className="book-open"><BookOpen size={15} /></span></button>)}</div>{shownBooks.length === 0 && <p className="empty-search">Ingen bøker matchet søket. Prøv et fag eller et annet søkeord.</p>}</section>
            <footer className="page-footer"><span>Ta én ting om gangen. Du er på vei.</span><span>ASTRA STUDIEVERKSTED <Sparkles size={12} /></span></footer>
          </div>
        </div>
      </main>
      <aside className="tutor-sidebar"><TutorPanel /></aside>
      <button className="mobile-tutor-fab" onClick={() => setMobileTutorOpen(true)} aria-label="Åpne Astra AI"><MessageCircle size={19} /><span>Spør Astra</span></button>
      {mobileTutorOpen && <div className="mobile-tutor-layer"><TutorPanel mobile onClose={() => setMobileTutorOpen(false)} /></div>}
      {selectedBook && <div className="book-modal-backdrop" role="presentation" onClick={() => setSelectedBook(null)}><section className="book-modal" role="dialog" aria-modal="true" aria-labelledby="book-modal-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" aria-label="Lukk bokdetaljer" onClick={() => setSelectedBook(null)}><X size={18} /></button><BookCover book={selectedBook} /><span className="book-subject">{selectedBook.subject} <i /> {selectedBook.level}</span><h2 id="book-modal-title">{selectedBook.title}</h2><p>{selectedBook.description}</p><div className="chapter-list"><strong>Dette lærer du</strong>{selectedBook.body.split('\n').filter((line) => /^\d+\. /.test(line)).slice(0, 4).map((line) => <span key={line}><Check size={14} />{line.replace(/^\d+\. /, '')}</span>)}</div><button className="modal-start" onClick={() => router.push(`/books/${selectedBook.slug}`)}>Åpne boka <ArrowRight size={16} /></button></section></div>}
    </div>
  )
}
