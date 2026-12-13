import { useEffect } from 'react'
import { MapCanvas } from './map/MapCanvas'
import { useMap } from './state/store'
import { Header } from './ui/Header'
import { Legend } from './ui/Legend'
import { Loader } from './ui/Loader'
import { MapControls } from './ui/MapControls'
import { Info } from './ui/Info'
import { Social } from './ui/Social'
import { Programme } from './ui/Programme'
import { Sponsor } from './ui/Sponsor'
import { StandList } from './ui/StandList'
import { StandPanel } from './ui/StandPanel'

/* Compone la pagina: mappa 3D + strati dell'interfaccia */

/*
 * Alcuni computer vecchi hanno la grafica 3D del browser (WebGL2) spenta: la mappa
 * resterebbe vuota senza spiegazioni. Lì si dice cosa succede e si apre la lista.
 */
const WEBGL2 = (() => {
  try {
    return !!document.createElement('canvas').getContext('webgl2')
  } catch {
    return false
  }
})()

export function App() {
  useEffect(() => {
    if (!WEBGL2) useMap.getState().setReady()
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      const s = useMap.getState()
      if (s.overlay) s.setOverlay(null)
      else if (s.listOpen) s.setListOpen(false)
      else if (s.selectedId) s.select(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const night = useMap((s) => s.night)

  return (
    <div className={`app ${night ? 'is-night' : ''}`}>
      {/*
        data-nosnippet: Google non usa questi testi (elenchi, programma, sponsor) come
        descrizione nei risultati di ricerca; restano comunque indicizzati. Resta libera
        solo la finestra Info, con le frasi generiche sull'evento. display: contents
        non crea un riquadro, quindi l'impaginazione non cambia.
      */}
      <div data-nosnippet style={{ display: 'contents' }}>
        <main className="map-stage" aria-label="Mappa 3D delle postazioni">
          {WEBGL2 ? (
            <MapCanvas />
          ) : (
            <div className="no3d" role="alert">
              <p>Questo dispositivo non riesce a mostrare la mappa 3D.</p>
              <button type="button" onClick={() => useMap.getState().setListOpen(true)}>
                Vedi l’elenco delle postazioni
              </button>
            </div>
          )}
          <div className="vignette" aria-hidden />
        </main>
        <Header />
        <Legend />
        <MapControls />
        <StandList />
        <StandPanel />
        <Programme />
        <Sponsor />
        <Social />
        {/* la firma dell'autore: in un angolo, in piccolo, come i crediti di un libro */}
        <p className="credito">Sito realizzato da Raffaele Delle Fave</p>
        {/*
          Telefono in orizzontale: un sito non può bloccare la rotazione (Safari
          non lo permette affatto), quindi si chiede di girarlo. Lo mostra solo il
          CSS, e solo sui telefoni: tablet e computer restano liberi.
        */}
        <div className="ruota" role="alert">
          <svg viewBox="0 0 48 48" aria-hidden>
            <rect x="15" y="6" width="18" height="32" rx="3.5" />
            <path d="M21.5 33h5" />
            <path d="M38 22a14 14 0 0 1-6 11.5M38 22l-3.2 2.6M38 22l2.4 3.4" />
          </svg>
          <p>Ruota il telefono in verticale per vedere la mappa</p>
        </div>
        <Loader />
      </div>
      <Info />
    </div>
  )
}
