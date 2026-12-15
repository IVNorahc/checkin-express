/**
 * Design system Check-in Express — point d'entrée unique.
 *   import { Button, Card, Input, Badge } from '../components/ui'
 * Tokens : src/styles/tokens.css (CSS) et src/design/tokens.ts (JS).
 * Documentation : docs/DESIGN_SYSTEM.md
 */

// Actions
export { default as Button } from './Button'
export { default as Dropdown, type DropdownItem } from './Dropdown'
export { default as Pagination } from './Pagination'

// Formulaires
export { default as Input, Field, Textarea } from './Input'
export { default as Select, type SelectOption } from './Select'
export { default as Checkbox } from './Checkbox'

// Affichage
export { default as Card } from './Card'
export { default as StatCard } from './StatCard'
export { default as AnimatedNumber } from './AnimatedNumber'
export { default as Badge } from './Badge'
export { default as Table, THead, TBody, TR, TH, TD } from './Table'
export { default as Tooltip } from './Tooltip'
export { default as EmptyState } from './EmptyState'
export { Sphere, Blob } from './Decor'

// Mise en page
export { default as PageHeader, PageContainer } from './PageHeader'

// Retours utilisateur
export { default as Alert } from './Alert'
export { default as Modal } from './Modal'
export { ToastProvider } from './Toast'
export { useToast, type ToastInput } from './toast-context'
export { default as Spinner, Skeleton, LoadingState } from './Spinner'

// Recettes de classes (pour styler un lien comme un bouton, etc.)
export { buttonClasses, cx, focusRing, type ButtonVariant, type ControlSize, type Tone } from './styles'
