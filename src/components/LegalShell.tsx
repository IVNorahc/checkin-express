import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { ArrowLeft, FileText } from 'lucide-react'
import { Backdrop } from './ui/Decor'

const LEGAL_DOCS = [
  { label: 'CGU', path: '/cgu' },
  { label: 'Confidentialité', path: '/confidentialite' },
  { label: 'Mentions légales', path: '/mentions-legales' },
]

/**
 * Cadre commun des pages légales : barre de retour, en-tête du document,
 * navigation entre documents et colonne de lecture confortable.
 * Page de lecture : décor discret (Backdrop subtle), jamais derrière le texte.
 */
export default function LegalShell({
  title,
  lastUpdate,
  notice,
  children,
}: {
  title: string
  lastUpdate: string
  /** Encadré d'avertissement optionnel sous le titre. */
  notice?: ReactNode
  children: ReactNode
}) {
  const navigate = useNavigate()

  return (
    <div className="relative isolate min-h-screen bg-canvas">
      <Backdrop intensity="subtle" />

      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="-ml-2 inline-flex min-h-[2.75rem] items-center gap-1.5 rounded-control px-2 py-1.5 text-body-sm font-medium text-primary sm:min-h-0 transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
          >
            <ArrowLeft size={16} aria-hidden /> Retour
          </button>
          <img src="/percepta-logo.png" alt="Percepta" className="h-8 w-auto object-contain" />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <div className="mb-6">
          <p className="mb-2 flex items-center gap-1.5 text-overline uppercase text-primary">
            <FileText size={14} aria-hidden /> Informations légales
          </p>
          <h1 className="text-h1 text-ink sm:text-[2.25rem]">{title}</h1>
          <p className="mt-2 text-body-sm text-muted">Dernière mise à jour : {lastUpdate}</p>
        </div>

        <nav aria-label="Documents légaux" className="mb-6">
          <ul className="grid grid-cols-3 gap-1 rounded-control border border-line bg-surface p-1 text-caption font-medium shadow-xs sm:inline-flex sm:text-body-sm">
            {LEGAL_DOCS.map(({ label, path }) => (
              <li key={path}>
                <NavLink
                  to={path}
                  replace
                  className={({ isActive }) =>
                    `flex min-h-[2.75rem] items-center justify-center rounded-[9px] px-1.5 py-1.5 text-center leading-tight transition-colors sm:block sm:min-h-0 sm:px-3 duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 ${
                      isActive ? 'bg-primary text-white shadow-xs' : 'text-muted hover:text-ink'
                    }`
                  }
                >
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {notice && (
          <div className="mb-6 rounded-card border border-warning/30 bg-warning-soft px-4 py-3 text-body-sm text-ink">
            {notice}
          </div>
        )}

        <article className="rounded-modal border border-line bg-surface p-6 shadow-sm sm:p-10">
          {children}
        </article>
      </main>

      <footer className="pb-8 text-center text-caption text-muted">
        © {new Date().getFullYear()} Percepta SUARL · Check-in Express
      </footer>
    </div>
  )
}

/** Section numérotée d'un document légal (typographie de lecture). */
export function LegalSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8 last:mb-0">
      <h2 className="mb-3 border-b border-line pb-2 text-h4 text-ink">{title}</h2>
      <div className="space-y-3 text-body-sm leading-relaxed text-ink [&_a]:text-primary [&_h3]:mt-4 [&_h3]:font-semibold [&_li]:ml-5 [&_ol]:list-decimal [&_ol]:space-y-1 [&_ul]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
    </section>
  )
}
