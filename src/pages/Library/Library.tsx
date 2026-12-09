import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { SupabasePost } from '../../typings'
import { Book, parseBooksPost } from './parseBooks'
import covers from './covers.json'
import styles from './Library.module.scss'

// The "Books!" blog post is the list. Covers come from covers.json, filled by
// scripts/fetch-book-covers.mjs.
export const BOOKS_POST_ID = 'a99d58cf-bd8f-4f31-adbb-2c66d2561a14'

const coverIds = covers as Record<string, number | null>

// Warm, muted spine colours for books without a cover
const SPINES = ['#3D6B4F', '#7A4B2A', '#2F4A5C', '#8C3B2E', '#5A5148', '#6B5B2E', '#43395C']

function spineColour(key: string) {
  let h = 0
  for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return SPINES[h % SPINES.length]
}

function BookCard({ book }: { book: Book }) {
  const id = coverIds[book.key]
  const [failed, setFailed] = useState(false)
  const showCover = id && !failed

  return (
    <li className={styles.book}>
      <div className={styles.coverWrap}>
        {showCover ? (
          <img
            className={styles.cover}
            src={`https://covers.openlibrary.org/b/id/${id}-M.jpg`}
            alt={`Cover of ${book.title}`}
            loading="lazy"
            onError={() => setFailed(true)}
          />
        ) : (
          <div className={styles.spine} style={{ background: spineColour(book.key) }} aria-hidden="true">
            <span className={styles.spineTitle}>{book.title}</span>
            <span className={styles.spineAuthor}>{book.author}</span>
          </div>
        )}
      </div>
      <div className={styles.meta}>
        <span className={styles.title}>{book.title}</span>
        <span className={styles.author}>
          {book.author}
          {book.year && <> · {book.year}</>}
        </span>
      </div>
    </li>
  )
}

export default function Library({ posts }: { posts: SupabasePost[] | undefined }) {
  const post = posts?.find((p) => p.id === BOOKS_POST_ID)

  // The post lists oldest first; the shelf starts with the latest read
  const books = useMemo(() => (post ? parseBooksPost(post.content).reverse() : []), [post])

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.pageHead}>
          <h1 className={styles.pageTitle}>Library</h1>
          <p className={styles.intro}>
            Everything I've read since high school, latest first. Some classics, some very cheap
            novels...{' '}
            {post && (
              <Link className={styles.postLink} to={`/blog/${post.id}`}>
                The story behind the list
              </Link>
            )}
          </p>
        </div>

        {!posts ? (
          <p className={styles.empty}>Taking the books off the shelf…</p>
        ) : books.length === 0 ? (
          <p className={styles.empty}>The shelf is empty for now.</p>
        ) : (
          <ul className={styles.shelf}>
            {books.map((b, i) => (
              <BookCard key={`${b.key}-${i}`} book={b} />
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
