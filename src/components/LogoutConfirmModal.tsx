import { LogOut } from 'lucide-react'
import { Button, Modal } from './ui'

interface Props {
  onConfirm: () => void
  onCancel: () => void
}

/** Confirmation de déconnexion — même API qu'avant, rendu via la Modal du design system. */
export default function LogoutConfirmModal({ onConfirm, onCancel }: Props) {
  return (
    <Modal open onClose={onCancel} size="sm" dismissible>
      <div className="pb-2 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-danger-soft text-danger">
          <LogOut size={24} aria-hidden />
        </div>
        <h2 className="text-h3 text-ink">Déconnexion</h2>
        <p className="mt-1 text-body-sm text-muted">Voulez-vous vraiment vous déconnecter ?</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="secondary" fullWidth onClick={onCancel}>
            Annuler
          </Button>
          <Button variant="danger" fullWidth icon={LogOut} onClick={onConfirm} data-autofocus>
            Se déconnecter
          </Button>
        </div>
      </div>
    </Modal>
  )
}
