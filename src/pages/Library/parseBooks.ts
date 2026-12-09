// Turns the "Books!" blog post (one "- Title, Author, [date,] Genre" line per book)
// into structured books. The post stays the source of truth: add a line there and
// it shows up in the library.

export interface Book {
  title: string
  author: string
  year?: string
  genre?: string
  /** Normalised title, used to look up the cover */
  key: string
}

// Dates in the post come as 2/4/2019, 30/06/2022 or 05.05.2025
const DATE = /^\d{1,2}[./]\d{1,2}[./](\d{4})$/

export function bookKey(title: string) {
  return title
    .toLocaleLowerCase('tr')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ı/g, 'i')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

export function parseBookLine(line: string): Book | null {
  const s = line.replace(/﻿/g, '').trim()
  if (!s.startsWith('- ')) return null

  const parts = s.slice(2).split(/\s*,\s*/).filter(Boolean)
  let title = parts[0] ?? ''
  let author = parts[1] ?? ''
  let rest = parts.slice(2)

  // "Title - Author, date, Genre" (or "Title - Author date"): the author sits in
  // the first part. Titles that merely contain " - " keep their author.
  const dash = title.lastIndexOf(' - ')
  if (dash > 0 && (parts.length === 1 || DATE.test(author))) {
    rest = parts.slice(1)
    author = title.slice(dash + 3)
    title = title.slice(0, dash)
  }

  let year: string | undefined

  // A date stuck to the author without a comma: "Silvo Karo 12.12.2026"
  const glued = author.match(/\s+(\d{1,2}[./]\d{1,2}[./](\d{4}))$/)
  if (glued) {
    year = glued[2]
    author = author.slice(0, glued.index).trim()
  }

  if (rest[0] && DATE.test(rest[0])) {
    year = rest[0].match(DATE)![1]
    rest = rest.slice(1)
  }

  title = title.replace(/\s*\(Seri\)\s*/i, ' (series)').trim()

  return {
    title,
    author: author.trim(),
    year,
    genre: rest.join(', ').trim() || undefined,
    key: bookKey(title.replace(' (series)', '')),
  }
}

// Tiptap JSON → plain lines
function textOf(node: any): string {
  if (typeof node?.text === 'string') return node.text
  return (node?.content ?? []).map(textOf).join('')
}

export function parseBooksPost(content: any): Book[] {
  const blocks: any[] = content?.content ?? []
  return blocks
    .map(textOf)
    .map(parseBookLine)
    .filter((b): b is Book => b !== null)
}
