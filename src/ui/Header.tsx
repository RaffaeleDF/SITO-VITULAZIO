import { useState } from 'react'
import { play } from '../audio/sound'
import { useMap } from '../state/store'
import { Logo } from './Logo'

export function Header() {
  const setListOpen = useMap((s) => s.setListOpen)
  const listOpen = useMap((s) => s.listOpen)
  const night = useMap((s) => s.night)
  const toggleNight = useMap((s) => s.toggleNight)
  const overlay = useMap((s) => s.overlay)
  const setOverlay = useMap((s) => s.setOverlay)
  const [menu, setMenu] = useState(false)
  const openList = () => {
    useMap.getState().select(null)
    setOverlay(null)
    setListOpen(!listOpen)
    setMenu(false)
  }
  /** le finestre sopra la mappa si aprono e si richiudono dalla stessa voce di menu */
  const toggle = (which: 'programma' | 'info' | 'sponsor' | 'social') => () => {
    setOverlay(overlay === which ? null : which)
    setMenu(false)
  }
  // sole di notte (per tornare al giorno), luna di giorno
  const iconaNotte = (
    <svg viewBox="0 0 24 24" aria-hidden>
      {night ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2.8v2.2M12 19v2.2M2.8 12H5M19 12h2.2M5.5 5.5 7 7M17 17l1.5 1.5M18.5 5.5 17 7M7 17l-1.5 1.5" />
        </>
      ) : (
        <path d="M20.4 14.2A8.5 8.5 0 0 1 9.8 3.6 8.5 8.5 0 1 0 20.4 14.2z" />
      )}
    </svg>
  )
  return (
    <header className="topbar">
      <Logo />
      <nav className={`nav ${menu ? 'is-open' : ''}`} aria-label="Navigazione principale">
        <a className="nav-link is-active" href="#" aria-current="page">Mappa</a>
        <button className="nav-link" type="button" onClick={openList} aria-expanded={listOpen}>Postazioni</button>
        <button className="nav-link" type="button" aria-expanded={overlay === 'programma'} onClick={toggle('programma')}>
          Programma
        </button>
        <button className="nav-link" type="button" aria-expanded={overlay === 'sponsor'} onClick={toggle('sponsor')}>
          Sponsor
        </button>
        <button className="nav-link" type="button" aria-expanded={overlay === 'social'} onClick={toggle('social')}>
          Social
        </button>
        <button className="nav-link nav-icon" type="button" aria-expanded={overlay === 'info'} onClick={toggle('info')}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5.5" />
            <path d="M12 7.6h.01" />
          </svg>
          Info
        </button>
        <button
          className="nav-link nav-toggle"
          type="button"
          aria-pressed={night}
          title={night ? 'Torna alla vista di giorno' : 'Guarda il borgo di notte'}
          onClick={() => {
            toggleNight()
            setMenu(false)
          }}
        >
          {iconaNotte}
          {night ? 'Giorno' : 'Notte'}
        </button>
      </nav>
      {/* su telefono il giorno/notte sta fuori dal menu, a portata di pollice accanto al pulsante */}
      <button
        className="notte-btn"
        type="button"
        aria-pressed={night}
        aria-label={night ? 'Torna alla vista di giorno' : 'Guarda il borgo di notte'}
        onClick={() => {
          toggleNight()
          setMenu(false)
        }}
      >
        {iconaNotte}
      </button>
      <button className="menu-btn" type="button" aria-label="Menu" aria-expanded={menu} onClick={() => { play(menu ? 'chiudi' : 'apri'); setMenu(!menu) }}>
        <svg viewBox="0 0 24 24" aria-hidden>
          {menu ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>
    </header>
  )
}
