import type { ReactNode } from 'react'

/*
 * Guscio comune delle finestre che si aprono sopra la mappa (programma, info):
 * velo scuro, scheda centrata su desktop, foglio dal basso su telefono.
 * Il velo sta sotto l'intestazione, così i pulsanti del menu continuano a rispondere.
 */

interface SheetProps {
  open: boolean
  onClose: () => void
  /** id del titolo dentro la scheda, per i lettori di schermo */
  titleId: string
  /** etichetta del pulsante di chiusura */
  closeLabel: string
  children: ReactNode
}

export function Sheet({ open, onClose, titleId, closeLabel, children }: SheetProps) {
  return (
    <>
      <button className={`sheet-scrim ${open ? 'is-open' : ''}`} type="button" tabIndex={-1} aria-hidden onClick={onClose} />
      <section
        className={`sheet-card ${open ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="false"
        aria-hidden={!open}
        // chiusa resta nel DOM per l'animazione: inert la toglie dal Tab
        inert={!open}
        aria-labelledby={titleId}
      >
        <div className="sheet-handle" aria-hidden />
        <button className="panel-close" type="button" aria-label={closeLabel} onClick={onClose}>
          <svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        {children}
      </section>
    </>
  )
}
