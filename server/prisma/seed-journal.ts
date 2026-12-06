import { journalArticles } from '../../client/src/data/journal.ts'
import { prisma } from '../src/lib/prisma.ts'
try {
  for (const article of journalArticles) await prisma.journalArticle.upsert({ where: { slug: article.slug }, create: { ...article, isPublished: true }, update: {} })
  console.log('Seeded journal articles without overwriting saved edits.')
} finally { await prisma.$disconnect() }
