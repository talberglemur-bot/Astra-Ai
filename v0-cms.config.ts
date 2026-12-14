import { z } from 'zod'
import { defineCollection, defineConfig, fields } from 'v0-cms/config'

export default defineConfig({
  collections: {
    books: defineCollection({
      label: 'Digitale lærebøker',
      schema: z.object({
        title: z.string().min(1),
        subject: z.enum(['Kjemi', 'Matematikk', 'Biologi']),
        level: z.string().min(1),
        description: fields.textarea(),
        chapters: z.number().int().positive(),
        cover: z.enum(['mint', 'blue', 'coral', 'violet']),
        status: z.enum(['draft', 'published']).default('published'),
      }),
    }),
  },
})
