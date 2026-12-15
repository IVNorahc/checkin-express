import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cx, focusRing, transition } from './styles'

type PaginationProps = {
  /** Page courante, à partir de 1. */
  page: number
  pageCount: number
  onPageChange: (page: number) => void
  /** Affiche « 21–40 sur 132 » si fournis. */
  pageSize?: number
  total?: number
  className?: string
}

/** Pages visibles : 1 … 4 5 6 … 12 */
function pageItems(page: number, count: number): Array<number | 'gap'> {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const items: Array<number | 'gap'> = [1]
  const start = Math.max(2, page - 1)
  const end = Math.min(count - 1, page + 1)
  if (start > 2) items.push('gap')
  for (let i = start; i <= end; i++) items.push(i)
  if (end < count - 1) items.push('gap')
  items.push(count)
  return items
}

const itemBase = cx('inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-control px-2 text-body-sm font-medium', transition, focusRing)

export default function Pagination({ page, pageCount, onPageChange, pageSize, total, className = '' }: PaginationProps) {
  if (pageCount <= 1) return null
  const go = (p: number) => onPageChange(Math.min(pageCount, Math.max(1, p)))
  const from = pageSize && total !== undefined ? (page - 1) * pageSize + 1 : null
  const to = pageSize && total !== undefined ? Math.min(total, page * pageSize) : null

  return (
    <nav aria-label="Pagination" className={cx('flex flex-col items-center justify-between gap-3 sm:flex-row', className)}>
      {from !== null && to !== null ? (
        <p className="text-body-sm text-muted">
          <span className="font-medium text-ink">{from}–{to}</span> sur {total}
        </p>
      ) : (
        <span />
      )}
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => go(page - 1)} disabled={page === 1} aria-label="Page précédente"
          className={cx(itemBase, 'text-muted hover:bg-surface-muted hover:text-ink disabled:pointer-events-none disabled:text-disabled-fg')}>
          <ChevronLeft size={16} />
        </button>
        {/* Numéros masqués sur mobile : seul « page x / n » reste */}
        <span className="px-2 text-body-sm text-muted sm:hidden">
          {page} / {pageCount}
        </span>
        <div className="hidden items-center gap-1 sm:flex">
          {pageItems(page, pageCount).map((item, i) =>
            item === 'gap' ? (
              <span key={`gap-${i}`} className="px-1 text-subtle" aria-hidden>…</span>
            ) : (
              <button
                key={item}
                type="button"
                onClick={() => go(item)}
                aria-current={item === page ? 'page' : undefined}
                className={cx(itemBase, item === page ? 'bg-primary text-primary-fg shadow-sm' : 'text-ink hover:bg-surface-muted')}
              >
                {item}
              </button>
            ),
          )}
        </div>
        <button type="button" onClick={() => go(page + 1)} disabled={page === pageCount} aria-label="Page suivante"
          className={cx(itemBase, 'text-muted hover:bg-surface-muted hover:text-ink disabled:pointer-events-none disabled:text-disabled-fg')}>
          <ChevronRight size={16} />
        </button>
      </div>
    </nav>
  )
}
