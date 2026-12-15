import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Content } from 'v0-cms/react'
import { ArrowLeft, BookOpen, Sparkles } from 'lucide-react'
import { BookReader } from '@/components/book-reader'
import { cms } from '@/lib/cms'

export async function generateStaticParams() {
  const books = await cms.getEntries('books')
  return books
    .filter((book) => book.data.status === 'published')
    .map((book) => ({ slug: book.slug }))
}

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
        <BookReader title={book.title} subject={book.data.subject} level={book.data.level} description={book.data.description} chapterTotal={book.data.chapters}>
          <Content markdown={book.body} />
        </BookReader>
      </div>
    </main>
  )
}
