// Finds Open Library covers for every book in the "Books!" blog post and saves
// them to src/pages/Library/covers.json ({ bookKey: coverId }).
//
//   node scripts/fetch-book-covers.mjs          only looks up books without a cover yet
//   node scripts/fetch-book-covers.mjs --all    looks everything up again
//
// To fix a wrong cover by hand, put the right Open Library cover id in covers.json
// (or null to show the plain spine card). Without --all it will not be touched.

import fs from 'fs'
import { parseBooksPost, bookKey } from '../src/pages/Library/parseBooks.ts'

const BOOKS_POST_ID = 'a99d58cf-bd8f-4f31-adbb-2c66d2561a14'
const OUT = 'src/pages/Library/covers.json'
const UA = { 'User-Agent': 'portfolio-book-covers/1.0' }

const env = Object.fromEntries(
  fs.readFileSync('.env', 'utf8')
    .split(/\r?\n/)
    .filter((l) => l.includes('='))
    .map((l) => {
      const i = l.indexOf('=')
      return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
    })
)

const res = await fetch(
  `${env.VITE_SUPABASE_URL}/rest/v1/posts?select=content&id=eq.${BOOKS_POST_ID}`,
  { headers: { apikey: env.VITE_SUPABASE_ANON_KEY, Authorization: `Bearer ${env.VITE_SUPABASE_ANON_KEY}` } }
)
const [post] = await res.json()
const books = parseBooksPost(post.content)

const all = process.argv.includes('--all')
const covers = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {}

const lastName = (s) => bookKey(s ?? '').split(' ').pop() ?? ''

async function search(params) {
  const q = new URLSearchParams({ ...params, limit: '5', fields: 'cover_i,title,author_name' })
  const r = await fetch(`https://openlibrary.org/search.json?${q}`, { headers: UA })
  if (!r.ok) return []
  return (await r.json()).docs ?? []
}

// A hit only counts if the author matches, so we don't show some random book
// (loose on spelling: Dostoyevsky/Dostoevsky, LeGuin/Le Guin, Feehaly/Feehally)
function sameAuthor(a, b) {
  const x = a.replace(/\s/g, '')
  const y = b.replace(/\s/g, '')
  return x === y || (x.length >= 4 && y.length >= 4 && x.slice(0, 4) === y.slice(0, 4))
}

function pick(docs, book) {
  const want = lastName(book.author)
  return docs.find((d) => d.cover_i && (!want || (d.author_name ?? []).some((a) => sameAuthor(lastName(a), want))))
}

let found = 0
for (const book of books) {
  if (!all && book.key in covers) continue
  const title = book.title.replace(' (series)', '')
  const hit =
    pick(await search({ title, author: book.author }), book) ??
    pick(await search({ q: `${title} ${book.author}` }), book) ??
    pick(await search({ title }), book)
  covers[book.key] = hit?.cover_i ?? null
  if (hit) found++
  console.log(hit ? '✓' : '·', book.title, '—', book.author)
}

fs.writeFileSync(OUT, JSON.stringify(covers, null, 2) + '\n')
const total = Object.values(covers).filter(Boolean).length
console.log(`\n${books.length} books, ${total} with a cover (${found} new)`)
