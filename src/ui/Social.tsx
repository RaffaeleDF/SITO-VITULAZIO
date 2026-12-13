import { useMap } from '../state/store'
import { Sheet } from './Sheet'

/* Le pagine social dell'evento: si aprono in una scheda nuova, il sito resta dov'è. */

const SOCIAL = [
  {
    nome: 'Facebook',
    url: 'https://www.facebook.com/share/1E1WhmytBN/',
    icona: <path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.5V4.4a20 20 0 0 0-2.3-.1c-2.3 0-3.8 1.4-3.8 3.9v2.3H8.9v3h2.6V21" />,
  },
  {
    nome: 'Instagram',
    url: 'https://www.instagram.com/natale_ndo_purton_2026/',
    icona: (
      <>
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <path d="M17.2 6.8h.01" />
      </>
    ),
  },
]

export function Social() {
  const open = useMap((s) => s.overlay === 'social')
  const setOverlay = useMap((s) => s.setOverlay)
  return (
    <Sheet open={open} onClose={() => setOverlay(null)} titleId="social-title" closeLabel="Chiudi i social">
      <header className="sheet-head">
        <h2 id="social-title">Social</h2>
        <p className="info-occhiello social-frase">Scoprici su Facebook e Instagram: foto, novità e aggiornamenti sul Natale ’Ndo Purton.</p>
      </header>
      <div className="sheet-body">
        <div className="scheda-link social-link">
          {SOCIAL.map((s) => (
            <a key={s.nome} className="vai" href={s.url} target="_blank" rel="noopener noreferrer">
              <span className="social-nome">
                <svg viewBox="0 0 24 24" aria-hidden>{s.icona}</svg>
                {s.nome}
              </span>
              <svg viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
            </a>
          ))}
        </div>
      </div>
    </Sheet>
  )
}
