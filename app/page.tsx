import { notFound } from 'next/navigation'
import { cms } from '@/lib/cms'
import { StudyDashboard, type StudyBook } from '@/components/study-dashboard'

export default async function Page() {
  const entries = await cms.getEntries('books')
  const books: StudyBook[] = entries
    .filter((entry) => entry.data.status === 'published')
    .map((entry) => ({
      slug: entry.slug,
      title: entry.data.title,
      subject: entry.data.subject,
      level: entry.data.level,
      description: entry.data.description,
      chapters: entry.data.chapters,
      cover: entry.data.cover,
      body: entry.body,
    }))

  if (!books.length) notFound()

  return <StudyDashboard books={books} />
}
