import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { cx, surfaceCard } from './styles'

/**
 * Tableau de données. Le conteneur défile horizontalement sur petit écran,
 * la page elle-même ne déborde jamais.
 *
 *   <Table>
 *     <THead><TR><TH>Client</TH><TH align="right">Date</TH></TR></THead>
 *     <TBody>{rows.map(r => <TR key={r.id} onClick={…}><TD>…</TD></TR>)}</TBody>
 *   </Table>
 */
export default function Table({
  children,
  className = '',
  bare = false,
  caption,
}: {
  children: ReactNode
  className?: string
  /** Sans bordure ni fond (pour l'intérieur d'une Card padding="none"). */
  bare?: boolean
  /** Légende accessible (masquée visuellement). */
  caption?: string
}) {
  return (
    <div className={cx('relative w-full overflow-x-auto overscroll-x-contain', !bare && surfaceCard, className)}>
      <table className="w-full min-w-[36rem] border-collapse text-left text-body-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  )
}

export function THead({ children, className = '', ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead className={cx('border-b border-line bg-surface-muted/70', className)} {...rest}>
      {children}
    </thead>
  )
}

export function TBody({ children, className = '', ...rest }: HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody className={cx('divide-y divide-line', className)} {...rest}>
      {children}
    </tbody>
  )
}

export function TR({ children, className = '', onClick, ...rest }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      onClick={onClick}
      className={cx('transition-colors duration-fast hover:bg-surface-muted/60', onClick ? 'cursor-pointer' : false, className)}
      {...rest}
    >
      {children}
    </tr>
  )
}

type Align = 'left' | 'center' | 'right'
const ALIGN: Record<Align, string> = { left: 'text-left', center: 'text-center', right: 'text-right' }

export function TH({ children, className = '', align = 'left', ...rest }: Omit<ThHTMLAttributes<HTMLTableCellElement>, 'align'> & { align?: Align }) {
  return (
    <th scope="col" className={cx('whitespace-nowrap px-4 py-3 text-overline uppercase text-muted', ALIGN[align], className)} {...rest}>
      {children}
    </th>
  )
}

export function TD({ children, className = '', align = 'left', ...rest }: Omit<TdHTMLAttributes<HTMLTableCellElement>, 'align'> & { align?: Align }) {
  return (
    <td className={cx('px-4 py-3.5 align-middle text-ink', ALIGN[align], className)} {...rest}>
      {children}
    </td>
  )
}
