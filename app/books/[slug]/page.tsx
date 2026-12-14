import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Content } from 'v0-cms/react'
import { ArrowLeft, BookOpen, Sparkles } from 'lucide-react'
import { cms } from '@/lib/cms'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const book = await cms.getEntry('books', (await params).slug)
  return { title: book?.data.status === 'published' ? `${book.title} · Astra` : 'Bok ikke funnet · Astra' }
}

export default async function BookPage({ params }: { params: Promise<{ slug: string }> }) {
  const book = await cms.getEntry('books', (await params).slug)
  if (!book || book.data.status !== 'published') notFound()

  return (
    <main className="reader-page">
      <header className="reader-topbar">
        <Link href="/" className="reader-back"><ArrowLeft size={17} /> Tilbake til bokhylla</Link>
        <Link href="/" className="reader-brand"><span className="brand-mark"><Sparkles size={16} /></span> astra<span>.ai</span></Link>
        <span className="reader-edition"><BookOpen size={15} /> DIGITAL LÆREBOK</span>
      </header>
      <div className="reader-layout">
        <aside className="reader-index">
          <span className="section-overline">{book.data.subject.toUpperCase()} · {book.data.level.toUpperCase()}</span>
          <h2>Innhold</h2>
          <a href="#introduksjon" className="reader-index-link reader-index-active">Introduksjon</a>
          {book.body.split('\n').filter((line) => /^## /.test(line)).map((line, index) => (
            <a key={line} href={`#kapittel-${index + 1}`} className="reader-index-link">{line.replace(/^## /, '')}</a>
          ))}
          <div className="reader-index-note"><Sparkles size={15} /><p>Står du fast? Spør Astra om et begrep eller et regnestykke.</p><Link href="/#hjem">Spør Astra <span>→</span></Link></div>
        </aside>
        <article className="reader-article">
          <div className="reader-book-meta"><span>{book.data.subject}</span><i /> <span>{book.data.level}</span></div>
          <h1>{book.title}</h1>
          <p className="reader-description">{book.data.description}</p>
          <div className="reader-divider" />
          <div id="introduksjon" className="book-prose"><Content markdown={book.body} /></div>
          <footer className="reader-footer"><span>Du er i gang — ett steg om gangen.</span><Link href="/#hjem">Tilbake til oversikten <ArrowLeft size={14} /></Link></footer>
        </article>
      </div>
    </main>
  )
}
